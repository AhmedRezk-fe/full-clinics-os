// Hand-rolled stroke SVG icon set — R1 redesign.
// No icon library is added (sandbox npm is flaky; CSS/SVG only, same rule
// as the hand-rolled chart bars). 24×24, stroke=currentColor, 1.8 width.
// Every icon is a named export path set; `Icon` renders by name.
import type { ReactNode } from 'react';

export type IconName =
  | 'home' | 'inbox' | 'calendar' | 'users' | 'user' | 'stethoscope'
  | 'settings' | 'search' | 'bell' | 'sun' | 'moon' | 'globe'
  | 'check' | 'x' | 'chevron-down' | 'chevron-left' | 'phone' | 'message'
  | 'star' | 'map-pin' | 'clock' | 'sparkles' | 'plus' | 'arrow'
  | 'wallet' | 'megaphone' | 'shield' | 'file-text' | 'logout' | 'menu'
  | 'paperclip' | 'mic' | 'send' | 'building' | 'activity';

const PATHS: Record<IconName, ReactNode> = {
  home: (<><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M9.5 21v-6h5v6" /></>),
  inbox: (<><path d="M3 13h5l2 3h4l2-3h5" /><path d="M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" /></>),
  calendar: (<><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></>),
  users: (<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M17.5 15.5c2 .6 3.5 2.2 4 4.5" /></>),
  user: (<><circle cx="12" cy="8" r="4" /><path d="M4.5 21c1-4 4-6 7.5-6s6.5 2 7.5 6" /></>),
  stethoscope: (<><path d="M6 3v5a4 4 0 0 0 8 0V3" /><path d="M10 16a5 5 0 0 0 10 0v-2" /><path d="M18 9h3a2 2 0 0 1 2 2v1" /><circle cx="6" cy="3" r="1" /><circle cx="14" cy="3" r="1" /></>),
  settings: (<><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" /></>),
  search: (<><circle cx="11" cy="11" r="7" /><path d="m20.5 20.5-4.6-4.6" /></>),
  bell: (<><path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9" /><path d="M10 20a2.2 2.2 0 0 0 4 0" /></>),
  sun: (<><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19" /></>),
  moon: (<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />),
  globe: (<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z" /></>),
  check: (<path d="m4.5 12.5 5 5 10-11" />),
  x: (<path d="M6 6l12 12M18 6 6 18" />),
  'chevron-down': (<path d="m6 9.5 6 6 6-6" />),
  'chevron-left': (<path d="M14.5 6 8.5 12l6 6" />),
  phone: (<path d="M5 3.5h4l1.5 4.5L8 10.5a12 12 0 0 0 5.5 5.5l2.5-2.5 4.5 1.5v4a2 2 0 0 1-2 2A16.5 16.5 0 0 1 3 5.5a2 2 0 0 1 2-2Z" />),
  message: (<><path d="M21 12a8 8 0 0 1-8 8H4l2.3-2.9A8 8 0 1 1 21 12Z" /><path d="M8.5 11h.01M12 11h.01M15.5 11h.01" /></>),
  star: (<path d="m12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2-5.6-3.2L6.4 20l1.3-6.2L3 9.5l6.3-.7L12 3Z" />),
  'map-pin': (<><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11Z" /><circle cx="12" cy="10" r="2.6" /></>),
  clock: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>),
  sparkles: (<><path d="m12 3 1.9 4.8L18.5 9.5l-4.6 1.7L12 16l-1.9-4.8L5.5 9.5l4.6-1.7L12 3Z" /><path d="m19 15 .9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z" /></>),
  plus: (<path d="M12 5v14M5 12h14" />),
  arrow: (<path d="M4 12h15M13 6l6 6-6 6" />),
  wallet: (<><rect x="3" y="6" width="18" height="14" rx="3" /><path d="M3 10h18M16 15h.01" /></>),
  megaphone: (<><path d="m3 11 14-5v12L3 13v-2Z" /><path d="M7 13.5V17a2 2 0 0 0 4 0v-2.5" /><path d="M17 8.5a4 4 0 0 1 0 7" /></>),
  shield: (<><path d="M12 3 5 6v5c0 5 3.2 8.4 7 10 3.8-1.6 7-5 7-10V6l-7-3Z" /><path d="m9 11.5 2.2 2.2L15.5 9" /></>),
  'file-text': (<><path d="M6 2.5h8L19 8v13.5H6V2.5Z" /><path d="M13.5 2.5V8H19" /><path d="M9 12.5h6M9 16h6" /></>),
  logout: (<><path d="M14 4h-8v16h8" /><path d="m10 12 7-7M17 5h4v14" /></>),
  menu: (<path d="M4 7h16M4 12h16M4 17h16" />),
  paperclip: (<path d="m20 11-8.5 8.5a5 5 0 0 1-7-7L13 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 6" />),
  mic: (<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>),
  send: (<><path d="M21 3 10.5 13.5" /><path d="M21 3 14 21l-3.5-7.5L3 10l18-7Z" /></>),
  building: (<><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3" /></>),
  activity: (<><path d="M3 12h4l2.5-6 4 12L16 12h5" /></>),
};

export const ICON_NAMES = Object.keys(PATHS) as IconName[];

// Icon size scale (§4, Spotify): thin-line icons, 16–24px for controls,
// 48px for feature icons and the circular action button. Default 20px
// (StatCard uses 22px, Topbar controls 20px — all inside 16–24px).
export const ICON_SIZES = { controlSm: 16, control: 20, controlLg: 24, feature: 48 } as const;

export function Icon({ name, size = ICON_SIZES.control, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
