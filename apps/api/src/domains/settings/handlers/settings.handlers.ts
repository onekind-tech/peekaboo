import { success } from '@onekind/peekaboo-contracts';
import { factory, validate } from '../../../internal/http/index.ts';
import { RequestSetTimezoneDto } from '../../../shared/dto/settings.dto.ts';
import type { SettingsService } from '../settings-service/settings.service.ts';

export class SettingsHandlers {
  constructor(private readonly settingsService: SettingsService) {}

  readonly get = factory.createHandlers(async (c) =>
    c.json(success(await this.settingsService.get())),
  );

  readonly setTimezone = factory.createHandlers(
    validate('json', RequestSetTimezoneDto),
    async (c) => {
      await this.settingsService.setTimezone(c.req.valid('json').timezone);
      return c.body(null, 204);
    },
  );
}
