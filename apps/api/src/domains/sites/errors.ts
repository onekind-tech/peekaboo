import { ForbiddenError, NotFoundError } from '../../internal/errors.ts';

export const SiteErrors = {
  notFound: (host: string) =>
    new NotFoundError('site_not_found', `${host} is not one of your sites`),

  notTracked: () => new ForbiddenError('site_not_tracked', 'this site is not tracked here'),
};
