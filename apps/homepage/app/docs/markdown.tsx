import { CopyButton } from '@/components/common/copy-button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Text } from '@/components/ui/text';
import { GITHUB_URL } from '@/lib/links';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactElement } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Code } from '../code';
import { PAGES } from './pages';

export const ROOT = join(process.cwd(), '../..');

// The same ids as on GitHub, so links to a heading work in both places.
const headingId = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s/g, '-');

function siteUrl(url: string, from: string): string {
  if (/^(https?:|mailto:|#)/.test(url)) return url;
  const [path = '', hash] = url.split('#');
  const target = join(from, '..', path);
  if (!existsSync(join(ROOT, target))) throw new Error(`${from} links to ${url}, which is missing`);
  const page = PAGES.find(({ file }) => file === target);
  return (
    (page ? `/docs/${page.slug}` : `${GITHUB_URL}/blob/main/${target}`) + (hash ? `#${hash}` : '')
  );
}

const COMPONENTS: Components = {
  h2: ({ children }) => (
    <Text as="h2" variant="state" id={headingId(children as string)} className="mt-6 scroll-mt-6">
      {children}
    </Text>
  ),
  p: ({ children }) => (
    <Text as="p" variant="lead">
      {children}
    </Text>
  ),
  ul: ({ children }) => <ul className="flex list-disc flex-col gap-2 pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="flex list-decimal flex-col gap-2 pl-5">{children}</ol>,
  li: ({ children }) => (
    <Text as="li" variant="lead">
      {children}
    </Text>
  ),
  a: ({ href, children }) => (
    <a href={href} className="text-link underline underline-offset-2">
      {children}
    </a>
  ),
  img: ({ src, alt }) => <img src={src} alt={alt} className="rounded-md border" />,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  pre: ({ children }) => {
    const { props } = children as ReactElement<{ children: string; className: string }>;
    const text = props.children.trimEnd();
    return (
      <div className="relative">
        <Code lang={props.className.replace('language-', '')} className="pr-20">
          {text}
        </Code>
        <CopyButton text={text} variant="ghost" className="absolute top-1 right-1 h-9" />
      </div>
    );
  },
  code: ({ children }) => (
    <code className="rounded-sm border bg-sidebar px-1 py-0.5 font-mono text-sm break-words">
      {children}
    </code>
  ),
  table: ({ children }) => <Table>{children}</Table>,
  thead: ({ children }) => <TableHeader>{children}</TableHeader>,
  tbody: ({ children }) => <TableBody>{children}</TableBody>,
  tr: ({ children }) => <TableRow>{children}</TableRow>,
  th: ({ children }) => <TableHead>{children}</TableHead>,
  td: ({ children }) => (
    <TableCell className="align-top whitespace-normal first:whitespace-nowrap">
      <Text>{children}</Text>
    </TableCell>
  ),
};

export const Markdown = ({ text, file }: { text: string; file: string }) => (
  <ReactMarkdown
    remarkPlugins={[remarkGfm]}
    components={COMPONENTS}
    urlTransform={(url) => siteUrl(url, file)}
  >
    {text}
  </ReactMarkdown>
);
