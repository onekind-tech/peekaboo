import { success } from '@onekind/peekaboo-contracts';
import { factory, validate } from '../../../internal/http/index.ts';
import { RequestPublicParamDto, RequestPublicQueryDto } from '../../../shared/dto/public.dto.ts';
import type { PublicService } from '../public-service/public.service.ts';

export class PublicHandlers {
  constructor(private readonly publicService: PublicService) {}

  readonly get = factory.createHandlers(
    validate('param', RequestPublicParamDto),
    validate('query', RequestPublicQueryDto),
    async (c) => {
      const { publicId } = c.req.valid('param');
      return c.json(success(await this.publicService.get(publicId, c.req.valid('query').range)));
    },
  );
}
