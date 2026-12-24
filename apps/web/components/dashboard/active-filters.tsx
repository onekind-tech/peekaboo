import { Button } from '@/components/ui/button';
import type { Filters } from '@/hooks/use-stats-query';
import { DIMENSION_LABELS, valueLabel } from '@/lib/dimensions';
import { DIMENSIONS, type Dimension } from '@peekaboo/contracts';
import { X } from 'lucide-react';

export function ActiveFilters({
  filters,
  onRemove,
}: {
  filters: Filters;
  onRemove: (dimension: Dimension) => void;
}) {
  const active = DIMENSIONS.flatMap((dimension) => {
    const value = filters[dimension];
    return value === undefined ? [] : [{ dimension, value }];
  });
  if (active.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {active.map(({ dimension, value }) => (
        <Button
          key={dimension}
          variant="secondary"
          size="sm"
          aria-label={`Remove filter ${DIMENSION_LABELS[dimension].one}`}
          onClick={() => onRemove(dimension)}
        >
          <span className="text-muted-foreground">{DIMENSION_LABELS[dimension].one}</span>
          <span className="max-w-60 truncate">{valueLabel(dimension, value)}</span>
          <X />
        </Button>
      ))}
    </div>
  );
}
