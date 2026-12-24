import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

export type EyesState = 'open' | 'shut' | 'side' | 'crossed' | 'searching';

// The head takes the text colour, the eyes the second one.
const TONES = {
  page: 'text-foreground [--eye:var(--brand)] dark:text-brand dark:[--eye:var(--brand-foreground)]',
  ground: 'text-login-eyes [--eye:#fff] dark:[--eye:var(--brand-foreground)]',
  brand: 'text-brand-foreground [--eye:#fff]',
};

interface EyesProps {
  state: EyesState;
  tone?: keyof typeof TONES;
  className?: string;
}

const looking = (dx: number, dy: number, pupils = '') => (
  <g className="origin-center animate-blink [transform-box:fill-box]">
    <g className="fill-(--eye)">
      <circle cx="37.5" cy="24" r="8.5" />
      <circle cx="58.5" cy="24" r="8.5" />
    </g>
    <g fill="currentColor" className={cn('[transform-box:fill-box]', pupils)}>
      <circle cx={37.5 + dx} cy={24 + dy} r="4.2" />
      <circle cx={58.5 + dx} cy={24 + dy} r="4.2" />
    </g>
  </g>
);

const strokes = (d: string) => (
  <path d={d} fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-(--eye)" />
);

const EYES: Record<EyesState, ReactNode> = {
  open: looking(-1, -1, 'animate-glance'),
  searching: looking(-1, 0, 'animate-search'),
  side: looking(3.5, 0),
  shut: strokes('M32 25q6 5 12 0M52 25q6 5 12 0'),
  crossed: strokes('m34 21 8 8m0-8-8 8M54 21l8 8m0-8-8 8'),
};

const HEAD = 'M22 40v-9a26 25 0 0 1 52 0v9z';
const HAIR = 'M46 8q-1-7-7-7M50 8q1-6 6-8';
const FINGERS = 'M7 40v-4M12.5 40v-5M18 40v-4M78 40v-4M83.5 40v-5M89 40v-4';

// The nested svg cuts the head off at the edge it hides behind.
const Peeker = ({ state }: { state: EyesState }) => (
  <>
    <svg y="-4" width="96" height="44" viewBox="0 -4 96 44">
      <g
        className={cn(
          '[transform-box:fill-box]',
          state === 'searching' ? 'animate-peek' : 'animate-rise',
        )}
      >
        <path d={HEAD} fill="currentColor" />
        <path d={HAIR} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        {EYES[state]}
      </g>
    </svg>
    <path d={FINGERS} stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
  </>
);

export const Eyes = ({ state, tone = 'page', className }: EyesProps) => (
  <svg viewBox="0 -4 96 48" aria-hidden="true" className={cn('w-24', TONES[tone], className)}>
    <Peeker state={state} />
    <path d="M1 40h94" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

// Looks over the edge of whatever is below it.
export const PeekingEyes = ({ state }: { state: EyesState }) => (
  <svg viewBox="4 -3 88 41" aria-hidden="true" className={cn('block w-full', TONES.ground)}>
    <Peeker state={state} />
  </svg>
);

export const OnlineEyes = ({ glowing }: { glowing: boolean }) => (
  <svg
    width="18"
    height="12"
    viewBox="0 0 18 12"
    aria-hidden="true"
    className={cn(
      'text-foreground [--glow:#f0a800] dark:text-brand dark:[--glow:var(--brand)]',
      glowing && 'animate-glow',
    )}
  >
    <path d="M0 12V9a9 9 0 0 1 18 0v3z" fill="currentColor" />
    <g className="fill-brand dark:fill-brand-foreground">
      <circle cx="5.8" cy="7.5" r="2" />
      <circle cx="12.2" cy="7.5" r="2" />
    </g>
  </svg>
);
