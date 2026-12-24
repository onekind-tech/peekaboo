import type { BeaconClient } from '../../../internal/http/index.ts';
import {
  toResponseEventCountsDto,
  toResponseEventDto,
  toResponseEventPointDto,
  toResponseEventPropDto,
  type RequestRecordEventDto,
  type ResponseEventDetailDto,
  type ResponseEventDto,
  type ResponseEventPropDto,
} from '../../../shared/dto/event.dto.ts';
import type { RequestStatsQueryDto } from '../../../shared/dto/stats.dto.ts';
import type { SitesService } from '../../sites/sites-service/sites.service.ts';
import { seriesOf } from '../../stats/period.ts';
import type { StatsService } from '../../stats/stats-service/stats.service.ts';
import type { VisitorsService } from '../../visitors/visitors-service/visitors.service.ts';
import type { EventRepository } from '../event-repository/event.repository.ts';
import type { GoalRepository } from '../goal-repository/goal.repository.ts';

export class EventsService {
  constructor(
    private readonly eventRepository: EventRepository,
    private readonly goalRepository: GoalRepository,
    private readonly visitorsService: VisitorsService,
    private readonly sitesService: SitesService,
    private readonly statsService: StatsService,
  ) {}

  async record(input: RequestRecordEventDto, client: BeaconClient): Promise<void> {
    const sighting = await this.visitorsService.identify(client, input.siteId);
    if (!sighting) return;
    await this.eventRepository.insert({ ...sighting, name: input.name, props: input.props });
  }

  // A goal nobody has reached yet is still listed, with zeros.
  async list(query: RequestStatsQueryDto): Promise<ResponseEventDto[]> {
    const scope = await this.statsService.scopeOf(query);
    const [rows, goals] = await Promise.all([
      this.eventRepository.top(scope),
      this.goalRepository.names(scope.site),
    ]);
    const seen = new Set(rows.map((row) => row.name));
    const missed = goals.filter((name) => !seen.has(name));
    return [...rows, ...missed.map((name) => ({ name, visitors: 0, count: 0 }))].map((row) =>
      toResponseEventDto(row, goals.includes(row.name)),
    );
  }

  async get(name: string, query: RequestStatsQueryDto): Promise<ResponseEventDetailDto> {
    const scope = await this.statsService.scopeOf(query);
    const [rows, goals] = await Promise.all([
      this.eventRepository.series(scope, name),
      this.goalRepository.names(scope.site),
    ]);
    const bucketsOf = (isCurrent: 0 | 1) =>
      new Map(rows.filter((row) => row.isCurrent === isCurrent).map((row) => [row.bucket, row]));
    const [previous, current] = [bucketsOf(0), bucketsOf(1)];
    return {
      goal: goals.includes(name),
      unit: scope.period.unit,
      current: toResponseEventCountsDto(current.get(null)),
      previous: toResponseEventCountsDto(previous.get(null)),
      series: seriesOf(scope.period, current, toResponseEventPointDto),
      previousSeries:
        query.range === 'all' ? null : seriesOf(scope.period, previous, toResponseEventPointDto),
    };
  }

  async props(name: string, query: RequestStatsQueryDto): Promise<ResponseEventPropDto[]> {
    const rows = await this.eventRepository.props(await this.statsService.scopeOf(query), name);
    return rows.map(toResponseEventPropDto);
  }

  async addGoal(host: string, name: string): Promise<void> {
    await this.sitesService.requireSite(host);
    await this.goalRepository.insert(host, name);
  }

  async removeGoal(host: string, name: string): Promise<void> {
    await this.goalRepository.remove(host, name);
  }
}
