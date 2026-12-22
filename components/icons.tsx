import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;

const base = (props: P) => ({
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...props,
});

export function LogoMark(props: P) {
  return (
    <svg width={26} height={26} viewBox="0 0 28 28" fill="none" aria-hidden {...props}>
      <rect x="1" y="1" width="26" height="26" rx="2.5" fill="#12161D" />
      <path d="M9 7.2 6.6 12.4M14 7.2l-2.4 5.2M19 7.2l-2.4 5.2M9 14.6l-2.4 5.2M14 14.6l-2.4 5.2M19 14.6l-2.4 5.2" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M22.4 8.2v9.4" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function ArrowRight(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}

export function ArrowUpRight(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M7 17 17 7M8.5 7H17v8.5" />
    </svg>
  );
}

export function ArrowDown(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M12 4v15M6 13l6 6 6-6" />
    </svg>
  );
}

export function ChevronDown(props: P) {
  return (
    <svg {...base(props)}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function MapPin(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.4" />
    </svg>
  );
}

export function Refresh(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4" />
    </svg>
  );
}

export function Shuffle(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M16 4h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
    </svg>
  );
}

export function Copy(props: P) {
  return (
    <svg {...base(props)}>
      <rect x="9" y="9" width="11" height="11" rx="1.5" />
      <path d="M5 15V5.5A1.5 1.5 0 0 1 6.5 4H15" />
    </svg>
  );
}

export function TextLines(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h16M4 12h16M4 18h10" />
    </svg>
  );
}

export function Bookmark({ filled = false, ...props }: P & { filled?: boolean }) {
  return (
    <svg {...base(props)} fill={filled ? 'currentColor' : 'none'}>
      <path d="M6.5 4h11v16l-5.5-3.6L6.5 20V4Z" />
    </svg>
  );
}

export function Check(props: P) {
  return (
    <svg {...base(props)}>
      <path d="m5 12.5 4.5 4.5L19.5 6.5" />
    </svg>
  );
}

export function CloudRain(props: P) {
  return (
    <svg {...base(props)}>
      <path d="M7 15.5a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 17.3 9a3.3 3.3 0 0 1-.8 6.5H7Z" />
      <path d="M8.5 18.5 8 20M12.5 18.5l-.5 1.5M16.5 18.5l-.5 1.5" />
    </svg>
  );
}

export function Close(props: P) {
  return (
    <svg {...base(props)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function Info(props: P) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.6v.4" />
    </svg>
  );
}
