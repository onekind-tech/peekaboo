import { Settings } from '@/components/settings/settings';
import { Text } from '@/components/ui/text';

export default function Page() {
  return (
    <>
      <Text as="h1" variant="title">
        Settings
      </Text>
      <Settings />
    </>
  );
}
