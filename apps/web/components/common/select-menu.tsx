import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface SelectMenuProps<T extends string> {
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}

export const SelectMenu = <T extends string>(props: SelectMenuProps<T>) => (
  <Select
    items={props.options}
    value={props.value}
    onValueChange={(next) => next && props.onChange(next)}
  >
    <SelectTrigger
      aria-label={props.label}
      className="w-40 rounded-md bg-background text-base focus-visible:ring-0 dark:bg-background data-[size=default]:h-11 desk:data-[size=default]:h-9"
    >
      <SelectValue />
    </SelectTrigger>
    <SelectContent alignItemWithTrigger={false}>
      {props.options.map(({ value, label }) => (
        <SelectItem key={value} value={value} className="min-h-11 text-base desk:min-h-9">
          {label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);
