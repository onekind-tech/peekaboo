import { Text } from '@/components/ui/text';
import type { ApiError } from '@onekind/peekaboo-api-client';

export function ErrorText({ error }: { error: ApiError | null }) {
  if (!error) return null;
  return (
    <Text as="p" tone="bad" role="alert">
      {error.describe()}
    </Text>
  );
}
