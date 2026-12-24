import { Time } from '@onekind/peekaboo-shared';
import type { BeaconClient } from '../../../internal/http/index.ts';
import type { SettingsService } from '../../settings/settings-service/settings.service.ts';
import { hostFrom, hostOf } from '../../sites/host.ts';
import type { SitesService } from '../../sites/sites-service/sites.service.ts';
import type { SaltRepository } from '../salt-repository/salt.repository.ts';
import { isBot } from '../user-agent.ts';

export interface Sighting {
  site: string;
  ts: number;
  visitor: string;
}

export class VisitorsService {
  private salt = { day: 0, value: '' };

  constructor(
    private readonly saltRepository: SaltRepository,
    private readonly sitesService: SitesService,
    private readonly settingsService: SettingsService,
  ) {}

  // The site id is the site's domain. Without one, the page's own domain is the site.
  // Bots are answered like anyone else, but never recorded.
  async identify(client: BeaconClient, siteId: string): Promise<Sighting | undefined> {
    const site = siteId ? hostFrom(siteId) : hostOf(client.origin);
    await this.sitesService.requireTracked(site);
    if (isBot(client.userAgent)) return undefined;

    const ts = Date.now();
    const clock = await this.settingsService.recentClock();
    const salt = await this.saltOf(Math.floor(clock.toWall(ts) / Time.DAY));
    const visitor = await digest([salt, site, client.ip, client.userAgent].join('|'));
    return { site, ts, visitor };
  }

  private async saltOf(day: number): Promise<string> {
    if (this.salt.day !== day) {
      this.salt = { day, value: await this.saltRepository.rotate(day, crypto.randomUUID()) };
    }
    return this.salt.value;
  }
}

async function digest(text: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash, 0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}
