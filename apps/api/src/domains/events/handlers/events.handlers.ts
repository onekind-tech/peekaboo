import { success } from '@peekaboo/contracts';
import {
  beaconBody,
  beaconClient,
  beaconLimit,
  factory,
  validate,
} from '../../../internal/http/index.ts';
import { RequestEventParamDto, RequestRecordEventDto } from '../../../shared/dto/event.dto.ts';
import { RequestStatsQueryDto } from '../../../shared/dto/stats.dto.ts';
import type { EventsService } from '../events-service/events.service.ts';

export class EventHandlers {
  constructor(private readonly eventsService: EventsService) {}

  readonly record = factory.createHandlers(beaconLimit(), async (c) => {
    await this.eventsService.record(await beaconBody(c, RequestRecordEventDto), beaconClient(c));
    return c.body(null, 204);
  });

  readonly list = factory.createHandlers(validate('query', RequestStatsQueryDto), async (c) =>
    c.json(success(await this.eventsService.list(c.req.valid('query')))),
  );

  readonly props = factory.createHandlers(
    validate('param', RequestEventParamDto),
    validate('query', RequestStatsQueryDto),
    async (c) =>
      c.json(
        success(await this.eventsService.props(c.req.valid('param').name, c.req.valid('query'))),
      ),
  );
}
