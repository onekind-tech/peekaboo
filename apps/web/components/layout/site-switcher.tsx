import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Text } from '@/components/ui/text';
import { useView } from '@/hooks/use-view';
import { useSiteStats } from '@onekind/peekaboo-api-client/react';
import { Format } from '@onekind/peekaboo-shared';
import { ChevronsUpDownIcon } from 'lucide-react';
import { useState } from 'react';

export function SiteSwitcher() {
  const { site } = useView();
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className="min-w-0 border-0 bg-transparent px-1 font-semibold desk:border desk:px-3"
          />
        }
      >
        <span className="truncate max-desk:text-[16px]">{site}</span>
        <ChevronsUpDownIcon />
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={8} className="w-72 p-0">
        <SiteOptions onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

// Mounted while the menu is open, so the visitor counts load only then.
function SiteOptions({ onDone }: { onDone: () => void }) {
  const { site, set } = useView();
  const sites = useSiteStats();
  return (
    <Command>
      <CommandInput placeholder="Find a site" aria-label="Find a site" />
      <CommandList className="pt-1">
        <CommandEmpty>{sites.isPending ? 'Loading' : 'No site matches'}</CommandEmpty>
        {sites.data?.map(({ host, visitors }) => (
          <CommandItem
            key={host}
            value={host}
            className="min-h-11 text-base desk:min-h-9"
            onSelect={() => {
              set({ site: host });
              onDone();
            }}
          >
            <Text className={host === site ? 'truncate font-semibold' : 'truncate'}>{host}</Text>
            <CommandShortcut className="text-sm tracking-normal">
              {Format.count(visitors)}
            </CommandShortcut>
          </CommandItem>
        ))}
      </CommandList>
    </Command>
  );
}
