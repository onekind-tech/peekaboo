import { ErrorText } from '@/components/common/error-text';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useAddSite, useRemoveSite } from '@peekaboo/api-client/react';
import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';

export function SitesDialog({
  sites,
  onAdded,
}: {
  sites: string[];
  onAdded: (host: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [host, setHost] = useState('');
  const add = useAddSite();
  const remove = useRemoveSite();
  const pending = add.isPending || remove.isPending;

  const toggle = (next: boolean) => {
    setOpen(next);
    setHost('');
    add.reset();
    remove.reset();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    add.mutate(host, {
      onSuccess: (site) => {
        toggle(false);
        onAdded(site.host);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={toggle}>
      <DialogTrigger render={<Button variant="outline" />}>
        {sites.length > 0 ? 'Sites' : 'Add a site'}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sites</DialogTitle>
          <DialogDescription>
            Removing a site stops tracking it. Its history is kept and returns if you add it again.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex gap-2">
          <Input
            name="site"
            aria-label="Domain"
            placeholder="example.com"
            required
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={host}
            onChange={(event) => setHost(event.target.value)}
          />
          <Button type="submit" disabled={pending}>
            Add site
          </Button>
        </form>
        <ErrorText error={add.error ?? remove.error} />
        <ul className="max-h-72 overflow-y-auto">
          {sites.map((site) => (
            <li key={site} className="flex items-center justify-between gap-2 py-1">
              <Text className="truncate">{site}</Text>
              <Button
                variant="ghost"
                size="icon"
                disabled={pending}
                aria-label={`Remove ${site}`}
                onClick={() => remove.mutate(site)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
