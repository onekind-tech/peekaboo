import type { FilterKind } from '@/lib/dimensions';
import { GlobeIcon, MonitorIcon, SmartphoneIcon, TabletIcon } from 'lucide-react';
import type { ComponentType } from 'react';
import {
  FaAndroid,
  FaApple,
  FaChrome,
  FaEdge,
  FaFirefoxBrowser,
  FaLinux,
  FaOpera,
  FaSafari,
  FaWindows,
} from 'react-icons/fa6';

type Icons = Partial<Record<string, ComponentType<{ className?: string }>>>;

// The names come from the API's user-agent.ts.
const ICONS: Partial<Record<FilterKind, Icons>> = {
  browser: {
    Chrome: FaChrome,
    Safari: FaSafari,
    Firefox: FaFirefoxBrowser,
    Edge: FaEdge,
    Opera: FaOpera,
  },
  os: {
    iOS: FaApple,
    macOS: FaApple,
    Android: FaAndroid,
    Windows: FaWindows,
    ChromeOS: FaChrome,
    Linux: FaLinux,
  },
  device: { Desktop: MonitorIcon, Mobile: SmartphoneIcon, Tablet: TabletIcon },
};

const LETTER_TO_FLAG = 0x1f1e6 - 'A'.charCodeAt(0);

// Known limit: Windows has no flag emoji and shows the two letters. Ship SVG flags if that matters.
function flagOf(country: string): string {
  // Cloudflare sends XX for an unknown country and T1 for Tor.
  if (!/^[A-Z]{2}$/.test(country) || country === 'XX') return '';
  return String.fromCodePoint(...[...country].map((c) => c.charCodeAt(0) + LETTER_TO_FLAG));
}

interface ValueIconProps {
  kind: FilterKind;
  value: string;
  country?: string;
}

export function ValueIcon({ kind, value, country = '' }: ValueIconProps) {
  const icons = ICONS[kind];
  if (icons) {
    const Icon = icons[value] ?? GlobeIcon;
    return (
      <span aria-hidden="true" className="mr-2 inline-block align-[-3px] text-muted-foreground">
        <Icon className="size-4" />
      </span>
    );
  }
  const flag = flagOf(kind === 'country' ? value : country);
  return (
    flag && (
      <span aria-hidden="true" className="mr-2">
        {flag}
      </span>
    )
  );
}
