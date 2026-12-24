import { beaconBody, beaconClient, beaconLimit, factory } from '../../../internal/http/index.ts';
import { RequestRecordHitDto } from '../../../shared/dto/hit.dto.ts';
import type { HitsService } from '../hits-service/hits.service.ts';

export class HitHandlers {
  constructor(private readonly hitsService: HitsService) {}

  readonly record = factory.createHandlers(beaconLimit(), async (c) => {
    await this.hitsService.record(await beaconBody(c, RequestRecordHitDto), beaconClient(c));
    return c.body(null, 204);
  });
}
