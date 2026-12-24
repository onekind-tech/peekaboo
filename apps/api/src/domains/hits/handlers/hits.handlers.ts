import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { factory, parse } from '../../../internal/http/index.ts';
import { RequestRecordHitDto } from '../../../shared/dto/hit.dto.ts';
import type { HitsService } from '../hits-service/hits.service.ts';

const MAX_BODY_BYTES = 8 * 1024;

const tooLarge = () => {
  throw new HTTPException(413, { message: 'request body is too large' });
};

export class HitHandlers {
  constructor(private readonly hitsService: HitsService) {}

  // Beacons are sent as text/plain, which needs no CORS preflight.
  readonly record = factory.createHandlers(
    bodyLimit({ maxSize: MAX_BODY_BYTES, onError: tooLarge }),
    async (c) => {
      const hit = parse(RequestRecordHitDto, await c.req.json<unknown>().catch(() => null));
      const cf = (c.req.raw as Request & { cf?: { country?: string } }).cf;
      await this.hitsService.record(hit, {
        origin: c.req.header('origin') ?? '',
        userAgent: c.req.header('user-agent') ?? '',
        ip: c.req.header('cf-connecting-ip') ?? '',
        country: cf?.country ?? '',
      });
      return c.body(null, 204);
    },
  );
}
