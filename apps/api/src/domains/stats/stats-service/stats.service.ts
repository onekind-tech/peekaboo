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
  type ResponseOnlineDto,
  type ResponseSiteStatsDto,
  type ResponseStatsDto,
} from '../../../shared/dto/stats.dto.ts';
import type { SettingsService } from '../../settings/settings-service/settings.service.ts';
import type { SitesService } from '../../sites/sites-service/sites.service.ts';
import { dayOf, periodOf, seriesOf } from '../period.ts';
import type { StatsRepository } from '../stats-repository/stats.repository.ts';
import { isFiltered, type StatsScope } from '../visits.ts';

const ONLINE_MS = 5 * Time.MINUTE;

export class StatsService {
  constructor(
    private readonly statsRepository: StatsRepository,
    private readonly sitesService: SitesService,
    private readonly settingsService: SettingsService,
  ) {}

  async scopeOf({ site, range, from, to, ...filters }: RequestStatsQueryDto): Promise<StatsScope> {
    await this.sitesService.requireSite(site);
    const clock = await this.settingsService.clock();
    const now = Date.now();
    const first = range === 'all' ? await this.statsRepository.firstHitAt(site) : null;
    return { site, period: periodOf({ range, from, to }, clock, now, first ?? now), filters };
  }

  async get(query: RequestStatsQueryDto): Promise<ResponseStatsDto> {
    const scope = await this.scopeOf(query);
    const groups = await this.groups(scope);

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

    const previous = total(0);

    return {
      current: total(1),
      previous,
      unit: scope.period.unit,
      series: series('bucket'),
      previousSeries: previous.visitors ? series('previous') : null,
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
    const page = { by, search, sort, limit, offset };
    const today = await this.finishedDays(scope);
    return toResponseBreakdownDto(
      today === undefined
        ? await this.statsRepository.breakdown(scope, page)
        : await this.statsRepository.breakdownByDay(scope, today, page),
    );
  }

  // Runs every hour and has work to do once a day is over. A dashboard opened before that, or after
  // a missed run, catches up itself.
  async rollUp(): Promise<void> {
    const clock = await this.settingsService.clock();
    const today = dayOf(clock.toWall(Date.now()));
    for (const { host } of await this.sitesService.list()) {
      await this.statsRepository.rollUp(host, today, clock);
    }
  }

  private async groups(scope: StatsScope) {
    const today = await this.finishedDays(scope);
    return today === undefined
      ? this.statsRepository.groups(scope)
      : this.statsRepository.groupsByDay(scope, today);
  }

  // The start of today once all days before it are stored, or nothing if the scope needs raw hits.
  private async finishedDays(scope: StatsScope): Promise<number | undefined> {
    if (scope.period.unit === 'hour' || isFiltered(scope)) return undefined;
    const { clock } = scope.period;
    const today = dayOf(clock.toWall(Date.now()));
    await this.statsRepository.rollUp(scope.site, today, clock);
    return today;
  }

  async export(query: RequestStatsQueryDto): Promise<string> {
    return toExportCsv(await this.statsRepository.export(await this.scopeOf(query)));
  }

  async lastVisit(site: string): Promise<ResponseLastVisitDto> {
    await this.sitesService.requireSite(site);
    return { lastHitAt: await this.statsRepository.lastHitAt(site) };
  }

  async online(site: string): Promise<ResponseOnlineDto> {
    await this.sitesService.requireSite(site);
    return { visitors: await this.statsRepository.online(site, Date.now() - ONLINE_MS) };
  }

  async sites(): Promise<ResponseSiteStatsDto[]> {
    const now = Date.now();
    const period = periodOf({ range: '24h' }, await this.settingsService.clock(), now, now);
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
