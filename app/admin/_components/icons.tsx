// Icone lineari minime per la nav admin (no librerie esterne).
import type { SVGProps } from 'react';

const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export function IconDashboard(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} className="ad-nav-ico" {...p}>
      <rect x="3" y="3" width="7" height="9" />
      <rect x="14" y="3" width="7" height="5" />
      <rect x="14" y="12" width="7" height="9" />
      <rect x="3" y="16" width="7" height="5" />
    </svg>
  );
}

export function IconBarbers(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} className="ad-nav-ico" {...p}>
      <circle cx="9" cy="7" r="3" />
      <path d="M3 21v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1" />
      <path d="M16 3.5a3 3 0 0 1 0 7" />
      <path d="M21 21v-1a5 5 0 0 0-3-4.5" />
    </svg>
  );
}

export function IconServices(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} className="ad-nav-ico" {...p}>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M8.5 8.5 20 20M8.5 15.5 20 4" />
    </svg>
  );
}

export function IconReviews(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} className="ad-nav-ico" {...p}>
      <path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.2l1-5.8L3.5 9.2l5.9-.9z" />
    </svg>
  );
}

export function IconClosures(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} className="ad-nav-ico" {...p}>
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path d="M3 9h18M8 2v4M16 2v4M9 14l6 4M15 14l-6 4" />
    </svg>
  );
}

export function IconSettings(p: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} className="ad-nav-ico" {...p}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 2.6 14H2a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4 8.6a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 4.6h.1A1.7 1.7 0 0 0 11 3V2a2 2 0 1 1 4 0v.1A1.7 1.7 0 0 0 17 4.6a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1A1.7 1.7 0 0 0 22 11h.1a2 2 0 1 1 0 4H22a1.7 1.7 0 0 0-1.6 1z" />
    </svg>
  );
}
