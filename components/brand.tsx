/** The Superheroes mark: a shield, a star and a wall of bricks. */
export function BrandMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
<defs><clipPath id="sh-clip"><path d="M32 6.5L53.5 13.2V30C53.5 43 44 52.5 32 57.5C20 52.5 10.5 43 10.5 30V13.2Z"/></clipPath></defs>
<path d="M32 3L57 11V30C57 45 46 56 32 61C18 56 7 45 7 30V11Z" fill="#0b1b4d" stroke="#f5b71c" strokeWidth="3" strokeLinejoin="round"/>
<path d="M32 10.5l3.1 6.4 7 .9-5.1 4.9 1.3 7L32 26.4l-6.3 3.3 1.3-7-5.1-4.9 7-.9z" fill="#f5b71c"/>
<g clipPath="url(#sh-clip)" fill="#f5b71c">
<rect x="9" y="34" width="14" height="7" rx="1.2"/><rect x="25" y="34" width="14" height="7" rx="1.2"/><rect x="41" y="34" width="14" height="7" rx="1.2"/>
<rect x="1" y="43" width="14" height="7" rx="1.2"/><rect x="17" y="43" width="14" height="7" rx="1.2"/><rect x="33" y="43" width="14" height="7" rx="1.2"/><rect x="49" y="43" width="14" height="7" rx="1.2"/>
<rect x="9" y="52" width="14" height="7" rx="1.2"/><rect x="25" y="52" width="14" height="7" rx="1.2"/><rect x="41" y="52" width="14" height="7" rx="1.2"/>
</g>
    </svg>
  );
}

/** Mark plus name. Use tone="dark" on a dark background. */
export function Brand({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${tone === "dark" ? "text-white" : "text-midnight"} ${className}`}>
      <BrandMark className="h-10 w-10 shrink-0 sm:h-11 sm:w-11" />
      <span className="grid font-display leading-tight">
        <span className="text-lg font-extrabold sm:text-xl">Superheroes</span>
        <span className={`text-sm font-semibold ${tone === "dark" ? "text-white/80" : "text-midnight/75"}`}>Holiday Challenge</span>
      </span>
    </span>
  );
}
