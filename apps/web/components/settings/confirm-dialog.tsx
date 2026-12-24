import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useState, type ReactNode } from 'react';

interface ConfirmDialogProps {
  host: string;
  action: string;
  title: string;
  children: ReactNode;
  run: () => Promise<void>;
}

// The domain has to be typed, so nothing is deleted by a stray click.
export function ConfirmDialog({ host, action, title, children, run }: ConfirmDialogProps) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');

  const toggle = (next: boolean) => {
    setOpen(next);
    setTyped('');
    setState('idle');
  };
  const confirm = async () => {
    setState('busy');
    try {
      await run();
      toggle(false);
    } catch {
      setState('failed');
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={toggle}>
      <AlertDialogTrigger
        render={<Button variant="outline" className="border-negative text-negative" />}
      >
        {action}
      </AlertDialogTrigger>
      <AlertDialogContent className="w-[calc(100vw-2rem)] rounded-lg p-6 shadow-pop data-[size=default]:max-w-[460px] data-[size=default]:sm:max-w-[460px]">
        <form
          className="flex flex-col gap-3.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (typed === host) void confirm();
          }}
        >
          <AlertDialogTitle className="text-lg font-semibold">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-base">{children}</AlertDialogDescription>
          <label className="flex flex-col gap-1.5 font-medium">
            Type {host} to confirm
            <Input
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="max-desk:text-[16px]"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
          </label>
          {state === 'failed' && (
            <Text as="p" tone="bad" role="alert">
              That did not work. Nothing may have been deleted. Try again.
            </Text>
          )}
          <div className="flex justify-end gap-2">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              type="submit"
              className="bg-negative text-background hover:bg-negative/85"
              disabled={typed !== host || state === 'busy'}
            >
              {action}
            </Button>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
