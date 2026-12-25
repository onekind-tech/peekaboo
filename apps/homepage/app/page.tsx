import { Eyes } from '@/components/brand/eyes';
import { CodeBlock } from '@/components/common/code-block';
import { DataRow } from '@/components/stats/data-row';
import { Sparkline } from '@/components/stats/sparkline';
import { buttonVariants } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { EVENT_CALL, GITHUB_URL } from '@/lib/links';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';
import { Credits, Header, ON_GROUND, WRAP } from './chrome';
import { Code } from './code';
import { Demo } from './demo';
import { InstallCommand } from './install-command';
import { WatchingEyes } from './watching-eyes';

const SITES = [
  { host: 'acme.dev', visitors: '1,437', hours: [5, 6, 5, 8, 12, 9, 8, 13, 10, 15, 12, 18] },
  { host: 'blog.acme.dev', visitors: '612', hours: [9, 7, 8, 5, 6, 4, 7, 6, 9, 8, 11, 10] },
  { host: 'side-project.io', visitors: '88', hours: [0, 1, 0, 2, 1, 0, 3, 9, 6, 4, 2, 3] },
];

const FREE = [
  { number: '100,000', text: 'pageviews a day on Cloudflare’s free plan' },
  { number: '~2 million', text: 'pageviews kept before you need to clear some' },
  { number: 'Unlimited', text: 'sites, all in one dashboard' },
];

const STEPS = [
  {
    title: 'Install it',
    text: 'One command opens the Cloudflare login and creates the Worker and its database.',
    code: 'npx @onekind/peekaboo install',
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
    question: 'Is it really free?',
    answer:
      'Yes. Peekaboo is open source under the MIT licence, and a free Cloudflare account is enough to run it. If you pass the free limits, recording and the dashboard pause until midnight UTC. Cloudflare does not send a bill on the free plan.',
  },
  {
    question: 'How does it count visitors without cookies?',
    answer:
      'It turns the IP address, browser and site into a scrambled code with a random key that changes every day. The address itself is never stored. The trade-off: someone who returns tomorrow counts as a new visitor.',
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
      'flex min-w-0 flex-col justify-between gap-6 overflow-hidden rounded-lg border bg-sidebar p-6',
      className,
    )}
  >
    <div className="flex flex-col gap-1.5">
      <Text as="h3" variant="heading">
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
      <div className="bg-login-ground">
        <Header>
          <nav aria-label="Page" className="flex gap-1 max-desk:hidden">
            {['Features', 'Install', 'Questions'].map((name) => (
              <a
                key={name}
                href={`#${name.toLowerCase()}`}
                className={cn(buttonVariants({ variant: 'ghost' }), 'hover:bg-foreground/10')}
              >
                {name}
              </a>
            ))}
          </nav>
        </Header>
        <div
          className={cn(
            WRAP,
            'grid gap-x-6 gap-y-10 pt-8 desk:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] desk:pt-14',
          )}
        >
          <div className="flex flex-col items-start gap-5 desk:pb-16">
            <Text as="h1" variant="hero" className="max-w-[12ch] text-balance">
              Your traffic in one quick look
            </Text>
            <Text as="p" variant="heading" className="max-w-[46ch] leading-7 font-normal">
              Free, open-source web analytics that runs entirely on your own Cloudflare account. No
              cookies, no monthly bill, as many sites as you like.
            </Text>
            <div className="flex max-w-full flex-wrap gap-2.5">
              <InstallCommand />
              <a
                href="#install"
                className={cn(buttonVariants({ variant: 'outline' }), ON_GROUND, 'h-12 desk:h-12')}
              >
                See the three steps
              </a>
            </div>
          </div>
          <WatchingEyes className="w-[min(420px,80vw)] self-end justify-self-center desk:w-full" />
        </div>
      </div>
      <main>
        <div className="bg-[linear-gradient(var(--login-ground)_200px,var(--background)_200px)]">
          <section aria-label="Try the dashboard" className={WRAP}>
            <Demo />
            <Text as="p" tone="muted" className="pt-3 text-center">
              This is the real dashboard. Choose a number to chart it, or move along the line.
            </Text>
          </section>
        </div>

        <section id="features" className={cn(WRAP, 'flex flex-col gap-8 py-22')}>
          <Text as="h2" variant="band" className="max-w-[22ch] text-balance">
            Open it, read the number, go back to work
          </Text>
          <ul className="grid gap-4 desk:grid-cols-6">
            <Card
              title="All your sites in one place"
              text="Add as many as you like. See at a glance which one is having a good day."
              className="desk:col-span-3"
            >
              <ul className="-mb-6 overflow-hidden rounded-t-md border border-b-0 bg-background">
                {SITES.map(({ host, visitors, hours }) => (
                  <li
                    key={host}
                    className="grid grid-cols-[minmax(0,1fr)_96px_52px] items-center gap-4 border-b px-4 py-3 last:border-b-0"
                  >
                    <Text className="truncate font-semibold">{host}</Text>
                    <Sparkline values={hours} className="h-7" />
                    <Text className="text-right font-semibold">{visitors}</Text>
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
                  <DataRow label="newsletter" value="259" detail="18%" bar={0.62} />
                  <DataRow label="signup" value="130" detail="9%" bar={0.31} />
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
              <Text variant="hero">&lt;1 KB</Text>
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

        <section className="bg-login-ground">
          <div
            className={cn(
              WRAP,
              'grid items-center gap-x-12 gap-y-10 py-22 desk:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]',
            )}
          >
            <div className="flex flex-col gap-4">
              <Text as="h2" variant="hero">
                $0 a month
              </Text>
              <Text as="p" variant="heading" className="max-w-[36ch] leading-7 font-normal">
                There is no paid version. Peekaboo uses only Cloudflare services that are free up to
                a limit, and on the free plan the limit is a pause, not a bill.
              </Text>
            </div>
            <dl className="flex flex-col">
              {FREE.map(({ number, text }) => (
                <div
                  key={number}
                  className="flex flex-col gap-x-6 border-t border-foreground/25 py-4 last:border-b desk:flex-row desk:items-baseline"
                >
                  <Text as="dt" variant="band" className="desk:w-50">
                    {number}
                  </Text>
                  <Text as="dd" variant="lead">
                    {text}
                  </Text>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="install" className={cn(WRAP, 'flex flex-col gap-10 py-22')}>
          <Text as="h2" variant="band">
            Up and running in three steps
          </Text>
          <ol className="grid gap-x-10 gap-y-10 desk:grid-cols-3">
            {STEPS.map(({ title, text, code, lang }, i) => (
              <li key={title} className="flex min-w-0 flex-col gap-2">
                <Text
                  variant="state"
                  className="mb-2 flex size-11 items-center justify-center rounded-full bg-brand text-brand-foreground"
                >
                  {i + 1}
                </Text>
                <Text as="h3" variant="heading">
                  {title}
                </Text>
                <Text as="p" variant="lead" tone="muted" className="mb-2">
                  {text}
                </Text>
                <Code lang={lang} className="mt-auto">
                  {code}
                </Code>
              </li>
            ))}
          </ol>
        </section>

        <section id="questions" className="border-t bg-sidebar">
          <div
            className={cn(
              WRAP,
              'grid gap-x-12 gap-y-8 py-22 desk:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]',
            )}
          >
            <Text as="h2" variant="band">
              Good questions
            </Text>
            <div className="border-t">
              {QUESTIONS.map(({ question, answer }) => (
                <details key={question} className="group border-b">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden">
                    <Text as="h3" variant="heading">
                      {question}
                    </Text>
                    <Text
                      variant="state"
                      tone="muted"
                      aria-hidden
                      className="transition-transform group-open:rotate-45"
                    >
                      +
                    </Text>
                  </summary>
                  <Text as="p" variant="lead" tone="muted" className="max-w-[64ch] pb-5">
                    {answer}
                  </Text>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer>
        <div className="overflow-hidden bg-login-ground">
          <div className={cn(WRAP, 'flex flex-col items-center gap-6 pt-22 text-center')}>
            <Text as="h2" variant="hero">
              Go on, have a look
            </Text>
            <div className="flex max-w-full flex-wrap justify-center gap-2.5">
              <InstallCommand />
              <a
                href={GITHUB_URL}
                className={cn(buttonVariants({ variant: 'outline' }), ON_GROUND, 'h-12 desk:h-12')}
              >
                Read the code on GitHub
              </a>
            </div>
            <WatchingEyes className="mt-6 w-[min(300px,70vw)]" />
          </div>
        </div>
        <Credits />
      </footer>
    </>
  );
}
