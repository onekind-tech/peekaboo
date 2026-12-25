import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { Metadata } from 'next';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Credits, Header, WRAP } from '../chrome';
import { Markdown, ROOT } from '../docs/markdown';

const FILE = 'apps/homepage/app/privacy/privacy.md';

export const metadata: Metadata = {
  title: 'Privacy - Peekaboo',
  description: 'What peekaboo.onekind.tech records about its visitors.',
  alternates: { canonical: '/privacy' },
};

export default async function Page() {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="border-b">
        <Header />
      </div>
      <main className={cn(WRAP, 'flex-1 py-8 desk:py-14')}>
        <div className="flex max-w-[720px] flex-col gap-4">
          <Text as="h1" variant="band">
            Privacy
          </Text>
          <Markdown text={await readFile(join(ROOT, FILE), 'utf8')} file={FILE} />
        </div>
      </main>
      <footer>
        <Credits />
      </footer>
    </div>
  );
}
