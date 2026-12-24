import type { Dimension } from '@peekaboo/contracts';
import { Time } from '@peekaboo/shared';
import {
  toResponseStatsPointDto,
  toResponseStatsRowDto,
  toResponseStatsTotalsDto,
  type RequestStatsQueryDto,
  type ResponseStatsDto,
} from '../../../shared/dto/stats.dto.ts';
import type { SitesService } from '../../sites/sites-service/sites.service.ts';
import { rangeOf } from '../range.ts';
import type { StatsRepository } from '../stats-repository/stats.repository.ts';

export class StatsService {
  constructor(
    private readonly statsRepository: StatsRepository,
    private readonly sitesService: SitesService,
  ) {}

  async get(query: RequestStatsQueryDto): Promise<ResponseStatsDto> {
    const { site, days, ...filters } = query;
    await this.sitesService.requireSite(site);

    const now = Date.now();
    const { step, buckets, first, start } = rangeOf(days, now);
    const span = buckets * step;

    const [groups, online] = await Promise.all([
      // The previous period stops at the same point in time, so an unfinished day compares fairly.
      this.statsRepository.groups({
        site,
        start,
        previousStart: start - span,
        previousEnd: now - span,
        step,
        filters,
      }),
      this.statsRepository.online(site, now - 5 * Time.MINUTE),
    ]);

    const total = (current: 0 | 1) =>
      toResponseStatsTotalsDto(groups.find((g) => g.dim === 'total' && g.name === current));
    const points = new Map(groups.filter((g) => g.dim === 'bucket').map((g) => [g.name, g]));
    const top = (dim: Dimension) => groups.filter((g) => g.dim === dim).map(toResponseStatsRowDto);

    return {
      online,
      current: total(1),
      previous: total(0),
      series: Array.from({ length: buckets }, (_, i) =>
        toResponseStatsPointDto((first + i) * step, points.get(first + i)),
      ),
      top: {
        path: top('path'),
        source: top('source'),
        country: top('country'),
        browser: top('browser'),
        device: top('device'),
      },
    };
  }
}
