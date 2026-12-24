import { success } from '@onekind/peekaboo-contracts';
import {
  beaconBody,
  beaconClient,
  beaconLimit,
  factory,
  validate,
} from '../../../internal/http/index.ts';
import {
  RequestEventParamDto,
  RequestGoalParamDto,
  RequestRecordEventDto,
} from '../../../shared/dto/event.dto.ts';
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

  readonly get = factory.createHandlers(
    validate('param', RequestEventParamDto),
    validate('query', RequestStatsQueryDto),
    async (c) =>
      c.json(
        success(await this.eventsService.get(c.req.valid('param').name, c.req.valid('query'))),
      ),
  );

  readonly props = factory.createHandlers(
    validate('param', RequestEventParamDto),
    validate('query', RequestStatsQueryDto),
    async (c) =>
      c.json(
        success(await this.eventsService.props(c.req.valid('param').name, c.req.valid('query'))),
      ),
  );

  readonly addGoal = factory.createHandlers(validate('param', RequestGoalParamDto), async (c) => {
    const { host, name } = c.req.valid('param');
    await this.eventsService.addGoal(host, name);
    return c.body(null, 204);
  });

  readonly removeGoal = factory.createHandlers(
    validate('param', RequestGoalParamDto),
    async (c) => {
      const { host, name } = c.req.valid('param');
      await this.eventsService.removeGoal(host, name);
      return c.body(null, 204);
    },
  );
}
