import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

export function EventCard(props: {
  slug: string
  code: string
  label: string
  group: string
  entries: number
  completed: number
  best: number
  topName: string | null
  finalCutoff: number | null
  winner: { name: string; total: number } | null
}) {
  return (
    <Link
      href={`/events/${props.slug}`}
      className="group flex flex-col gap-4 rounded-lg border bg-card p-4 transition-colors hover:border-primary"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {props.code} · {props.group}
          </span>
          <h3 className="text-lg font-bold leading-snug">10m Air Rifle {props.label}</h3>
        </div>
        <ArrowUpRight className="size-5 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden="true" />
      </div>
      <dl className="grid grid-cols-3 gap-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Scores</dt>
          <dd className="font-semibold tabular-nums">{props.completed.toLocaleString("en-IN")}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Top qual.</dt>
          <dd className="font-semibold tabular-nums">{props.best.toFixed(1)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Final cut</dt>
          <dd className="font-semibold tabular-nums">{props.finalCutoff ? props.finalCutoff.toFixed(1) : "—"}</dd>
        </div>
      </dl>
      <div className="mt-auto flex items-center gap-2 border-t pt-3 text-sm">
        {props.winner ? (
          <>
            <span className="rounded bg-gold px-1.5 py-0.5 text-xs font-bold text-gold-foreground">Gold</span>
            <span className="truncate font-medium">{props.winner.name}</span>
            <span className="ml-auto tabular-nums text-muted-foreground">{props.winner.total.toFixed(1)}</span>
          </>
        ) : (
          <>
            <span className="rounded bg-secondary px-1.5 py-0.5 text-xs font-bold">Qual. #1</span>
            <span className="truncate font-medium">{props.topName ?? "No completed scores"}</span>
          </>
        )}
      </div>
    </Link>
  )
}
