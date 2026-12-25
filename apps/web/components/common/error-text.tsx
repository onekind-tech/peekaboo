import { Text } from '@/components/ui/text';

export const ErrorText = ({ children }: { children?: string }) =>
  children && (
    <Text as="p" tone="bad" role="alert">
      {children}
    </Text>
  );
