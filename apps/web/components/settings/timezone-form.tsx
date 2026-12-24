import { ErrorText } from '@/components/common/error-text';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useSetTimezone } from '@onekind/peekaboo-api-client/react';
import { Format } from '@onekind/peekaboo-shared';
import { ChevronsUpDownIcon } from 'lucide-react';
import { useState } from 'react';

// The timezone is null until someone has chosen one. The browser's own is offered then.
export function TimezoneForm({ timezone }: { timezone: string | null }) {
  const setTimezone = useSetTimezone();
  const own = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [chosen, setChosen] = useState(timezone ?? own);
  const [open, setOpen] = useState(false);
  const all = Intl.supportedValuesOf('timeZone').toSorted((a, b) =>
    Format.timezone(a).localeCompare(Format.timezone(b)),
  );
  const names = [...new Set([own, 'UTC', ...all])];
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <Button variant="outline" aria-label="Timezone" className="w-65 justify-between" />
            }
          >
            <span className="truncate">{Format.timezone(chosen)}</span>
            <ChevronsUpDownIcon />
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={8} className="w-72 p-0">
            <Command>
              <CommandInput autoFocus placeholder="Find a city" aria-label="Find a city" />
              <CommandList className="pt-1">
                <CommandEmpty>No timezone matches</CommandEmpty>
                {names.map((name) => (
                  <CommandItem
                    key={name}
                    value={Format.timezone(name)}
                    keywords={[name]}
                    className="min-h-11 text-base desk:min-h-9"
                    onSelect={() => {
                      setChosen(name);
                      setOpen(false);
                    }}
                  >
                    {Format.timezone(name)}
                  </CommandItem>
                ))}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        <Button
          disabled={chosen === timezone || setTimezone.isPending}
          onClick={() => setTimezone.mutate(chosen)}
        >
          Save
        </Button>
      </div>
      <ErrorText error={setTimezone.error} />
    </>
  );
}
