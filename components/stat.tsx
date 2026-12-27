import { cn } from "@/lib/utils"

export function Stat({
  label,
  value,
  hint,
  className,
}: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col gap-1 rounded-lg border bg-card p-4", className)}>
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="font-heading text-2xl font-bold tabular-nums">{value}</span>
      {hint ? <span className="text-xs leading-relaxed text-muted-foreground">{hint}</span> : null}
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    C: "bg-secondary text-secondary-foreground",
    DNS: "bg-muted text-muted-foreground",
    DNF: "bg-accent text-accent-foreground",
    DSQ: "bg-destructive/10 text-destructive",
    DQB: "bg-destructive/10 text-destructive",
  }
  const label: Record<string, string> = { C: "Completed", DNS: "Did not start", DNF: "Did not finish", DSQ: "Disqualified", DQB: "Disqualified" }
  return (
    <span className={cn("rounded px-1.5 py-0.5 text-xs font-semibold", map[status])} title={label[status]}>
      {status === "C" ? "OK" : status}
    </span>
  )
}

export function MedalDot({ rank }: { rank: number }) {
  const cls = rank === 1 ? "bg-gold text-gold-foreground" : rank === 2 ? "bg-secondary text-secondary-foreground border" : rank === 3 ? "border-2 border-gold/70 bg-transparent" : "bg-muted text-muted-foreground"
  return (
    <span className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold tabular-nums", cls)}>
      {rank}
    </span>
  )
}

export function SectionTitle({ title, description, id }: { title: string; description?: string; id?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 id={id} className="text-xl font-bold tracking-tight text-balance">{title}</h2>
      {description ? <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p> : null}
    </div>
  )
}
