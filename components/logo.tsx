export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="15" className="fill-ink" />
      <circle cx="16" cy="16" r="10.5" fill="none" className="stroke-ink-foreground" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="6" fill="none" className="stroke-ink-foreground" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="2.4" className="fill-primary" />
    </svg>
  )
}
