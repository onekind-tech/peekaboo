import type { PresetRange } from '@onekind/peekaboo-contracts';
import { Time } from '@onekind/peekaboo-shared';
import type { ResponsePublicDto } from '../../../shared/dto/public.dto.ts';
import type { EventsService } from '../../events/events-service/events.service.ts';
import type { SettingsService } from '../../settings/settings-service/settings.service.ts';
import type { SitesService } from '../../sites/sites-service/sites.service.ts';
import type { StatsService } from '../../stats/stats-service/stats.service.ts';
import { PublicErrors } from '../errors.ts';
import type { SnapshotRepository } from '../snapshot-repository/snapshot.repository.ts';

const CLAIM_MS = 30 * Time.SECOND;

// Anyone can open a public link as often as they like, and reading raw hits uses up D1's daily quota.
// So visitors get a stored snapshot, and only the fixed ranges: a filter would need its own snapshot.
export class PublicService {
  constructor(
    private readonly snapshotRepository: SnapshotRepository,
    private readonly sitesService: SitesService,
    private readonly statsService: StatsService,
    private readonly eventsService: EventsService,
    private readonly settingsService: SettingsService,
  ) {}

  async get(publicId: string, range: PresetRange): Promise<ResponsePublicDto> {
    const { host } = await this.sitesService.requirePublic(publicId);
    const now = Date.now();
    const stored = await this.snapshotRepository.findOptional(host, range);
    const body = stored?.body ? (JSON.parse(stored.body) as ResponsePublicDto) : undefined;
    if (body && stored && stored.freshUntil > now) return body;

    if (!(await this.snapshotRepository.claim(host, range, now, now + CLAIM_MS))) {
      if (body) return body;
      throw PublicErrors.notReady();
    }
    const query = { site: host, range };
    const [{ online: _, ...stats }, events, { timezone }] = await Promise.all([
      this.statsService.get(query),
      this.eventsService.list(query),
      this.settingsService.clock(),
    ]);
    const fresh = { host, updatedAt: now, timezone, stats, events };
    await this.snapshotRepository.save(host, range, JSON.stringify(fresh), now + freshFor(range));
    return fresh;
  }
}

const freshFor = (range: PresetRange): number =>
  range === 'today' || range === '24h' ? 5 * Time.MINUTE : Time.HOUR;
