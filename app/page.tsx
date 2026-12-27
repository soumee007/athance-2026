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
      <section className="flex flex-col items-center gap-5 text-center">
        <span className="flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          {CHAMPIONSHIP.discipline} · {CHAMPIONSHIP.venue} · {CHAMPIONSHIP.dates}
        </span>
        <h1 className="text-4xl font-bold leading-tight tracking-tight text-balance md:text-6xl">
          {CHAMPIONSHIP.short} <span className="text-brand-gradient">Results</span>
        </h1>
        <p className="max-w-2xl leading-relaxed text-muted-foreground text-pretty">
          {totalScores.toLocaleString("en-IN")} completed 10m Air Rifle Women scores from {totalEntries.toLocaleString("en-IN")} entries
          across {events.length} categories — finals shot by shot, qualification series, state standings, and training tools that
          turn the numbers into your next step.
        </p>
        <form action="/athletes" className="flex w-full max-w-3xl flex-col gap-2 text-left">
          <label htmlFor="home-search" className="text-xs font-bold uppercase tracking-widest text-primary">
            Find a shooter
          </label>
          <input
            id="home-search"
            name="q"
            placeholder="Name, Shooter ID or competitor number"
            className="h-12 rounded-lg border border-primary/40 bg-secondary px-4 text-base outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
          />
        </form>
        <div className="grid w-full max-w-3xl grid-cols-2 gap-2 rounded-xl border bg-card p-1.5 md:grid-cols-4">
          <Link href="/events/nw-28" className="flex flex-col rounded-lg bg-brand-gradient px-3 py-2.5 text-primary-foreground">
            <span className="font-heading font-bold">Results</span>
            <span className="text-xs">{events.length} categories</span>
          </Link>
          <Link href="/events/nw-28?tab=analytics" className="flex flex-col rounded-lg bg-secondary px-3 py-2.5 hover:bg-secondary/70">
            <span className="font-heading font-bold">Finals</span>
            <span className="text-xs text-muted-foreground">{finals.length} finals</span>
          </Link>
          <Link href="/train" className="flex flex-col rounded-lg bg-secondary px-3 py-2.5 hover:bg-secondary/70">
            <span className="font-heading font-bold">Train</span>
            <span className="text-xs text-muted-foreground">Aim game · rank check</span>
          </Link>
          <Link href="/coach" className="flex flex-col rounded-lg bg-secondary px-3 py-2.5 hover:bg-secondary/70">
            <span className="font-heading font-bold">Posture Check</span>
            <span className="text-xs text-muted-foreground">Red-dot body scan</span>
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
