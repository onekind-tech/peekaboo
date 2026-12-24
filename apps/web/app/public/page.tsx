import { PublicDashboard } from '@/components/public/public-dashboard';
import { Suspense } from 'react';

export default function Page() {
  return (
    <Suspense>
      <PublicDashboard />
    </Suspense>
  );
}
