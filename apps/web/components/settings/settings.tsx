'use client';

import { CodeBlock } from '@/components/common/code-block';
import { CopyButton } from '@/components/common/copy-button';
import { ErrorText } from '@/components/common/error-text';
import { ConfirmDialog } from '@/components/settings/confirm-dialog';
import { DidNotLoad } from '@/components/stats/state-message';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { useView } from '@/hooks/use-view';
import { scriptTag } from '@/lib/links';
import { RANGE_LABELS } from '@/lib/ranges';
import { cn } from '@/lib/utils';
import type { SiteView } from '@onekind/peekaboo-api-client';
import {
  useClearSite,
  useEvents,
  useLastVisit,
  useRemoveSite,
  useSetGoal,
  useSetPublicLink,
  useSites,
} from '@onekind/peekaboo-api-client/react';
import type { PresetRange } from '@onekind/peekaboo-contracts';
import { Format } from '@onekind/peekaboo-shared';
import { CheckIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState, type ReactNode } from 'react';

export function Settings() {
  const { site: host } = useView();
  const sites = useSites();
  const site = sites.data?.find((s) => s.host === host);
  if (sites.isError) return <DidNotLoad onRetry={() => void sites.refetch()} />;
  if (!site) return <Skeleton role="status" aria-label="Loading" className="h-100 rounded-sm" />;
  return (
    <div key={host}>
      <ScriptTag host={host} />
      <Goals host={host} />
      <PublicLink site={site} />
      <Export host={host} />
      <DangerZone host={host} />
    </div>
  );
}

const Section = (props: { title: string; about: string; children: ReactNode }) => (
  <section className="grid gap-x-16 gap-y-4 border-t py-6 desk:grid-cols-[300px_minmax(0,1fr)] desk:py-7">
    <div>
      <Text as="h2" variant="section" className="mb-1">
        {props.title}
      </Text>
      <Text as="p" tone="muted">
        {props.about}
      </Text>
    </div>
    <div className="flex min-w-0 flex-col items-start gap-3">{props.children}</div>
  </section>
);

const Line = (props: { title: string; about: string; children: ReactNode }) => (
  <div className="flex w-full items-center justify-between gap-4 border-b border-grid py-3">
    <span className="flex min-w-0 flex-col">
      <Text className="font-semibold break-words">{props.title}</Text>
      <Text tone="muted">{props.about}</Text>
    </span>
    {props.children}
  </div>
);

function ScriptTag({ host }: { host: string }) {
  const { data } = useLastVisit(host);
  return (
    <Section title="Script tag" about={`Paste this into the head of every page on ${host}.`}>
      {data &&
        (data.lastHitAt ? (
          <Text tone="good" className="flex items-center gap-1.5 font-medium">
            <CheckIcon className="size-4" aria-hidden />
            Installed. Last visit {Format.ago(data.lastHitAt)}.
          </Text>
        ) : (
          <Text tone="muted" className="font-medium">
            No visit has arrived yet.
          </Text>
        ))}
      <CodeBlock className="w-full">{scriptTag(host)}</CodeBlock>
      <CopyButton text={scriptTag(host)} />
    </Section>
  );
}

function Goals({ host }: { host: string }) {
  const events = useEvents({ site: host, range: '30d' });
  const setGoal = useSetGoal(host);
  const form = useRef<HTMLFormElement>(null);
  return (
    <Section
      title="Goals"
      about="Events you count as a success. They are marked on the Events page."
    >
      {events.data
        ?.filter((event) => event.goal)
        .map(({ name, visitors }) => (
          <Line
            key={name}
            title={name}
            about={`${Format.count(visitors)} ${visitors === 1 ? 'visitor' : 'visitors'} in the last 30 days`}
          >
            <Button
              variant="outline"
              aria-label={`Remove goal ${name}`}
              disabled={setGoal.isPending}
              onClick={() => setGoal.mutate({ name, on: false })}
            >
              Remove
            </Button>
          </Line>
        ))}
      <form
        ref={form}
        className="flex w-full flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const name = new FormData(event.currentTarget).get('name');
          if (typeof name !== 'string' || !name.trim()) return;
          setGoal.mutate(
            { name: name.trim(), on: true },
            { onSuccess: () => form.current?.reset() },
          );
        }}
      >
        <Input
          name="name"
          aria-label="Event name"
          placeholder="Event name, such as signup"
          maxLength={100}
          required
          className="w-65 max-desk:text-[16px]"
        />
        <Button type="submit" variant="outline" disabled={setGoal.isPending}>
          Add goal
        </Button>
      </form>
      <ErrorText error={setGoal.error} />
    </Section>
  );
}

function PublicLink({ site: { host, publicId } }: { site: SiteView }) {
  const setPublicLink = useSetPublicLink(host);
  const on = setPublicLink.isPending ? setPublicLink.variables : publicId !== null;
  const path = `/public?id=${publicId}`;
  return (
    <Section
      title="Public link"
      about="Anyone with the link can see the overview for this site. They cannot change anything."
    >
      <label className="flex min-h-6 items-center gap-3 font-medium">
        <Switch checked={on} onCheckedChange={(next) => setPublicLink.mutate(next)} />
        {on ? 'On. Anyone with the link can view.' : 'Off. Only people with the password can view.'}
      </label>
      {publicId && (
        <>
          <CodeBlock className="w-full">{location.origin + path}</CodeBlock>
          <div className="flex gap-2">
            <CopyButton text={location.origin + path} label="Copy link" />
            <a
              href={path}
              target="_blank"
              rel="noreferrer"
              className={cn(buttonVariants({ variant: 'outline' }))}
            >
              Open public page
            </a>
          </div>
          <Text as="p" tone="muted">
            Turning this off and on again makes a new link. The old one stops working.
          </Text>
        </>
      )}
      <ErrorText error={setPublicLink.error} />
    </Section>
  );
}

const EXPORT_RANGES: PresetRange[] = ['30d', '90d', '12mo', 'all'];

function Export({ host }: { host: string }) {
  const [range, setRange] = useState<PresetRange>('all');
  return (
    <Section
      title="Export"
      about="One row per day, page, source, country and device. Days are in UTC."
    >
      <div className="flex flex-wrap gap-2">
        <Select
          items={EXPORT_RANGES.map((value) => ({ value, label: RANGE_LABELS[value] }))}
          value={range}
          onValueChange={(next) => next && setRange(next)}
        >
          <SelectTrigger
            aria-label="Period to export"
            className="w-40 rounded-md bg-background text-base focus-visible:ring-0 dark:bg-background data-[size=default]:h-11 desk:data-[size=default]:h-9"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {EXPORT_RANGES.map((value) => (
              <SelectItem key={value} value={value} className="min-h-11 text-base desk:min-h-9">
                {RANGE_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <a
          href={`/v1/stats/export?${new URLSearchParams({ site: host, range })}`}
          download
          className={cn(buttonVariants({ variant: 'outline' }))}
        >
          Download CSV
        </a>
      </div>
    </Section>
  );
}

function DangerZone({ host }: { host: string }) {
  const router = useRouter();
  const clearSite = useClearSite();
  const removeSite = useRemoveSite();
  return (
    <Section
      title="Danger zone"
      about="Neither of these can be undone. Export your data first if you might need it."
    >
      <Line
        title="Delete this site’s data"
        about="Clears every visit and event. The site keeps recording."
      >
        <ConfirmDialog
          host={host}
          action="Delete data"
          title={`Delete all data for ${host}?`}
          run={() => clearSite.mutateAsync(host)}
        >
          Every visit and event is deleted now. The site, its goals and its public link stay. This
          cannot be undone.
        </ConfirmDialog>
      </Line>
      <Line title="Remove site" about="Deletes the site and all its data from Peekaboo.">
        <ConfirmDialog
          host={host}
          action="Remove site"
          title={`Remove ${host}?`}
          run={async () => {
            await removeSite.mutateAsync(host);
            router.push('/sites');
          }}
        >
          The site, its goals, its public link and all its data are deleted now. Take the script tag
          off your pages too. This cannot be undone.
        </ConfirmDialog>
      </Line>
    </Section>
  );
}
