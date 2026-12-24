import { Clock, Time } from '@onekind/peekaboo-shared';
import type { ResponseSettingsDto } from '../../../shared/dto/settings.dto.ts';
import type { SettingsRepository } from '../settings-repository/settings.repository.ts';

export class SettingsService {
  private recent = { clock: new Clock('UTC'), until: 0 };

  constructor(private readonly settingsRepository: SettingsRepository) {}

  async get(): Promise<ResponseSettingsDto> {
    const settings = await this.settingsRepository.findOptional();
    return { timezone: settings?.timezone ?? null };
  }

  async setTimezone(timezone: string): Promise<void> {
    const { timezone: current } = await this.get();
    if (timezone !== current) await this.settingsRepository.setTimezone(timezone);
    this.recent.until = 0;
  }

  async clock(): Promise<Clock> {
    return new Clock((await this.get()).timezone ?? 'UTC');
  }

  // For recording visits: up to a minute old, which saves a read per visit.
  async recentClock(): Promise<Clock> {
    const now = Date.now();
    if (this.recent.until < now) {
      this.recent = { clock: await this.clock(), until: now + Time.MINUTE };
    }
    return this.recent.clock;
  }
}
