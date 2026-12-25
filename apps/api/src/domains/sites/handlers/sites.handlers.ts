import { success } from '@onekind/peekaboo-contracts';
import { factory, validate } from '../../../internal/http/index.ts';
import {
  RequestAddSiteDto,
  RequestSetRetentionDto,
  RequestSiteParamDto,
} from '../../../shared/dto/site.dto.ts';
import type { SitesService } from '../sites-service/sites.service.ts';

export class SiteHandlers {
  constructor(private readonly sitesService: SitesService) {}

  readonly list = factory.createHandlers(async (c) =>
    c.json(success(await this.sitesService.list())),
  );

  readonly add = factory.createHandlers(validate('json', RequestAddSiteDto), async (c) =>
    c.json(success(await this.sitesService.add(c.req.valid('json'))), 201),
  );

  readonly remove = factory.createHandlers(validate('param', RequestSiteParamDto), async (c) => {
    await this.sitesService.remove(c.req.valid('param').host);
    return c.body(null, 204);
  });

  readonly clear = factory.createHandlers(validate('param', RequestSiteParamDto), async (c) => {
    await this.sitesService.clear(c.req.valid('param').host);
    return c.body(null, 204);
  });

  readonly setRetention = factory.createHandlers(
    validate('param', RequestSiteParamDto),
    validate('json', RequestSetRetentionDto),
    async (c) => {
      await this.sitesService.setRetention(c.req.valid('param').host, c.req.valid('json').months);
      return c.body(null, 204);
    },
  );

  readonly share = factory.createHandlers(validate('param', RequestSiteParamDto), async (c) => {
    await this.sitesService.share(c.req.valid('param').host);
    return c.body(null, 204);
  });

  readonly unshare = factory.createHandlers(validate('param', RequestSiteParamDto), async (c) => {
    await this.sitesService.unshare(c.req.valid('param').host);
    return c.body(null, 204);
  });
}
