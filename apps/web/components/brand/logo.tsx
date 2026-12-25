'use client';

import { cn } from '@/lib/utils';
import { useIsFetching } from '@tanstack/react-query';
import Link from 'next/link';

export const LogoMark = ({ size = 28, busy = false }: { size?: number; busy?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
    <rect width="28" height="28" rx="6" className="fill-brand" />
    <g
      transform="rotate(-7 14 28)"
      className="fill-brand-foreground stroke-brand-foreground"
      strokeWidth="0"
    >
      <path d="M5.5 30V17.5a8.5 9 0 0 1 17 0V30z" />
      <path
        d="M13.4 9q-.4-3.4-3.6-3.6M15 9q.4-2.8 3-3.8"
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <g className="fill-white">
        <circle cx="10.3" cy="17" r="3.6" />
        <circle cx="17.7" cy="17" r="3.6" />
      </g>
      <g className={cn('[transform-box:fill-box]', busy && 'animate-search')}>
        <circle cx="11.3" cy="16.4" r="1.8" />
        <circle cx="18.7" cy="16.4" r="1.8" />
      </g>
    </g>
  </svg>
);

export const Logo = ({ nameClassName }: { nameClassName?: string }) => (
  <Link
    href="/sites"
    className="flex h-11 shrink-0 items-center gap-[9px] font-brand text-[19px] leading-6 font-medium tracking-[-0.03em]"
  >
    <LogoMark busy={useIsFetching() > 0} />
    <span className={nameClassName}>peekaboo</span>
  </Link>
);
