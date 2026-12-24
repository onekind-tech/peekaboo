import { Text } from '@/components/ui/text';

export function InstallSnippet({ site }: { site: string }) {
  return (
    <div className="flex flex-col gap-2">
      <Text as="p">No pageviews in this period. To track {site}, add this to its pages:</Text>
      <pre className="overflow-x-auto rounded-lg bg-muted p-3 font-mono text-xs">
        {`<script defer src="${window.location.origin}/t.js"></script>`}
      </pre>
    </div>
  );
}
