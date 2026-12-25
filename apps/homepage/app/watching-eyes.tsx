'use client';

import { PeekingEyes } from '@/components/brand/eyes';
import { cn } from '@/lib/utils';
import { useEffect, useRef } from 'react';

const REACH = 3.4;

// The pupils follow the mouse. Without one they glance around by themselves.
export function WatchingEyes({ className }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const look = ({ clientX, clientY, pointerType }: PointerEvent) => {
      if (!box.current || pointerType !== 'mouse') return;
      const { left, top, width, height } = box.current.getBoundingClientRect();
      const [x, y] = [clientX - (left + width / 2), clientY - (top + height * 0.65)];
      const reach = REACH / Math.max(Math.hypot(x, y), 1);
      box.current.dataset.watching = '';
      box.current.style.setProperty('--look', `${x * reach + 1}px ${y * reach + 1}px`);
    };
    window.addEventListener('pointermove', look, { passive: true });
    return () => window.removeEventListener('pointermove', look);
  }, []);
  return (
    <div
      ref={box}
      className={cn(
        'data-watching:[&_.animate-glance]:animate-none data-watching:[&_.animate-glance]:[translate:var(--look)]',
        className,
      )}
    >
      <PeekingEyes state="open" />
    </div>
  );
}
