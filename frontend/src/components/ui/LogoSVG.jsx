export default function LogoSVG({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      <defs>
        <linearGradient id="csLg1" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00C49A"/>
          <stop offset="1" stopColor="#0EA5E9"/>
        </linearGradient>
      </defs>
      <circle cx="18" cy="18" r="16.5" stroke="url(#csLg1)" strokeWidth="1.4" opacity="0.35"/>
      <path d="M10 12 A10 10 0 0 1 28 12" stroke="url(#csLg1)" strokeWidth="2.2" strokeLinecap="round" fill="none"/>
      <path d="M24.5 8.5 L28 12 L24 14" stroke="url(#csLg1)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      <path d="M26 24 A10 10 0 0 1 8 24" stroke="url(#csLg1)" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.65"/>
      <path d="M11.5 27.5 L8 24 L12 22" stroke="url(#csLg1)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.65"/>
    </svg>
  );
}
