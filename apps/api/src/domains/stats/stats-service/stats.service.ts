import type { TopDimension } from '@onekind/peekaboo-contracts';
import { Time } from '@onekind/peekaboo-shared';
import {
  toExportCsv,
  toResponseBreakdownDto,
  toResponseStatsPointDto,
  toResponseStatsRowDto,
  toResponseStatsTotalsDto,
  type RequestBreakdownQueryDto,
  type RequestStatsQueryDto,
  type ResponseBreakdownDto,
  type ResponseLastVisitDto,
  type ResponseSiteStatsDto,
  type ResponseStatsDto,
} from '../../../shared/dto/stats.dto.ts';
import type { SitesService } from '../../sites/sites-service/sites.service.ts';
import { periodOf, seriesOf } from '../period.ts';
import type { StatsRepository } from '../stats-repository/stats.repository.ts';
import type { StatsScope } from '../visits.ts';

const ONLINE_MS = 5 * Time.MINUTE;

export class StatsService {
  constructor(
    private readonly statsRepository: StatsRepository,
    private readonly sitesService: SitesService,
  ) {}

  async scopeOf({ site, range, from, to, ...filters }: RequestStatsQueryDto): Promise<StatsScope> {
    await this.sitesService.requireSite(site);
    const now = Date.now();
    const first = range === 'all' ? await this.statsRepository.firstHitAt(site) : null;
    return { site, period: periodOf({ range, from, to }, now, first ?? now), filters };
  }

  async get(query: RequestStatsQueryDto): Promise<ResponseStatsDto> {
    const scope = await this.scopeOf(query);
    const [groups, online] = await Promise.all([
      this.statsRepository.groups(scope),
      this.statsRepository.online(scope.site, Date.now() - ONLINE_MS),
    ]);

    const total = (current: 0 | 1) =>
      toResponseStatsTotalsDto(groups.find((g) => g.dim === 'total' && g.name === current));
    const series = (dim: 'bucket' | 'previous') =>
      seriesOf(
        scope.period,
        new Map(groups.filter((g) => g.dim === dim).map((g) => [g.name, g])),
        toResponseStatsPointDto,
      );
    const top = (dim: TopDimension) =>
      groups.filter((g) => g.dim === dim).map(toResponseStatsRowDto);

    return {
      online,
      current: total(1),
      previous: total(0),
      unit: scope.period.unit,
      series: series('bucket'),
      previousSeries: query.range === 'all' ? null : series('previous'),
      top: {
        path: top('path'),
        source: top('source'),
        country: top('country'),
        browser: top('browser'),
        device: top('device'),
      },
    };
  }

  async breakdown(query: RequestBreakdownQueryDto): Promise<ResponseBreakdownDto> {
    const { by, search, sort, limit, offset, ...stats } = query;
    const scope = await this.scopeOf(stats);
    return toResponseBreakdownDto(
      await this.statsRepository.breakdown(scope, { by, search, sort, limit, offset }),
    );
  }

  async export(query: RequestStatsQueryDto): Promise<string> {
    return toExportCsv(await this.statsRepository.export(await this.scopeOf(query)));
  }

  async lastVisit(site: string): Promise<ResponseLastVisitDto> {
    await this.sitesService.requireSite(site);
    return { lastHitAt: await this.statsRepository.lastHitAt(site) };
  }

  async sites(): Promise<ResponseSiteStatsDto[]> {
    const now = Date.now();
    const period = periodOf({ range: '24h' }, now, now);
    const [sites, lastHits, activity] = await Promise.all([
      this.sitesService.list(),
      this.statsRepository.lastHits(),
      this.statsRepository.activity(period),
    ]);
    const lastHitAt = new Map(lastHits.map((row) => [row.site, row.ts]));

    return sites.map(({ host, publicId }) => {
      const slots = new Map(
        activity.filter((row) => row.site === host).map((row) => [row.slot, row.visitors]),
      );
      return {
        host,
        publicId,
        lastHitAt: lastHitAt.get(host) ?? null,
        visitors: slots.get('current') ?? 0,
        previousVisitors: slots.get('previous') ?? 0,
        hours: Array.from({ length: period.buckets }, (_, i) => slots.get(i) ?? 0),
      };
    });
  }
}
