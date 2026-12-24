import { Time } from '@peekaboo/shared';
import type { RequestRecordHitDto } from '../../../shared/dto/hit.dto.ts';
import { hostOf } from '../../sites/host.ts';
import type { SitesService } from '../../sites/sites-service/sites.service.ts';
import type { HitRepository } from '../hit-repository/hit.repository.ts';
import type { SaltRepository } from '../salt-repository/salt.repository.ts';
import { browserOf, deviceOf, isBot } from '../user-agent.ts';

export interface HitClient {
  origin: string;
  userAgent: string;
  ip: string;
  country: string;
}

export class HitsService {
  private salt = { day: 0, value: '' };

  constructor(
    private readonly hitRepository: HitRepository,
    private readonly saltRepository: SaltRepository,
    private readonly sitesService: SitesService,
  ) {}

  async record(input: RequestRecordHitDto, client: HitClient): Promise<void> {
    const site = hostOf(client.origin);
    await this.sitesService.requireTracked(site);
    if (isBot(client.userAgent)) return;

    const ts = Date.now();
    const salt = await this.saltOf(Math.floor(ts / Time.DAY));
    await this.hitRepository.insert({
      site,
      ts,
      visitor: await digest([salt, site, client.ip, client.userAgent].join('|')),
      path: input.path,
      source: sourceOf(input.source, site),
      country: client.country,
      browser: browserOf(client.userAgent),
      device: deviceOf(client.userAgent),
    });
  }

  private async saltOf(day: number): Promise<string> {
    if (this.salt.day !== day) {
      this.salt = { day, value: await this.saltRepository.rotate(day, crypto.randomUUID()) };
    }
    return this.salt.value;
  }
}

// A source is the referring host, or the campaign name given in utm_source.
function sourceOf(source: string, site: string): string {
  if (!/^https?:/.test(source)) return source.slice(0, 100);
  const host = hostOf(source);
  return host === site ? '' : host;
}

async function digest(text: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash, 0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}
