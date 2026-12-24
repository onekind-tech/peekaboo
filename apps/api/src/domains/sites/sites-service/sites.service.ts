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
    return rows.map((row) => toResponseSiteDto(row.host));
  }

  async add(input: RequestAddSiteDto): Promise<ResponseSiteDto> {
    await this.siteRepository.insert(input.host);
    return toResponseSiteDto(input.host);
  }

  // A removed site keeps its hits, so adding it again brings its history back.
  async remove(host: string): Promise<void> {
    await this.siteRepository.remove(host);
  }

  async requireSite(host: string): Promise<void> {
    if (!(await this.siteRepository.findOptional(host))) throw SiteErrors.notFound(host);
  }

  async requireTracked(host: string): Promise<void> {
    if (!(await this.siteRepository.findOptional(host))) throw SiteErrors.notTracked();
  }
}
