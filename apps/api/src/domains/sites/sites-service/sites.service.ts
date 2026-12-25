import type { Site } from '@onekind/peekaboo-db';
import { Time } from '@onekind/peekaboo-shared';
import {
  toResponseSiteDto,
  type RequestAddSiteDto,
  type ResponseSiteDto,
} from '../../../shared/dto/site.dto.ts';
import type { SettingsService } from '../../settings/settings-service/settings.service.ts';
import { SiteErrors } from '../errors.ts';
import type { SiteRepository } from '../site-repository/site.repository.ts';

// A deleted row counts towards the 100,000 writes a day of Cloudflare's free plan, like a new visit.
// Known limit: sites that together get more visits an hour never catch up. Raise it on a paid plan.
const REMOVED_PER_HOUR = 2000;

export class SitesService {
  constructor(
    private readonly siteRepository: SiteRepository,
    private readonly settingsService: SettingsService,
  ) {}

  async list(): Promise<ResponseSiteDto[]> {
    const rows = await this.siteRepository.list();
    return rows.map(toResponseSiteDto);
  }

  async add(input: RequestAddSiteDto): Promise<ResponseSiteDto> {
    await this.siteRepository.insert(input.host);
    return toResponseSiteDto(await this.requireSite(input.host));
  }

  async remove(host: string): Promise<void> {
    await this.siteRepository.remove(host);
  }

  async clear(host: string): Promise<void> {
    await this.requireSite(host);
    await this.siteRepository.clear(host);
  }

  async setRetention(host: string, months: number | null): Promise<void> {
    await this.requireSite(host);
    await this.siteRepository.setKeepMonths(host, months);
  }

  // Runs every hour. A long backlog takes several runs.
  async removeExpired(): Promise<void> {
    const clock = await this.settingsService.clock();
    const today = new Date(clock.toWall(Date.now()));
    let left = REMOVED_PER_HOUR;
    for (const { host, keepMonths } of await this.siteRepository.list()) {
      if (keepMonths === null || left <= 0) continue;
      // The months include today, so the same date is already too old.
      const month = today.getUTCMonth() - keepMonths;
      const day = Date.UTC(today.getUTCFullYear(), month, today.getUTCDate()) + Time.DAY;
      left -= await this.siteRepository.removeBefore(host, clock.toMoment(day), day, left);
    }
  }

  // Sharing again after unsharing makes a new link, so the old one stays dead.
  async share(host: string): Promise<void> {
    const { publicId } = await this.requireSite(host);
    if (!publicId) await this.siteRepository.setPublicId(host, crypto.randomUUID());
  }

  async unshare(host: string): Promise<void> {
    await this.requireSite(host);
    await this.siteRepository.setPublicId(host, null);
  }

  async requirePublic(publicId: string): Promise<Site> {
    const site = await this.siteRepository.findOptionalByPublicId(publicId);
    if (!site) throw SiteErrors.notPublic();
    return site;
  }

  async requireSite(host: string): Promise<Site> {
    const site = await this.siteRepository.findOptional(host);
    if (!site) throw SiteErrors.notFound(host);
    return site;
  }

  async requireTracked(host: string): Promise<void> {
    if (!(await this.siteRepository.findOptional(host))) throw SiteErrors.notTracked();
  }
}
