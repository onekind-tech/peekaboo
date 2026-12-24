import type { BeaconClient } from '../../../internal/http/index.ts';
import {
  toResponseEventDto,
  toResponseEventPropDto,
  type RequestRecordEventDto,
  type ResponseEventDto,
  type ResponseEventPropDto,
} from '../../../shared/dto/event.dto.ts';
import type { RequestStatsQueryDto } from '../../../shared/dto/stats.dto.ts';
import type { SitesService } from '../../sites/sites-service/sites.service.ts';
import { rangeOf } from '../../stats/range.ts';
import type { VisitorsService } from '../../visitors/visitors-service/visitors.service.ts';
import type { EventRange, EventRepository } from '../event-repository/event.repository.ts';

export class EventsService {
  constructor(
    private readonly eventRepository: EventRepository,
    private readonly visitorsService: VisitorsService,
    private readonly sitesService: SitesService,
  ) {}

  async record(input: RequestRecordEventDto, client: BeaconClient): Promise<void> {
    const sighting = await this.visitorsService.identify(client);
    if (!sighting) return;
    await this.eventRepository.insert({ ...sighting, name: input.name, props: input.props });
  }

  async list(query: RequestStatsQueryDto): Promise<ResponseEventDto[]> {
    const rows = await this.eventRepository.top(await this.range(query));
    return rows.map(toResponseEventDto);
  }

  async props(name: string, query: RequestStatsQueryDto): Promise<ResponseEventPropDto[]> {
    const rows = await this.eventRepository.props(await this.range(query), name);
    return rows.map(toResponseEventPropDto);
  }

  private async range({ site, days, ...filters }: RequestStatsQueryDto): Promise<EventRange> {
    await this.sitesService.requireSite(site);
    return { site, start: rangeOf(days, Date.now()).start, filters };
  }
}
