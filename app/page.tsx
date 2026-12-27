import Link from "next/link"
import { CHAMPIONSHIP, eventSummary, getEvents, titleCase } from "@/lib/results"
import { ChampionsStrip } from "@/components/home/champions-strip"
import { EventCard } from "@/components/home/event-card"
import { SectionTitle } from "@/components/stat"

const GROUPS = ["All", "National", "Civilian", "Master", "Para & Deaf", "Foreign"] as const

export default async function HomePage({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  const { group = "All" } = await searchParams
  const events = getEvents()
  const shown = group === "All" ? events : events.filter((e) => e.group === group)
  const totalEntries = events.reduce((a, e) => a + e.data.qualification.length, 0)
  const totalScores = events.reduce((a, e) => a + e.data.qualification.filter((q) => q.status === "C").length, 0)
  const finals = events.filter((e) => e.data.finals.length)

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 md:py-12">
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider">
          <span className="rounded bg-ink px-2 py-1 text-ink-foreground">{CHAMPIONSHIP.discipline}</span>
          <span className="text-muted-foreground">
            {CHAMPIONSHIP.venue} · {CHAMPIONSHIP.dates}
          </span>
        </div>
        <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight text-balance md:text-5xl">
          {CHAMPIONSHIP.short} 10m Air Rifle Women — every score, ranked and analysed
        </h1>
        <p className="max-w-2xl leading-relaxed text-muted-foreground text-pretty">
          {totalScores.toLocaleString("en-IN")} completed scores from {totalEntries.toLocaleString("en-IN")} entries across{" "}
          {events.length} categories. Finals shot-by-shot, qualification series, state standings and personal analytics
          for every shooter.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/events/nw-28" className="rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
            Open Women National results
          </Link>
          <Link href="/coach" className="rounded-md border bg-card px-4 py-2.5 text-sm font-semibold hover:bg-secondary">
            Try the AI posture coach
          </Link>
        </div>
      </section>

      <ChampionsStrip
        finals={finals.map((e) => ({
          slug: e.slug,
          label: e.label,
          group: e.group,
          podium: e.data.finals.slice(0, 3).map((f) => ({ name: titleCase(f.name), state: f.state, total: f.total, rank: f.rank })),
        }))}
      />

      <section className="flex flex-col gap-4" aria-labelledby="events-heading">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <SectionTitle
            title="Events & categories"
            description="One match, several rankings: the same score is ranked separately in each category a shooter entered."
          />
          <nav aria-label="Filter by category group" className="flex flex-wrap gap-1.5">
            {GROUPS.map((g) => (
              <Link
                key={g}
                href={g === "All" ? "/" : `/?group=${encodeURIComponent(g)}`}
                scroll={false}
                aria-current={g === group ? "page" : undefined}
                className="rounded-full border px-3 py-1 text-sm font-medium aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-ink-foreground hover:bg-secondary aria-[current=page]:hover:bg-ink"
              >
                {g}
              </Link>
            ))}
          </nav>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((e) => {
            const s = eventSummary(e.data)
            return (
              <EventCard
                key={e.code}
                slug={e.slug}
                code={e.code}
                label={e.label}
                group={e.group}
                entries={s.entries}
                completed={s.completed}
                best={s.best}
                topName={s.top ? titleCase(s.top.name) : null}
                finalCutoff={e.data.finals.length ? s.finalCutoff : null}
                winner={s.winner ? { name: titleCase(s.winner.name), total: s.winner.total } : null}
              />
            )
          })}
        </div>
      </section>
    </div>
  )
}
