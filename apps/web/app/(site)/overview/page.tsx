import { Overview } from '@/components/overview/overview';
import { Text } from '@/components/ui/text';

export default function Page() {
  return (
    <>
      <Text as="h1" className="sr-only">
        Overview
      </Text>
      <Overview />
    </>
  );
}
