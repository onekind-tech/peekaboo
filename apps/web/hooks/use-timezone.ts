import { useSettings } from '@onekind/peekaboo-api-client/react';

export const useTimezone = (): string => useSettings().data?.timezone ?? 'UTC';
