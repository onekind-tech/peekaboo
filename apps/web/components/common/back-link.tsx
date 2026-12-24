import { ChevronLeftIcon } from 'lucide-react';
import Link from 'next/link';

export const BackLink = ({ href, children }: { href: string; children: string }) => (
  <Link
    href={href}
    className="inline-flex min-h-11 items-center gap-1 self-start font-medium text-link hover:underline desk:min-h-0"
  >
    <ChevronLeftIcon className="size-4" aria-hidden />
    {children}
  </Link>
);
