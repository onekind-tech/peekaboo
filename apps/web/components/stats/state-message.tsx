import { Eyes } from '@/components/brand/eyes';
import { Button, buttonVariants } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

interface StateMessageProps {
  eyes?: ComponentProps<typeof Eyes>;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

export const StateMessage = ({ eyes, title, children, action }: StateMessageProps) => (
  <div className="flex max-w-[460px] flex-col items-start gap-3 py-14">
    {eyes && <Eyes {...eyes} />}
    <Text as="h2" variant="state">
      {title}
    </Text>
    <Text as="p" variant="lead" tone="muted">
      {children}
    </Text>
    {action}
  </div>
);

export const DidNotLoad = ({ onRetry }: { onRetry: () => void }) => (
  <StateMessage
    eyes={{ state: 'crossed' }}
    title="This data did not load"
    action={<Button onClick={onRetry}>Try again</Button>}
  >
    Your Cloudflare account did not answer in time. Your data is safe and visits are still being
    recorded.
  </StateMessage>
);

export const NothingMatches = ({ onClear }: { onClear: () => void }) => (
  <StateMessage
    eyes={{ state: 'side' }}
    title="Nothing matches these filters"
    action={
      <Button variant="outline" onClick={onClear}>
        Clear all filters
      </Button>
    }
  >
    No visits in this period fit every filter. Remove one, or choose a longer date range.
  </StateMessage>
);

export const NoVisits = ({ site, settingsHref }: { site: string; settingsHref: string }) => (
  <StateMessage
    eyes={{ state: 'shut' }}
    title="No visits yet"
    action={
      <Link href={settingsHref} className={cn(buttonVariants({ variant: 'outline' }))}>
        Check the script tag
      </Link>
    }
  >
    Nothing was recorded for {site} in this period. If the site is new, check that the script tag is
    on every page.
  </StateMessage>
);
