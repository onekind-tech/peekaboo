import { CodeBlock } from '@/components/common/code-block';
import { codeToHtml } from 'shiki';

interface CodeProps {
  children: string;
  lang: string;
  className?: string;
}

// Colored at build time, so visitors download no script for it.
export async function Code({ children, lang, className }: CodeProps) {
  const html = await codeToHtml(children, {
    lang,
    structure: 'inline',
    themes: { light: 'github-light-default', dark: 'github-dark-default' },
    defaultColor: 'light-dark()',
  });
  return (
    <CodeBlock className={className}>
      <code dangerouslySetInnerHTML={{ __html: html }} />
    </CodeBlock>
  );
}
