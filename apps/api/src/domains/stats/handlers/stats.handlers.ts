import { success } from '@onekind/peekaboo-contracts';
import { factory, validate } from '../../../internal/http/index.ts';
import {
  RequestBreakdownQueryDto,
  RequestSiteQueryDto,
  RequestStatsQueryDto,
} from '../../../shared/dto/stats.dto.ts';
import type { StatsService } from '../stats-service/stats.service.ts';

export class StatsHandlers {
  constructor(private readonly statsService: StatsService) {}

  readonly get = factory.createHandlers(validate('query', RequestStatsQueryDto), async (c) =>
    c.json(success(await this.statsService.get(c.req.valid('query')))),
  );

  readonly breakdown = factory.createHandlers(
    validate('query', RequestBreakdownQueryDto),
    async (c) => c.json(success(await this.statsService.breakdown(c.req.valid('query')))),
  );

  readonly export = factory.createHandlers(validate('query', RequestStatsQueryDto), async (c) => {
    const query = c.req.valid('query');
    const csv = await this.statsService.export(query);
    return c.body(csv, 200, {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${query.site}-${query.range}.csv"`,
    });
  });

  readonly lastVisit = factory.createHandlers(validate('query', RequestSiteQueryDto), async (c) =>
    c.json(success(await this.statsService.lastVisit(c.req.valid('query').site))),
  );

  readonly online = factory.createHandlers(validate('query', RequestSiteQueryDto), async (c) =>
    c.json(success(await this.statsService.online(c.req.valid('query').site))),
  );

  readonly sites = factory.createHandlers(async (c) =>
    c.json(success(await this.statsService.sites())),
  );
}
