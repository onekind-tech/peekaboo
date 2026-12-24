import type { BeaconClient } from '../../../internal/http/index.ts';
import type { RequestRecordHitDto } from '../../../shared/dto/hit.dto.ts';
import { hostOf } from '../../sites/host.ts';
import { browserOf, deviceOf } from '../../visitors/user-agent.ts';
import type { VisitorsService } from '../../visitors/visitors-service/visitors.service.ts';
import type { HitRepository } from '../hit-repository/hit.repository.ts';

export class HitsService {
  constructor(
    private readonly hitRepository: HitRepository,
    private readonly visitorsService: VisitorsService,
  ) {}

  async record(input: RequestRecordHitDto, client: BeaconClient): Promise<void> {
    const sighting = await this.visitorsService.identify(client);
    if (!sighting) return;
    await this.hitRepository.insert({
      ...sighting,
      path: input.path,
      source: sourceOf(input.source, sighting.site),
      country: client.country,
      browser: browserOf(client.userAgent),
      device: deviceOf(client.userAgent),
    });
  }
}

// A source is the referring host, or the campaign name given in utm_source.
function sourceOf(source: string, site: string): string {
  if (!/^https?:/.test(source)) return source.slice(0, 100);
  const host = hostOf(source);
  return host === site ? '' : host;
}
