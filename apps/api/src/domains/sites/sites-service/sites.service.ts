import type { Site } from '@onekind/peekaboo-db';
import {
  toResponseSiteDto,
  type RequestAddSiteDto,
  type ResponseSiteDto,
} from '../../../shared/dto/site.dto.ts';
import { SiteErrors } from '../errors.ts';
import type { SiteRepository } from '../site-repository/site.repository.ts';

export class SitesService {
  constructor(private readonly siteRepository: SiteRepository) {}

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

  // Sharing again after unsharing makes a new link, so the old one stays dead.
  async share(host: string): Promise<ResponseSiteDto> {
    const site = await this.requireSite(host);
    if (site.publicId) return toResponseSiteDto(site);
    return toResponseSiteDto(await this.siteRepository.setPublicId(host, crypto.randomUUID()));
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
