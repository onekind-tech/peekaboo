import type { BeaconClient } from '../../../internal/http/index.ts';
import type { RequestRecordHitDto } from '../../../shared/dto/hit.dto.ts';
import { hostOf } from '../../sites/host.ts';
import { browserOf, deviceOf, osOf } from '../../visitors/user-agent.ts';
import type { VisitorsService } from '../../visitors/visitors-service/visitors.service.ts';
import type { HitRepository } from '../hit-repository/hit.repository.ts';

// The longest a real domain can be.
const MAX_HOST = 253;

export class HitsService {
  constructor(
    private readonly hitRepository: HitRepository,
    private readonly visitorsService: VisitorsService,
  ) {}

  // A source is the campaign's utm_source, or else the referring host.
  async record({ siteId, ...input }: RequestRecordHitDto, client: BeaconClient): Promise<void> {
    const sighting = await this.visitorsService.identify(client, siteId);
    if (!sighting) return;
    const host = hostOf(input.referrer).slice(0, MAX_HOST);
    const referrer = [sighting.site, hostOf(client.origin)].includes(host) ? '' : host;
    await this.hitRepository.insert({
      ...sighting,
      ...input,
      referrer,
      source: input.utm_source || referrer,
      country: client.country,
      region: client.region,
      city: client.city,
      browser: browserOf(client.userAgent),
      os: osOf(client.userAgent),
      device: deviceOf(client.userAgent),
    });
  }
}
