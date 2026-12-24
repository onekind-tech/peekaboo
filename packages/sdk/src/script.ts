import { init, track } from './index.ts';

declare global {
  interface Window {
    peekaboo?: typeof track & { q?: Array<Parameters<typeof track>> };
  }
}

// The script tag's version of the SDK, built into apps/web/public/t.js.
const { src, dataset } = document.currentScript as HTMLScriptElement;
const early = window.peekaboo?.q ?? [];
const exclude = (dataset.exclude ?? '').split(',').map((start) => start.trim());

init({ url: src, siteId: dataset.siteId, exclude: exclude.filter(Boolean) });
window.peekaboo = track;
for (const args of early) track(...args);
