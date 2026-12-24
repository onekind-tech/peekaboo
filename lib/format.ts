import type { Dimension } from "@/lib/stats";

export const TITLES: Record<Dimension, { one: string; many: string }> = {
  path: { one: "Page", many: "Pages" },
  source: { one: "Source", many: "Sources" },
  country: { one: "Country", many: "Countries" },
  browser: { one: "Browser", many: "Browsers" },
  device: { one: "Device", many: "Devices" },
};

const number = new Intl.NumberFormat("en");
const compact = new Intl.NumberFormat("en", { notation: "compact" });
const percent = new Intl.NumberFormat("en", { style: "percent" });
const regions = new Intl.DisplayNames("en", { type: "region" });

export const formatNumber = (n: number) => number.format(n);
export const formatCompact = (n: number) => (n < 10000 ? number : compact).format(n);
export const formatPercent = (n: number) => percent.format(n);

export function formatDuration(ms: number) {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

export const formatTime = (ts: number, hourly: boolean) =>
  new Date(ts).toLocaleString("en", {
    timeZone: "UTC",
    ...(hourly ? { hour: "numeric" } : { month: "short", day: "numeric" }),
  });

export function displayName(dimension: Dimension, name: string) {
  if (dimension === "source") return name || "Direct / none";
  if (dimension !== "country") return name;
  // Cloudflare also sends XX (unknown) and T1 (Tor), which are not regions.
  if (!/^[A-Z]{2}$/.test(name) || name === "XX") return name === "T1" ? "Tor" : "Unknown";
  const flag = String.fromCodePoint(...[...name].map((c) => 0x1f1a5 + c.charCodeAt(0)));
  return `${flag} ${regions.of(name)}`;
}
