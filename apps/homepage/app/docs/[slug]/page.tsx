import { Text } from '@/components/ui/text';
import { GITHUB_URL } from '@/lib/links';
import { cn } from '@/lib/utils';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Credits, Header, WRAP } from '../../chrome';
import { Markdown, ROOT } from '../markdown';
import { PAGES } from '../pages';

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => PAGES.map(({ slug }) => ({ slug }));

async function findPage({ params }: Props) {
  const { slug } = await params;
  return PAGES.find((page) => page.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug, title: name, description } = await findPage(props);
  const title = `${name} - Peekaboo docs`;
  const url = `/docs/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      url,
      siteName: 'Peekaboo',
      title,
      description,
      images: '/opengraph-image.png',
    },
  };
}

const PageList = ({ current }: { current: string }) => (
  <ul className="flex flex-col gap-0.5">
    {PAGES.map(({ slug, title }) => (
      <li key={slug}>
        <Link
          href={`/docs/${slug}`}
          aria-current={slug === current ? 'page' : undefined}
          className={cn(
            'block rounded-md px-3 py-2 text-base text-muted-foreground hover:bg-muted hover:text-foreground',
            slug === current && 'bg-muted font-semibold text-foreground',
          )}
        >
          {title}
        </Link>
      </li>
    ))}
  </ul>
);

export default async function Page(props: Props) {
  const { slug, file, title, description } = await findPage(props);
  const text = await readFile(join(ROOT, file), 'utf8');
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="bg-login-ground">
        <Header />
      </div>
      <div
        className={cn(
          WRAP,
          'grid flex-1 content-start gap-x-14 gap-y-8 py-8 desk:grid-cols-[200px_minmax(0,1fr)] desk:py-14',
        )}
      >
        <nav aria-label="Docs">
          <div className="sticky top-8 max-desk:hidden">
            <PageList current={slug} />
          </div>
          <details className="rounded-md border desk:hidden">
            <summary className="cursor-pointer px-3 py-2.5 text-base font-semibold">
              All docs pages
            </summary>
            <div className="border-t p-1.5">
              <PageList current={slug} />
            </div>
          </details>
        </nav>
        <main className="flex max-w-[720px] min-w-0 flex-col gap-4">
          <Text as="h1" variant="band">
            {title}
          </Text>
          <Text as="p" variant="heading" tone="muted" className="mb-2 font-normal">
            {description}
          </Text>
          <Markdown text={text.replace(/^# .*\n/, '')} file={file} />
          <a
            href={`${GITHUB_URL}/edit/main/${file}`}
            className="mt-8 self-start text-base text-link hover:underline"
          >
            Edit this page on GitHub
          </a>
        </main>
      </div>
      <footer className="border-t">
        <Credits />
      </footer>
    </div>
  );
}
