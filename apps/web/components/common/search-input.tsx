import { Input } from '@/components/ui/input';
import { SearchIcon } from 'lucide-react';

interface SearchInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export const SearchInput = ({ label, value, onChange }: SearchInputProps) => (
  <label className="relative flex items-center max-desk:basis-full">
    <SearchIcon className="absolute left-[11px] size-4 text-muted-foreground" aria-hidden />
    <Input
      type="search"
      aria-label={label}
      placeholder={label}
      className="pl-[34px] max-desk:text-[16px] desk:w-[260px]"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  </label>
);
