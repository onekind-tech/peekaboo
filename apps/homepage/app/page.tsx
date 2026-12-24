import { PeekingEyes } from '@/components/brand/eyes';
import { LogoMark } from '@/components/brand/logo';
import { CodeBlock } from '@/components/common/code-block';
import { buttonVariants } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { GITHUB_URL } from '@/lib/links';
import { cn } from '@/lib/utils';

const WRAP = 'mx-auto w-full max-w-[1120px] px-6';
const LARGE = 'h-12 px-5 text-[16px] desk:h-12';
const ON_GROUND = 'border-foreground bg-transparent hover:bg-foreground/10';

const POINTS = [
  {
    title: 'Everything filters',
    text: 'Click a page, a source or a country and every number on the site view follows. The filter stays with you as you move around.',
  },
  {
    title: 'Your account, your data',
    text: 'Visits are stored in your Cloudflare account and nowhere else. Export them as CSV or delete them whenever you want.',
  },
  {
    title: 'No cookies, with one trade-off',
    text: 'Peekaboo cannot recognise someone from one day to the next. A person who returns tomorrow counts as a new visitor.',
  },
];

const STEPS = [
  {
    title: 'Install it',
    text: 'Opens the Cloudflare login, then creates the Worker and its database. A free account is enough.',
    code: 'npx @onekind/peekaboo install',
  },
  {
    title: 'Choose a password',
    text: 'The installer asks for it. Everyone who should see your numbers signs in with the same one.',
    code: 'Enter a secret value: ********',
  },
  {
    title: 'Add your site',
    text: 'Sign in at the address you were given, enter your domain and paste one line into your pages.',
    code: '<script defer data-site-id="acme.dev" src="…/t.js"></script>',
  },
];

export default function Page() {
  return (
    <main>
      <div className="bg-login-ground">
        <header className={cn(WRAP, 'flex h-19 items-center gap-2')}>
          <span className="mr-auto flex items-center gap-[9px] font-brand text-[19px] font-bold tracking-[-0.02em]">
            <LogoMark />
            peekaboo
          </span>
          <a href={GITHUB_URL} className={cn(buttonVariants({ variant: 'outline' }), ON_GROUND)}>
            GitHub
          </a>
        </header>
        <div className={cn(WRAP, 'flex flex-col items-start gap-5 pt-8 desk:pt-14')}>
          <Text as="h1" variant="hero" className="max-w-[12ch] text-balance">
            Your traffic in one quick look
          </Text>
          <Text as="p" variant="heading" className="max-w-[56ch] leading-7 font-normal">
            Peekaboo is free, open-source web analytics that runs entirely on your own Cloudflare
            account. No cookies, one shared password, as many sites as you like.
          </Text>
          <div className="flex flex-wrap gap-2.5">
            <a
              href="#deploy"
              className={cn(
                buttonVariants(),
                LARGE,
                'bg-login-eyes text-white hover:bg-login-eyes/85 dark:text-brand-foreground',
              )}
            >
              Deploy it in three steps
            </a>
            <a
              href={GITHUB_URL}
              className={cn(buttonVariants({ variant: 'outline' }), LARGE, ON_GROUND)}
            >
              Read the code on GitHub
            </a>
          </div>
        </div>
        <div className={cn(WRAP, 'pt-10')}>
          <div className="mr-[8%] ml-auto w-[min(300px,60vw)]">
            <PeekingEyes state="open" />
          </div>
        </div>
      </div>
      <div className="bg-[linear-gradient(var(--login-ground)_160px,var(--background)_160px)]">
        <figure className={WRAP}>
          <img
            src="/overview.png"
            width={1440}
            height={1060}
            alt="The Peekaboo overview for acme.dev: 1,437 visitors in the last 30 days, a chart of visitors per day, and lists of top pages, sources, countries, devices and events"
            className="h-auto w-full rounded-lg border shadow-pop"
          />
          <Text as="figcaption" variant="note" tone="muted" className="pt-3">
            Sample data
          </Text>
        </figure>
      </div>
      <section className={cn(WRAP, 'flex flex-col gap-8 py-22')}>
        <Text as="h2" variant="band" className="max-w-[22ch]">
          Open it, read the number, go back to work
        </Text>
        <div className="grid gap-x-12 gap-y-8 desk:grid-cols-3">
          {POINTS.map(({ title, text }) => (
            <div key={title} className="flex flex-col gap-2">
              <Text as="h3" variant="heading">
                {title}
              </Text>
              <Text as="p" variant="lead" tone="muted">
                {text}
              </Text>
            </div>
          ))}
        </div>
      </section>
      <section id="deploy" className="bg-sidebar">
        <div className={cn(WRAP, 'flex flex-col items-start gap-8 py-22')}>
          <Text as="h2" variant="band">
            Deploy in three steps
          </Text>
          <ol className="grid w-full gap-x-12 gap-y-8 desk:grid-cols-3">
            {STEPS.map(({ title, text, code }, i) => (
              <li key={title} className="flex min-w-0 flex-col gap-2">
                <Text variant="band">{i + 1}</Text>
                <Text as="h3" variant="heading">
                  {title}
                </Text>
                <Text as="p" variant="lead" tone="muted">
                  {text}
                </Text>
                <CodeBlock className="mt-auto bg-background">{code}</CodeBlock>
              </li>
            ))}
          </ol>
          <a href={GITHUB_URL} className={cn(buttonVariants(), LARGE)}>
            Get it on GitHub
          </a>
        </div>
      </section>
      <footer className="border-t">
        <div className={cn(WRAP, 'flex flex-wrap gap-x-6 gap-y-2 py-6')}>
          <Text tone="muted" className="mr-auto">
            Peekaboo is free and open source. Made by{' '}
            <a href="https://onekind.tech" className="text-link hover:underline">
              onekind
            </a>
            .
          </Text>
          <a href={GITHUB_URL} className="text-link hover:underline">
            GitHub
          </a>
        </div>
      </footer>
    </main>
  );
}
