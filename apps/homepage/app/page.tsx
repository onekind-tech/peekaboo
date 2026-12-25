import { Eyes } from '@/components/brand/eyes';
import { CodeBlock } from '@/components/common/code-block';
import { DataRow } from '@/components/stats/data-row';
import { Sparkline } from '@/components/stats/sparkline';
import { buttonVariants } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { EVENT_CALL, GITHUB_URL } from '@/lib/links';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  Accent,
  Credits,
  DOCS_URL,
  Header,
  INSTALL_COMMAND,
  Label,
  NAV_LINK,
  WRAP,
} from './chrome';
import { Code } from './code';
import { Demo } from './demo';
import { InstallCommand } from './install-command';
import { WatchingEyes } from './watching-eyes';

const PANEL = 'rounded-lg border bg-linear-to-b from-white/[0.045] to-white/[0.012]';
const BIG_BUTTON = 'h-13 px-6 text-md desk:h-13';

const SITES = [
  { host: 'acme.dev', visitors: '1,437', hours: [5, 6, 5, 8, 12, 9, 8, 13, 10, 15, 12, 18] },
  { host: 'blog.acme.dev', visitors: '612', hours: [9, 7, 8, 5, 6, 4, 7, 6, 9, 8, 11, 10] },
  { host: 'side-project.io', visitors: '88', hours: [0, 1, 0, 2, 1, 0, 3, 9, 6, 4, 2, 3] },
];

const PROMISES = ['MIT license', 'Cloudflare free plan', 'No cookies', 'Unlimited sites'];

const CHOICES = [
  {
    name: 'Hosted analytics',
    rows: ['On someone else’s servers', 'None', 'Create an account', 'Usually a monthly fee'],
  },
  {
    name: 'Self-hosted on a server',
    rows: [
      'On your server',
      'Updates, backups and restarts',
      'Server, database and HTTPS',
      'The price of the server',
    ],
  },
  {
    name: 'Peekaboo',
    rows: [
      'In your own Cloudflare account',
      'No server to look after',
      'One command',
      '$0 on Cloudflare’s free plan',
    ],
  },
];
const CHOICE_LABELS = ['Your data', 'Upkeep', 'Setup', 'Cost'];

const PARTS = [
  {
    label: 'Cloudflare Workers',
    title: 'Runs only when needed',
    text: 'Peekaboo is serverless. It wakes up when a visit arrives, so there is no machine to keep running, patch or restart.',
  },
  {
    label: 'Cloudflare D1',
    title: 'Your own database',
    text: 'Every visit is stored in your account. Cloudflare runs the database and lets you go back to any moment of the last 7 days.',
  },
  {
    label: 'Wrangler',
    title: 'One command, also for updates',
    text: 'It creates everything the first time. Run it again to update; your data, password and domain stay.',
  },
];

const FREE = [
  { number: 'Up to 100,000', text: 'pageviews a day' },
  { number: '~2 million', text: 'pageviews kept before you need to clear some' },
  { number: 'Unlimited', text: 'sites, all in one dashboard' },
  { number: 'MIT license', text: 'use it, change it and share it, also at work' },
];

const STEPS = [
  {
    title: 'Install it',
    text: 'One command opens the Cloudflare login and creates the Worker and its database.',
    code: INSTALL_COMMAND,
    lang: 'sh',
  },
  {
    title: 'Choose a password',
    text: 'The installer asks for it. Everyone who should see your numbers uses the same one.',
    code: 'Enter a secret value: ********',
    lang: 'text',
  },
  {
    title: 'Add your site',
    text: 'Sign in, enter your domain and paste one line into your pages.',
    code: '<script defer data-site-id="acme.dev" src="…/t.js"></script>',
    lang: 'html',
  },
];

const QUESTIONS = [
  {
    question: 'Do I have to look after a server?',
    answer:
      'No. Peekaboo runs on Cloudflare Workers and stores its data in Cloudflare D1, and Cloudflare runs both. The one thing left to you is updating Peekaboo when you want a newer version, with the same command that installed it.',
  },
  {
    question: 'Is it really free?',
    answer:
      'Yes. Peekaboo is open source under the MIT license, and a free Cloudflare account is enough to run it. If you pass the free limits, recording and the dashboard pause until midnight UTC. Cloudflare does not send a bill on the free plan.',
  },
  {
    question: 'How does it count visitors without cookies?',
    answer:
      'It turns the IP address, browser and site into a scrambled code with a random key that changes every day. The address itself is never stored. The trade-off: someone who returns tomorrow counts as a new visitor.',
  },
  {
    question: 'Is it GDPR compliant?',
    answer:
      'Peekaboo is built to collect little: no cookies, no stored IP addresses, and data in your own Cloudflare account. Whether your site complies also depends on how you use it, so check whether you need consent and mention Peekaboo in your privacy policy.',
  },
  {
    question: 'Will it slow my site down?',
    answer:
      'The script is under 1 KB compressed. It downloads in the background and never holds up your page. It also works with single-page apps.',
  },
  {
    question: 'What do I need to install it?',
    answer:
      'A Cloudflare account and Node 22.12 or newer on your computer. Your website can be hosted anywhere.',
  },
  {
    question: 'Who can see my numbers?',
    answer:
      'Only people with your password. You can also turn on a public link for one site, which shows its overview and nothing else.',
  },
  {
    question: 'Can I take my data with me?',
    answer:
      'Yes. It sits in a database in your own Cloudflare account, and you can export it as CSV or delete it at any time.',
  },
];

interface CardProps {
  title: string;
  text: string;
  className?: string;
  children: ReactNode;
}

const Card = ({ title, text, className, children }: CardProps) => (
  <li
    className={cn(
      PANEL,
      'flex min-w-0 flex-col justify-between gap-7 overflow-hidden p-6 desk:p-8',
      className,
    )}
  >
    <div className="flex flex-col gap-2">
      <Text as="h3" variant="state">
        {title}
      </Text>
      <Text as="p" variant="lead" tone="muted">
        {text}
      </Text>
    </div>
    {children}
  </li>
);

export default function Page() {
  return (
    <>
      <Header>
        <nav aria-label="Page" className="flex max-desk:hidden">
          {['Why', 'Features', 'Install', 'Questions'].map((name) => (
            <a key={name} href={`#${name.toLowerCase()}`} className={NAV_LINK}>
              {name}
            </a>
          ))}
        </nav>
      </Header>
      <main>
        <div className={cn(WRAP, 'flex flex-col items-center gap-7 pt-14 text-center desk:pt-20')}>
          <Text as="h1" variant="hero" className="max-w-[16ch] text-balance">
            Self-hosted analytics, <Accent>no server to run</Accent>
          </Text>
          <Text
            as="p"
            variant="heading"
            tone="muted"
            className="max-w-[52ch] leading-7.5 font-normal text-balance"
          >
            Peekaboo runs serverless on your own Cloudflare account, and the free plan is enough.
            One command sets it up, and your data stays with you.
          </Text>
          <div className="flex max-w-full flex-wrap justify-center gap-3">
            <Link href={DOCS_URL} className={cn(buttonVariants(), BIG_BUTTON)}>
              Install Peekaboo
            </Link>
            <InstallCommand />
          </div>
          <ul className="flex flex-wrap justify-center gap-x-8 gap-y-2">
            {PROMISES.map((promise) => (
              <li key={promise}>
                <Label>{promise}</Label>
              </li>
            ))}
          </ul>
          <WatchingEyes className="mt-6 w-[min(260px,64vw)]" />
        </div>

        <section aria-label="Try the dashboard" className={WRAP}>
          <Demo />
          <Text as="p" tone="muted" className="pt-4 text-center">
            This is the real dashboard. Choose a number to chart it, or move along the line.
          </Text>
        </section>

        <section id="why" className={cn(WRAP, 'flex scroll-mt-8 flex-col gap-12 pt-32')}>
          <Text as="h2" variant="band" className="max-w-[20ch] text-balance">
            Own your data <Accent>without the upkeep</Accent>
          </Text>
          <ul className="grid gap-4.5 desk:grid-cols-3">
            {CHOICES.map(({ name, rows }, i) => {
              const ours = i === CHOICES.length - 1;
              return (
                <li
                  key={name}
                  className={cn(PANEL, 'p-6 desk:p-8', ours && 'border-brand/50 bg-brand/5')}
                >
                  <Text as="h3" variant="state" className={cn(ours && 'text-brand')}>
                    {name}
                  </Text>
                  <dl className="mt-5">
                    {rows.map((row, r) => (
                      <div key={row} className="flex flex-col gap-1 border-t py-3.5 last:pb-0">
                        <dt>
                          <Label>{CHOICE_LABELS[r]}</Label>
                        </dt>
                        <Text as="dd" variant="lead" tone={ours ? 'default' : 'muted'}>
                          {row}
                        </Text>
                      </div>
                    ))}
                  </dl>
                </li>
              );
            })}
          </ul>
          <ul className="grid gap-x-12 gap-y-8 pt-4 desk:grid-cols-3">
            {PARTS.map(({ label, title, text }) => (
              <li key={label} className="flex flex-col gap-2">
                <Label>{label}</Label>
                <Text as="h3" variant="state" className="mt-1">
                  {title}
                </Text>
                <Text as="p" variant="lead" tone="muted">
                  {text}
                </Text>
              </li>
            ))}
          </ul>
        </section>

        <section id="features" className={cn(WRAP, 'flex scroll-mt-8 flex-col gap-12 pt-32')}>
          <Text as="h2" variant="band" className="max-w-[20ch] text-balance">
            Open it, read the number, <Accent>go back to work</Accent>
          </Text>
          <ul className="grid gap-4.5 desk:grid-cols-6">
            <Card
              title="All your sites in one place"
              text="Add as many as you like. See at a glance which one is having a good day."
              className="desk:col-span-3"
            >
              <ul className="overflow-hidden rounded-md border bg-background">
                {SITES.map(({ host, visitors, hours }) => (
                  <li
                    key={host}
                    className="grid grid-cols-[minmax(0,1fr)_96px_52px] items-center gap-4 border-b px-4 py-3 last:border-b-0"
                  >
                    <Text className="truncate font-medium">{host}</Text>
                    <Sparkline values={hours} className="h-7" />
                    <Text className="text-right font-medium">{visitors}</Text>
                  </li>
                ))}
              </ul>
            </Card>
            <Card
              title="See what people do, not only where they go"
              text="Send an event with one line, mark it as a goal and follow its conversion rate."
              className="desk:col-span-3"
            >
              <div className="flex flex-col gap-3">
                <Code lang="js" className="bg-background">
                  {EVENT_CALL}
                </Code>
                <div>
                  <DataRow label="newsletter" value="259" detail="18.0%" bar={0.62} />
                  <DataRow label="signup" value="130" detail="9.0%" bar={0.31} />
                </div>
              </div>
            </Card>
            <Card
              title="No cookies"
              text="Nothing is stored in your visitors’ browsers, and their IP addresses are never saved."
              className="desk:col-span-2"
            >
              <Eyes state="shut" className="w-40 self-center" />
            </Card>
            <Card
              title="A tiny script"
              text="It downloads in the background and never holds up your page. Size as sent, compressed."
              className="desk:col-span-2"
            >
              <Text variant="hero">
                &lt;1 <Accent>KB</Accent>
              </Text>
            </Card>
            <Card
              title="Share or export"
              text="Give anyone a read-only link to one site, or download everything as CSV."
              className="desk:col-span-2"
            >
              <CodeBlock className="bg-background">/public?id=f59b3fd2-50dc</CodeBlock>
            </Card>
          </ul>
        </section>

        <section className={cn(WRAP, 'pt-32')}>
          <div className="grid overflow-hidden rounded-lg border border-brand/20 bg-brand/5 desk:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div className="flex flex-col justify-center gap-5 p-6 desk:p-12">
              <Text as="h2" variant="hero">
                $0 <Accent>a month</Accent>
              </Text>
              <Text as="p" variant="lead" tone="muted" className="max-w-[44ch]">
                Peekaboo is built to fit Cloudflare’s free plan, and there is no paid version. If
                you ever pass a daily limit, it pauses until midnight UTC. You do not get a bill.
              </Text>
            </div>
            <dl className="flex flex-col border-brand/20 max-desk:border-t desk:border-l">
              {FREE.map(({ number, text }) => (
                <div
                  key={number}
                  className="flex flex-1 flex-col justify-center gap-1 border-b border-brand/20 px-6 py-6 last:border-b-0 desk:px-10"
                >
                  <Text as="dt" variant="band">
                    {number}
                  </Text>
                  <Text as="dd" variant="lead" tone="muted">
                    {text}
                  </Text>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="install" className={cn(WRAP, 'flex scroll-mt-8 flex-col gap-12 pt-32')}>
          <Text as="h2" variant="band">
            Up and running in <Accent>three steps</Accent>
          </Text>
          <ol className="grid gap-4.5 desk:grid-cols-3">
            {STEPS.map(({ title, text, code, lang }, i) => (
              <li key={title} className={cn(PANEL, 'flex min-w-0 flex-col gap-2 p-6 desk:p-8')}>
                <Label>Step {i + 1}</Label>
                <Text as="h3" variant="state" className="mt-3">
                  {title}
                </Text>
                <Text as="p" variant="lead" tone="muted" className="mb-5">
                  {text}
                </Text>
                <Code lang={lang} className="mt-auto bg-background">
                  {code}
                </Code>
              </li>
            ))}
          </ol>
        </section>

        <section
          id="questions"
          className={cn(
            WRAP,
            'grid scroll-mt-8 gap-x-12 gap-y-8 pt-32 desk:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]',
          )}
        >
          <Text as="h2" variant="band">
            Good <Accent>questions</Accent>
          </Text>
          <div className="border-t">
            {QUESTIONS.map(({ question, answer }) => (
              <details key={question} className="group border-b">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
                  <Text as="h3" variant="heading" className="font-medium">
                    {question}
                  </Text>
                  <Text
                    variant="state"
                    aria-hidden
                    className="text-brand transition-transform group-open:rotate-45"
                  >
                    +
                  </Text>
                </summary>
                <Text as="p" variant="lead" tone="muted" className="max-w-[64ch] pb-6">
                  {answer}
                </Text>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="pt-36">
        <div className={cn(WRAP, 'flex flex-col items-center gap-8 text-center')}>
          <Text as="h2" variant="band">
            Go on, <Accent>have a look</Accent>
          </Text>
          <div className="flex max-w-full flex-wrap justify-center gap-3">
            <InstallCommand />
            <a
              href={GITHUB_URL}
              className={cn(buttonVariants({ variant: 'outline' }), BIG_BUTTON, 'bg-transparent')}
            >
              Read the code on GitHub
            </a>
          </div>
          <WatchingEyes className="mt-4 w-[min(200px,50vw)]" />
        </div>
        <Credits />
      </footer>
    </>
  );
}
