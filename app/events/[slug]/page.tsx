import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { eventSummary, getEvent, getEvents } from "@/lib/results"
import { Stat } from "@/components/stat"
import { FinalsSection } from "@/components/event/finals-section"
import { QualificationTable } from "@/components/event/qualification-table"
import { EventAnalytics } from "@/components/event/event-analytics"
import { StateStandings } from "@/components/event/state-standings"

export function generateStaticParams() {
  return getEvents().map((e) => ({ slug: e.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const ev = getEvent(slug)
  if (!ev) return {}
  return {
    title: `10m Air Rifle ${ev.label} (${ev.code})`,
    description: `Finals, qualification ranking and analytics for 10m Air Rifle ${ev.label} at the 69th NSCC.`,
  }
}

type Search = { tab?: string; q?: string; state?: string; page?: string; status?: string }

export default async function EventPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Search> }) {
  const { slug } = await params
  const sp = await searchParams
  const ev = getEvent(slug)
  if (!ev) notFound()
  const s = eventSummary(ev.data)
  const hasFinals = ev.data.finals.length > 0
  const tabs = [
    ...(hasFinals ? [{ id: "finals", label: "Final" }] : []),
    { id: "qualification", label: "Qualification" },
    { id: "analytics", label: "Analytics" },
    { id: "states", label: "States" },
  ]
  const tab = tabs.some((t) => t.id === sp.tab) ? sp.tab! : tabs[0].id

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Results
        </Link>
        <span aria-hidden="true"> / </span>
        <span>{ev.code}</span>
      </nav>
      <header className="flex flex-col gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {ev.group} · {ev.ageGroup} · Match {ev.code}
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">10m Air Rifle {ev.label}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">{ev.title}</p>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Completed" value={s.completed.toLocaleString("en-IN")} hint={`${s.entries.toLocaleString("en-IN")} entries`} />
        <Stat label="Top qualification" value={s.best.toFixed(1)} />
        <Stat label="Final cut (8th)" value={hasFinals ? s.finalCutoff.toFixed(1) : "—"} />
        <Stat label="Median" value={s.median.toFixed(1)} />
        <Stat label="States" value={s.states} className="col-span-2 md:col-span-1" />
      </div>

      <nav aria-label="Event sections" className="flex gap-1 overflow-x-auto border-b">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={`/events/${ev.slug}?tab=${t.id}`}
            scroll={false}
            aria-current={t.id === tab ? "page" : undefined}
            className="-mb-px whitespace-nowrap border-b-2 border-transparent px-4 py-2.5 text-sm font-semibold text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground"
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "finals" && <FinalsSection finals={ev.data.finals} />}
      {tab === "qualification" && <QualificationTable ev={ev.data} slug={ev.slug} search={sp} />}
      {tab === "analytics" && <EventAnalytics ev={ev.data} />}
      {tab === "states" && <StateStandings ev={ev.data} />}
    </div>
  )
}
