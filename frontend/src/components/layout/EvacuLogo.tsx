export function EvacuLogo({ size = 34, showText = true }: { size?: number; showText?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className="relative flex items-center justify-center rounded-xl bg-brand-emerald shadow-emerald-glow"
        style={{ width: size, height: size }}
      >
        <svg
          width={Math.round(size * 0.68)}
          height={Math.round(size * 0.68)}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          {/* Stylized running-to-exit figure matching reference logo */}
          <circle cx="14.5" cy="4.2" r="2.1" fill="#04130D" />
          <path
            d="M8.5 9.2L11.8 7.5L15.1 9.6L18 9.1M11.8 7.5L10.3 12.6L14.2 14.5L13.5 19.6M10.3 12.6L6.4 15.8L4.5 15.2"
            stroke="#04130D"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M19.5 13V19H16.8" stroke="#04130D" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      </span>
      {showText && (
        <span className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Evacu<span className="text-brand-emeraldDark dark:text-brand-emerald">AI</span>
        </span>
      )}
    </span>
  );
}

