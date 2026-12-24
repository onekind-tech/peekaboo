"use client";

import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Breakdown } from "@/components/breakdown";
import { SitesDialog } from "@/components/sites-dialog";
import { TrafficChart } from "@/components/traffic-chart";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { displayName, formatDuration, formatNumber, formatPercent, TITLES } from "@/lib/format";
import { DIMENSIONS, type Dimension, type Stats, type Totals } from "@/lib/stats";

const RANGES = { "1": "Last 24 hours", "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days" };

const METRICS: { key: keyof Totals; label: string; format: (n: number) => string; color?: string; lowerIsBetter?: boolean }[] = [
  { key: "visitors", label: "Unique visitors", format: formatNumber, color: "var(--chart-1)" },
  { key: "views", label: "Pageviews", format: formatNumber, color: "var(--chart-2)" },
  { key: "visits", label: "Visits", format: formatNumber },
  { key: "bounceRate", label: "Bounce rate", format: formatPercent, lowerIsBetter: true },
  { key: "duration", label: "Visit duration", format: formatDuration },
];

/** Loads stats for a query string; keeps the previous result on screen meanwhile. */
function useStats(query: string) {
  const [stats, setStats] = useState<Stats>();
  const [error, setError] = useState<string>();
  const [loaded, setLoaded] = useState<string>();
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        // Absolute URL: fetch rejects relative ones if the page was opened as user:pass@host.
        const res = await fetch(`${location.origin}/api/stats?${query}`, { signal: controller.signal });
        if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
        setStats(await res.json());
        setError(undefined);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : String(err));
      }
      setLoaded(query);
    };
    load();
    window.addEventListener("focus", load);
    return () => {
      controller.abort();
      window.removeEventListener("focus", load);
    };
  }, [query, version]);

  return { stats, error, loading: loaded !== query, reload: () => setVersion((v) => v + 1) };
}

function Delta({ now, before, lowerIsBetter }: { now: number; before: number; lowerIsBetter?: boolean }) {
  if (!before) return <span className="text-xs text-muted-foreground">No earlier data</span>;
  const change = (now - before) / before;
  const Arrow = change < 0 ? ArrowDown : ArrowUp;
  const flat = Math.abs(change) < 0.005;
  const good = change > 0 !== !!lowerIsBetter;
  return (
    <span
      title="Compared with the previous period"
      className={`flex items-center gap-0.5 text-xs ${flat ? "text-muted-foreground" : good ? "text-good" : "text-bad"}`}
    >
      {!flat && <Arrow className="size-3" aria-label={change < 0 ? "Down" : "Up"} />}
      {formatPercent(Math.abs(change))}
    </span>
  );
}

export function Dashboard() {
  // The URL holds site, range and filters, so views can be bookmarked and Back works.
  const params = useSearchParams();
  const { stats, error, loading, reload } = useStats(params.toString());
  const days = params.get("days") ?? "7";
  const filters = DIMENSIONS.filter((d) => params.has(d));

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null) next.delete(key);
    else next.set(key, value);
    window.history.pushState(null, "", `?${next}`);
  };
  const toggleFilter = (dimension: Dimension, name: string) =>
    setParam(dimension, params.get(dimension) === name ? null : name);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-lg font-semibold">Peekaboo</h1>
        {stats && stats.sites.length > 0 && (
          <Select value={stats.site} onValueChange={(v) => setParam("site", v)}>
            <SelectTrigger aria-label="Site" className="font-semibold"><SelectValue /></SelectTrigger>
            <SelectContent>
              {stats.sites.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        <Select items={RANGES} value={days} onValueChange={(v) => setParam("days", v)}>
          <SelectTrigger aria-label="Date range"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(RANGES).map(([v, label]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
        {stats && (
          <SitesDialog
            sites={stats.sites}
            onAdded={(site) => { setParam("site", site); reload(); }}
            onRemoved={(site) => { if (params.get("site") === site) setParam("site", null); reload(); }}
          />
        )}
        {stats && (
          <span className="flex items-center gap-2 text-sm text-muted-foreground" title="Visitors in the last 5 minutes">
            <span className={`size-2 rounded-full ${stats.live ? "bg-good" : "bg-muted-foreground/40"}`} />
            {formatNumber(stats.live)} online now
          </span>
        )}
      </header>

      {filters.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.map((d) => (
            <Button key={d} variant="secondary" size="sm" onClick={() => setParam(d, null)} aria-label={`Remove filter ${TITLES[d].one}`}>
              <span className="text-muted-foreground">{TITLES[d].one}</span>
              <span className="max-w-60 truncate">{displayName(d, params.get(d)!)}</span>
              <X />
            </Button>
          ))}
        </div>
      )}

      {error && <p role="alert" className="text-sm text-bad">Could not load stats: {error}</p>}
      {!stats && !error && <Skeleton className="h-96" />}

      {stats && (
        <main aria-busy={loading} className="flex flex-col gap-4 transition-opacity aria-busy:opacity-50">
          <Card>
            <CardContent className="flex flex-col gap-6">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
                {METRICS.map((m) => (
                  <div key={m.key} className="flex flex-col gap-1">
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                      {m.color && <span className="h-0.5 w-3" style={{ background: m.color }} />}
                      {m.label}
                    </dt>
                    <dd className="text-2xl font-semibold">{m.format(stats.current[m.key])}</dd>
                    <dd><Delta now={stats.current[m.key]} before={stats.previous[m.key]} lowerIsBetter={m.lowerIsBetter} /></dd>
                  </div>
                ))}
              </dl>
              {stats.current.views > 0 || filters.length > 0
                ? <TrafficChart series={stats.series} hourly={stats.series.length === 24} />
                : <Install site={stats.site} />}
            </CardContent>
          </Card>
          <div className="grid gap-4 md:grid-cols-6">
            {DIMENSIONS.map((d, i) => (
              <Breakdown
                key={d}
                dimension={d}
                rows={stats.top[d]}
                active={params.get(d)}
                onSelect={(name) => toggleFilter(d, name)}
                className={i < 2 ? "md:col-span-3" : "md:col-span-2"}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Times are in UTC. No cookies are used, so someone who returns on another day counts as a new visitor.
          </p>
        </main>
      )}
    </div>
  );
}

function Install({ site }: { site: string }) {
  if (!site) return <p className="text-sm">Add your first site to start tracking.</p>;
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p>No pageviews in this period. To track {site}, add this to its pages:</p>
      <pre className="overflow-x-auto rounded-lg bg-muted p-3 font-mono text-xs">
        {`<script defer src="${location.origin}/t.js"></script>`}
      </pre>
    </div>
  );
}
