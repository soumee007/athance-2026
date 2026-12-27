import Link from "next/link"
import { MedalDot } from "@/components/stat"

type Podium = { name: string; state: string; total: number; rank: number }

export function ChampionsStrip({
  finals,
}: {
  finals: { slug: string; label: string; group: string; podium: Podium[] }[]
}) {
  return (
    <section aria-labelledby="champions-heading" className="rounded-xl bg-ink p-5 text-ink-foreground md:p-6">
      <div className="mb-4 flex items-baseline justify-between gap-2">
        <h2 id="champions-heading" className="text-lg font-bold">
          Finals podiums
        </h2>
        <span className="text-xs uppercase tracking-wider opacity-70">Result of finalists</span>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {finals.map((f) => (
          <Link
            key={f.slug}
            href={`/events/${f.slug}?tab=finals`}
            className="flex flex-col gap-3 rounded-lg border border-ink-foreground/15 p-4 transition-colors hover:border-gold"
          >
            <span className="text-sm font-semibold">10m Air Rifle {f.label}</span>
            <ol className="flex flex-col gap-2">
              {f.podium.map((p) => (
                <li key={p.rank} className="flex items-center gap-3">
                  <MedalDot rank={p.rank} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{p.name}</span>
                    <span className="block text-xs opacity-70">{p.state}</span>
                  </span>
                  <span className="font-heading font-bold tabular-nums">{p.total.toFixed(1)}</span>
                </li>
              ))}
            </ol>
          </Link>
        ))}
      </div>
    </section>
  )
}
