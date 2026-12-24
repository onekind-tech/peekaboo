import { cn } from '@/lib/utils';
import Link from 'next/link';

export const LogoMark = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
    <rect width="28" height="28" rx="6" fill="#ffcf33" />
    <path d="M5 28V16.5a9 9.5 0 0 1 18 0V28z" className="fill-brand-foreground" />
    <circle cx="10.2" cy="17" r="3.4" fill="#fff" />
    <circle cx="17.8" cy="17" r="3.4" fill="#fff" />
    <circle cx="9.7" cy="16.5" r="1.6" className="fill-brand-foreground" />
    <circle cx="17.3" cy="16.5" r="1.6" className="fill-brand-foreground" />
  </svg>
);

export const Logo = ({ nameClassName }: { nameClassName?: string }) => (
  <Link
    href="/sites"
    className="flex h-11 shrink-0 items-center gap-[9px] font-brand text-[19px] leading-6 font-bold tracking-[-0.02em]"
  >
    <LogoMark />
    <span className={cn(nameClassName)}>peekaboo</span>
  </Link>
);
