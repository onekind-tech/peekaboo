import { Sites } from '@/components/sites/sites';
import { Suspense } from 'react';

export default function Page() {
  return (
    <Suspense>
      <Sites />
    </Suspense>
  );
}
