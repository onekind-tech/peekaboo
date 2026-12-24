import { UnavailableError } from '../../internal/errors.ts';

export const PublicErrors = {
  notReady: () =>
    new UnavailableError('snapshot_not_ready', 'These stats are being prepared. Try again shortly'),
};
