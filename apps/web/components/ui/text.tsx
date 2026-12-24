import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentPropsWithoutRef, ElementType } from 'react';
import { cn } from '@/lib/utils';

const textVariants = cva('', {
  variants: {
    variant: {
      heading: 'text-lg font-semibold',
      body: 'text-sm',
      caption: 'text-xs',
      metric: 'text-2xl font-semibold',
    },
    tone: { default: '', muted: 'text-muted-foreground', good: 'text-good', bad: 'text-bad' },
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
