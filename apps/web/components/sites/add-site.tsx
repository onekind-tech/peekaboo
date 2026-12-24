'use client';

import { Eyes } from '@/components/brand/eyes';
import { BackLink } from '@/components/common/back-link';
import { CodeBlock } from '@/components/common/code-block';
import { CopyButton } from '@/components/common/copy-button';
import { PlainFrame } from '@/components/layout/plain-frame';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { scriptTag } from '@/lib/links';
import { cn } from '@/lib/utils';
import { useAddSite, useLastVisit } from '@onekind/peekaboo-api-client/react';
import Link from 'next/link';
import { useState } from 'react';

export function AddSite() {
  const [host, setHost] = useState('');
  return (
    <PlainFrame>
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-7 desk:mt-6">
        <BackLink href="/sites">All sites</BackLink>
        <Text as="h1" variant="band">
          Add a site
        </Text>
        {host ? (
          <Install host={host} onChange={() => setHost('')} />
        ) : (
          <DomainForm onAdded={setHost} />
        )}
      </div>
    </PlainFrame>
  );
}

function DomainForm({ onAdded }: { onAdded: (host: string) => void }) {
  const addSite = useAddSite();
  const { error } = addSite;
  return (
    <form
      className="flex flex-col gap-2"
      action={(form) => {
        const host = form.get('host');
        if (typeof host !== 'string') return;
        addSite.mutate(host, { onSuccess: (site) => onAdded(site.host) });
      }}
    >
      <Text as="label" htmlFor="host" className="font-semibold">
        Domain
      </Text>
      <div className="flex flex-wrap gap-2">
        <Input
          id="host"
          name="host"
          placeholder="acme.dev"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          aria-invalid={Boolean(error)}
          aria-describedby="host-note"
          className="w-auto flex-[1_1_220px] text-[16px] desk:h-11"
        />
        <Button type="submit" className="desk:h-11" disabled={addSite.isPending}>
          Continue
        </Button>
      </div>
      <div id="host-note" className="flex flex-col gap-2">
        {error && (
          <Text as="p" tone="bad" role="alert" className="font-medium">
            {error.status === 400
              ? 'Enter a domain such as acme.dev.'
              : 'The site was not added. Try again.'}
          </Text>
        )}
        <Text as="p" tone="muted">
          Subdomains count as separate sites.
        </Text>
      </div>
    </form>
  );
}

function Install({ host, onChange }: { host: string; onChange: () => void }) {
  const visit = useLastVisit(host, { waiting: true });
  return (
    <>
      <div className="flex items-center justify-between gap-4 border-y border-grid py-2.5">
        <Text variant="heading" className="min-w-0 truncate" title={host}>
          {host}
        </Text>
        <Button variant="outline" onClick={onChange}>
          Change
        </Button>
      </div>
      <div className="flex flex-col gap-2.5">
        <Text as="h2" variant="section">
          Paste this into the head of every page
        </Text>
        <CodeBlock>{scriptTag(host)}</CodeBlock>
        <CopyButton
          text={scriptTag(host)}
          label="Copy script tag"
          variant="default"
          className="self-start"
        />
      </div>
      <div aria-live="polite">
        {visit.data?.lastHitAt ? (
          <Panel
            eyes={<Eyes state="open" tone="brand" className="w-32" />}
            title="It’s working"
            className="bg-[#ffcf33] text-brand-foreground"
          >
            <Text as="p">Visits to {host} are coming in.</Text>
            <Link
              href={`/overview?${new URLSearchParams({ site: host })}`}
              className={cn(
                buttonVariants(),
                'mt-2 self-start bg-brand-foreground text-white hover:bg-brand-foreground/85',
              )}
            >
              Open dashboard
            </Link>
          </Panel>
        ) : (
          <Panel
            eyes={<Eyes state="shut" className="w-32" />}
            title="Waiting for the first visit"
            className="bg-sidebar"
          >
            <Text as="p" tone="muted">
              Add the tag, then open your site. It can be live or still on localhost. This page
              changes by itself when the visit arrives. If nothing happens after a minute, turn off
              your ad blocker and reload your site.
            </Text>
          </Panel>
        )}
      </div>
    </>
  );
}

interface PanelProps {
  eyes: React.ReactNode;
  title: string;
  className: string;
  children: React.ReactNode;
}

const Panel = ({ eyes, title, className, children }: PanelProps) => (
  <div className={cn('flex flex-wrap items-center gap-x-7 gap-y-5 rounded-lg p-7', className)}>
    {eyes}
    <div className="flex flex-[1_1_260px] flex-col gap-1">
      <Text as="h2" variant="state">
        {title}
      </Text>
      {children}
    </div>
  </div>
);
