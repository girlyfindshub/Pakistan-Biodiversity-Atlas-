interface AtlasLogoProps {
  size?: number;
  className?: string;
}

export function AtlasLogo({ size = 28, className = '' }: AtlasLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="12" fill="#173326" />
      <circle cx="32" cy="32" r="23" stroke="#d8ceb9" strokeWidth="1.5" strokeOpacity="0.72" />
      <circle
        cx="32"
        cy="32"
        r="19"
        stroke="#d8ceb9"
        strokeWidth="0.65"
        strokeOpacity="0.35"
        strokeDasharray="2 2.5"
      />
      <path
        d="M32 14C23 20 19 29 21 39C23 44 27 48 32 50C37 48 41 44 43 39C45 29 41 20 32 14Z"
        stroke="#faf9f6"
        strokeWidth="1.85"
        strokeLinejoin="round"
      />
      <path
        d="M32 16C31 23 34 27 32 34C30 40 31.5 45 32 49"
        stroke="#d8ceb9"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M31.8 25L26 29.5"
        stroke="#d8ceb9"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.88"
      />
      <path
        d="M32.4 27L38 31"
        stroke="#d8ceb9"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.88"
      />
      <path
        d="M31.6 34L25.5 38"
        stroke="#d8ceb9"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.88"
      />
      <path
        d="M31.9 36.5L37.5 40.5"
        stroke="#d8ceb9"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.88"
      />
      <line x1="32" y1="6" x2="32" y2="10" stroke="#d8ceb9" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="32" y1="54" x2="32" y2="58" stroke="#d8ceb9" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="6" y1="32" x2="10" y2="32" stroke="#d8ceb9" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="54" y1="32" x2="58" y2="32" stroke="#d8ceb9" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
