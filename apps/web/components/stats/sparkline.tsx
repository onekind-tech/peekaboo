import { cn } from '@/lib/utils';

export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const max = Math.max(...values, 1.2);
  const line = values
    .map((value, i) => `${(i / (values.length - 1)) * 300} ${38 - (value / max) * 34}`)
    .join('L');
  return (
    <svg
      viewBox="0 0 300 40"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn('block w-full', className)}
    >
      <path d={`M${line}L300 40L0 40Z`} className="fill-chart-area" />
      <path
        d={`M${line}`}
        fill="none"
        strokeWidth="1.5"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className="stroke-chart-1"
      />
    </svg>
  );
}
