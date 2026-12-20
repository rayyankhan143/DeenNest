// Simple line icons (inline SVG, no icon library needed).
const base = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

export const HomeIcon = (p) => (
  <svg {...base} {...p}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20h5v-6h4v6h5V9.5" /></svg>
);
export const QuranIcon = (p) => (
  <svg {...base} {...p}><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z" /><path d="M12 6.5v13" /></svg>
);
export const HadithIcon = (p) => (
  <svg {...base} {...p}><path d="M7 3h8l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M15 3v4h4" /><path d="M9 12h6M9 16h6" /></svg>
);
export const DuasIcon = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="5" r="1.6" /><circle cx="17.5" cy="8" r="1.6" /><circle cx="18.5" cy="14" r="1.6" /><circle cx="6.5" cy="8" r="1.6" /><circle cx="5.5" cy="14" r="1.6" /><path d="M8 17.5c1 1.6 2.4 2.5 4 2.5s3-.9 4-2.5" /><path d="M12 20v2" /></svg>
);
export const SunnahIcon = (p) => (
  <svg {...base} {...p}><path d="M12 21c-4-2.5-7-6-7-10a7 7 0 0 1 14 0c0 4-3 7.5-7 10Z" /><path d="m9 11 2 2 4-4" /></svg>
);
export const BuddyIcon = (p) => (
  <svg {...base} {...p}><path d="M4 5h16v11H9l-5 4V5Z" /><path d="M9 10.5h.01M12 10.5h.01M15 10.5h.01" strokeWidth="2.6" /></svg>
);
export const SunIcon = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
);
export const MoonIcon = (p) => (
  <svg {...base} {...p}><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" /></svg>
);
export const UserIcon = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
);
export const CheckIcon = (p) => (
  <svg {...base} {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);
export const ShieldIcon = (p) => (
  <svg {...base} {...p}><path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6L12 3Z" /><path d="m9 12 2 2 4-4" /></svg>
);
export const TrophyIcon = (p) => (
  <svg {...base} {...p}><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M16 5h3v1.5A3.5 3.5 0 0 1 15.6 10M8 5H5v1.5A3.5 3.5 0 0 0 8.4 10" /><path d="M12 13v4M8.5 20h7M10 17h4" /></svg>
);
export const CertIcon = (p) => (
  <svg {...base} {...p}><rect x="3.5" y="4" width="17" height="12" rx="2" /><circle cx="12" cy="15" r="3" /><path d="M10.5 17.6 10 21l2-1 2 1-.5-3.4M7.5 8h9M9 11h6" /></svg>
);
export const HeartIcon = (p) => (
  <svg {...base} {...p}><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" /></svg>
);
export const CapIcon = (p) => (
  <svg {...base} {...p}><path d="m2.5 9 9.5-4.5L21.5 9 12 13.5 2.5 9Z" /><path d="M6.5 11v4.5c1.5 1.6 3.4 2.4 5.5 2.4s4-.8 5.5-2.4V11M21.5 9v5" /></svg>
);
export const GridIcon = (p) => (
  <svg {...base} {...p}><rect x="4" y="4" width="6.5" height="6.5" rx="2" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="2" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="2" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" /></svg>
);
export const PeopleIcon = (p) => (
  <svg {...base} {...p}><circle cx="9" cy="8" r="3.2" /><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5" /><circle cx="17" cy="9" r="2.4" /><path d="M16 14.6c2.6.1 4.4 1.6 5 4.4" /></svg>
);
export const CalendarIcon = (p) => (
  <svg {...base} {...p}><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /><path d="M15.5 13.2a2.6 2.6 0 1 0 1.3 4.6 2 2 0 1 1-1.3-4.6Z" /></svg>
);
export const CompassIcon = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></svg>
);
export const MosqueIcon = (p) => (
  <svg {...base} {...p}><path d="M12 3.5c-1 1.6-4.5 3.6-4.5 7V12h9v-1.5c0-3.4-3.5-5.4-4.5-7Z" /><path d="M5 20.5V12h14v8.5M3 20.5h18M10 20.5v-3a2 2 0 0 1 4 0v3M3.5 20.5V9M3.5 9l.9-2 .9 2M20.5 20.5V9M20.5 9l-.9-2-.9 2" /></svg>
);
export const BellIcon = (p) => (
  <svg {...base} {...p}><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></svg>
);
export const CrescentIcon = (p) => (
  <svg {...base} {...p}><path d="M16.5 4.2A8.5 8.5 0 1 0 19.8 16 7 7 0 0 1 16.5 4.2Z" /><path d="m18 7 .6 1.4L20 9l-1.4.6L18 11l-.6-1.4L16 9l1.4-.6L18 7Z" /></svg>
);
export const KhatmIcon = (p) => (
  <svg {...base} {...p}><path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5Z" /><path d="M12 6.5v13" /><path d="m14.5 12 1.5 1.5 3-3" /></svg>
);
export const CoinIcon = (p) => (
  <svg {...base} {...p}><ellipse cx="12" cy="7" rx="7" ry="3" /><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" /></svg>
);
export const StarIcon = (p) => (
  <svg {...base} {...p}><path d="m12 3 2.1 3.2 3.7-1-.9 3.7L20 11l-3.1 2.1 1 3.7-3.8-.9L12 19l-2.1-3.1-3.7.9 1-3.7L4 11l3.2-2.1-1-3.7 3.7 1L12 3Z" /></svg>
);
export const LanternIcon = (p) => (
  <svg {...base} {...p}><path d="M12 2.5v2M9 4.5h6M8.5 7.5h7l1.5 3v7l-1.5 3h-7l-1.5-3v-7l1.5-3Z" /><path d="M12 11c1.3 1.3 1.6 2.7.9 3.8a1.2 1.2 0 0 1-1.8 0c-.7-1.1-.4-2.5.9-3.8Z" /></svg>
);
export const PrayerMatIcon = (p) => (
  <svg {...base} {...p}><rect x="6" y="3" width="12" height="18" rx="1.5" /><path d="M9 7.5c0-1.7 1.3-3 3-3s3 1.3 3 3V10H9Z" /><path d="M9 14h6M9 17h6" /></svg>
);
export const PlateIcon = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="7.5" /><circle cx="12" cy="12" r="4" /><path d="M2.5 4v5a2 2 0 0 0 2 2M4.5 4v16M21.5 4c-1.5 1-2 3-2 5s1 2 2 2v9" /></svg>
);
export const LeafCheckIcon = (p) => (
  <svg {...base} {...p}><path d="M4 20c0-9 6-15 16-16-1 10-7 16-16 16Z" /><path d="m8.5 12.5 2.5 2.5 4.5-5" /></svg>
);
export const CashIcon = (p) => (
  <svg {...base} {...p}><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /><path d="M6 9.5v5M18 9.5v5" /></svg>
);
export const BarsIcon = (p) => (
  <svg {...base} {...p}><path d="M4 19h7l-1.2-4.5H5.2L4 19ZM13 19h7l-1.2-4.5h-4.6L13 19ZM8.5 13.5h7l-1.2-4.5H9.7L8.5 13.5Z" /><path d="M18 4.5v2M17 5.5h2" /></svg>
);
export const ChartIcon = (p) => (
  <svg {...base} {...p}><path d="M3.5 20.5h17" /><path d="m4.5 16 5-5 3.5 3.5 6.5-7" /><path d="M15 7.5h4.5V12" /></svg>
);
export const BoxIcon = (p) => (
  <svg {...base} {...p}><path d="m12 3 8 4v10l-8 4-8-4V7l8-4Z" /><path d="m4 7 8 4 8-4M12 11v10" /></svg>
);
export const HandshakeIcon = (p) => (
  <svg {...base} {...p}><path d="m2.5 11 3.5-4 4 1.5 2-1 5.5 6.5a1.5 1.5 0 0 1-2.2 2L13 13.5" /><path d="m21.5 11-3.5-4-3 .8" /><path d="M5 13.5 9.5 18a1.5 1.5 0 0 0 2.1 0l.4-.4M7.5 11.5l3 3" /><path d="m12 7.5-2.5 2.5a1.5 1.5 0 0 0 2.1 2.1L14 10" /></svg>
);
export const ReceiptIcon = (p) => (
  <svg {...base} {...p}><path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21V3Z" /><path d="M9 8h6M9 12h6M9 16h3" /></svg>
);
export const SparkleIcon = (p) => (
  <svg {...base} {...p}><path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z" /><path d="M19 16.5c.2 1.3.9 2 2.2 2.2-1.3.2-2 .9-2.2 2.2-.2-1.3-.9-2-2.2-2.2 1.3-.2 2-.9 2.2-2.2Z" /></svg>
);
export const SunriseIcon = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></svg>
);
export const LifeIcon = (p) => (
  <svg {...base} {...p}><path d="M3 21h18" /><path d="M5 21v-7l5-4 5 4v7" /><path d="M9 21v-4h2v4" /><path d="M18 21V10" /><path d="M18 10c-1.5-2-4-2.5-5-2 1.5.2 3 1 5 2Zm0 0c1.2-2.2 3.4-3 4.4-2.6-1.4.4-2.8 1.3-4.4 2.6Zm0 0c-.4-2.4.6-4.6 1.8-5.2-.6 1.4-1 3.2-1.8 5.2Z" /></svg>
);
