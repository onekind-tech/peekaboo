import { success } from '@peekaboo/contracts';
import { factory, validate } from '../../../internal/http/index.ts';
import { RequestStatsQueryDto } from '../../../shared/dto/stats.dto.ts';
import type { StatsService } from '../stats-service/stats.service.ts';

export class StatsHandlers {
  constructor(private readonly statsService: StatsService) {}

  readonly get = factory.createHandlers(validate('query', RequestStatsQueryDto), async (c) => {
    c.header('cache-control', 'no-store');
    return c.json(success(await this.statsService.get(c.req.valid('query'))));
  });
}
