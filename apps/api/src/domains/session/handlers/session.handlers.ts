import { closeSession, factory, openSession, validate } from '../../../internal/http/index.ts';
import { RequestOpenSessionDto } from '../../../shared/dto/session.dto.ts';

export class SessionHandlers {
  readonly open = factory.createHandlers(validate('json', RequestOpenSessionDto), async (c) => {
    await openSession(c, c.req.valid('json').password);
    return c.body(null, 204);
  });

  readonly close = factory.createHandlers((c) => {
    closeSession(c);
    return c.body(null, 204);
  });
}
