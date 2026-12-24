import {
  ChartLineIcon,
  ExternalLinkIcon,
  FileIcon,
  MousePointerClickIcon,
  type LucideIcon,
} from 'lucide-react';

export interface Section {
  slug: string;
  label: string;
  // Sections with an icon are in the bottom bar on phones; the rest are under More.
  icon?: LucideIcon;
}

export const SECTIONS: Section[] = [
  { slug: 'overview', label: 'Overview', icon: ChartLineIcon },
  { slug: 'pages', label: 'Pages', icon: FileIcon },
  { slug: 'sources', label: 'Sources', icon: ExternalLinkIcon },
  { slug: 'locations', label: 'Locations' },
  { slug: 'devices', label: 'Devices' },
  { slug: 'events', label: 'Events', icon: MousePointerClickIcon },
  { slug: 'settings', label: 'Settings' },
];
