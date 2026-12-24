import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentPropsWithoutRef, ElementType } from 'react';
import { cn } from '@/lib/utils';

const textVariants = cva('', {
  variants: {
    variant: {
      hero: 'type-hero',
      wordmark: 'type-wordmark',
      band: 'type-band',
      title: 'type-title',
      state: 'type-state',
      heading: 'text-lg font-semibold',
      section: 'text-md font-semibold',
      lead: 'text-md',
      body: 'text-base',
      note: 'text-sm',
      caption: 'text-xs',
      metric: 'type-metric',
      display: 'type-display',
    },
    tone: {
      default: '',
      muted: 'text-muted-foreground',
      good: 'text-positive',
      bad: 'text-negative',
    },
  },
  defaultVariants: { variant: 'body', tone: 'default' },
});

type TextProps<T extends ElementType> = { as?: T } & VariantProps<typeof textVariants> &
  Omit<ComponentPropsWithoutRef<T>, 'as'>;

function Text<T extends ElementType = 'span'>({
  as,
  variant,
  tone,
  className,
  ...props
}: TextProps<T>) {
  const Tag: ElementType = as ?? 'span';
  return <Tag className={cn(textVariants({ variant, tone }), className)} {...props} />;
}

export { Text };
