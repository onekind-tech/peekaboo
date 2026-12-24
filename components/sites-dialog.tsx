import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

type Props = { sites: string[]; onAdded: (site: string) => void; onRemoved: (site: string) => void };

async function request(path: string, init: RequestInit) {
  const res = await fetch(location.origin + path, init);
  if (!res.ok) throw new Error(await res.text());
  return res;
}

export function SitesDialog({ sites, onAdded, onRemoved }: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
    setBusy(false);
  };

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const site = new FormData(event.currentTarget).get("site");
    run(async () => {
      const res = await request("/api/sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site }),
      });
      onAdded((await res.json()).site);
      setOpen(false);
    });
  };

  const remove = (site: string) =>
    run(async () => {
      await request(`/api/sites/${encodeURIComponent(site)}`, { method: "DELETE" });
      onRemoved(site);
    });

  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); setError(undefined); }}>
      <DialogTrigger render={<Button variant="outline" />}>{sites.length ? "Sites" : "Add a site"}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sites</DialogTitle>
          <DialogDescription>
            Removing a site stops tracking it. Its history is kept and returns if you add it again.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={add} className="flex gap-2">
          <Input name="site" aria-label="Domain" placeholder="example.com" required autoComplete="off" autoCapitalize="none" spellCheck={false} />
          <Button type="submit" disabled={busy}>Add site</Button>
        </form>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        <ul className="max-h-72 overflow-y-auto">
          {sites.map((site) => (
            <li key={site} className="flex items-center justify-between gap-2 py-1 text-sm">
              <span className="truncate">{site}</span>
              <Button variant="ghost" size="icon" disabled={busy} aria-label={`Remove ${site}`} onClick={() => remove(site)}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
