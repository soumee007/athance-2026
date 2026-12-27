import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { athleteInsights, getAthlete, getEvent, titleCase } from "@/lib/results"
import { MedalDot, SectionTitle, Stat, StatusBadge } from "@/components/stat"
import { SeriesTrendChart } from "@/components/charts/series-trend-chart"
import { buildTips } from "@/lib/insights"

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const { key } = await params
  const a = getAthlete(decodeURIComponent(key))
  if (!a) return {}
  return { title: `${titleCase(a.name)} (${a.state})`, description: `69th NSCC rifle results and series analytics for ${titleCase(a.name)}.` }
}

export default async function AthletePage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params
  const a = getAthlete(decodeURIComponent(key))
  if (!a) notFound()

  const primary = [...a.entries].sort((x, y) => (x.status === "C" ? 0 : 1) - (y.status === "C" ? 0 : 1) || y.fieldSize - x.fieldSize)[0]
  const ev = getEvent(primary.eventSlug)!
  const ins = athleteInsights(primary, ev.data)
  const final = a.entries.find((e) => e.final)?.final ?? null
  const tips = ins ? buildTips(ins, primary.total) : []

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/athletes" className="hover:text-foreground">Athletes</Link>
        <span aria-hidden="true"> / </span>
        <span>{titleCase(a.name)}</span>
      </nav>

      <header className="flex flex-col gap-4 rounded-xl bg-ink p-6 text-ink-foreground md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wider opacity-70">
            {a.state}
            {a.id ? ` · ${a.id}` : ""} · Comp. #{primary.comp}
          </span>
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{titleCase(a.name)}</h1>
          {final ? (
            <p className="mt-1 flex items-center gap-2 text-sm">
              <MedalDot rank={final.rank} /> Finalist — {final.total.toFixed(1)} in the final
            </p>
          ) : null}
        </div>
        <div className="flex gap-6">
          <div>
            <div className="text-xs uppercase tracking-wide opacity-70">Qualification</div>
            <div className="font-heading text-4xl font-bold tabular-nums">{primary.status === "C" ? primary.total.toFixed(1) : primary.status}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide opacity-70">Inner tens</div>
            <div className="font-heading text-4xl font-bold tabular-nums">{primary.innerTens}</div>
          </div>
        </div>
      </header>

      {ins ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Avg series" value={ins.avg.toFixed(1)} hint={`Best ${ins.best.toFixed(1)} · worst ${ins.worst.toFixed(1)}`} />
            <Stat label="Consistency" value={`±${ins.sd}`} hint={`Steadier than ${ins.consistencyPercentile}% of the field`} />
            <Stat label="1st half / 2nd half" value={`${ins.firstHalf.toFixed(1)} / ${ins.secondHalf.toFixed(1)}`} />
            <Stat
              label={ins.gapToFinal > 0 ? "Gap to final" : "Final margin"}
              value={ins.gapToFinal > 0 ? `−${ins.gapToFinal.toFixed(1)}` : `+${Math.abs(ins.gapToFinal).toFixed(1)}`}
              hint={`In ${ev.label} (${ev.code})`}
            />
          </div>

          <section className="grid gap-6 lg:grid-cols-5">
            <div className="flex flex-col gap-4 lg:col-span-3">
              <SectionTitle title="Series vs field" description={`Each 10-shot series compared with the field average in ${ev.code}.`} />
              <div className="rounded-lg border bg-card p-3 md:p-5">
                <SeriesTrendChart
                  data={ins.vsField}
                  keys={[
                    { key: "athlete", label: titleCase(a.name), color: "var(--chart-1)" },
                    { key: "field", label: "Field average", color: "var(--chart-5)" },
                  ]}
                />
              </div>
            </div>
            <div className="flex flex-col gap-4 lg:col-span-2">
              <SectionTitle title="What the numbers say" description="Generated from this shooter's own series data." />
              <ul className="flex flex-col gap-2">
                {tips.map((t) => (
                  <li key={t.title} className="rounded-lg border bg-card p-4">
                    <p className="font-semibold">{t.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t.body}</p>
                  </li>
                ))}
              </ul>
              <Link href="/coach" className="rounded-md bg-primary px-4 py-2.5 text-center text-sm font-semibold text-primary-foreground hover:bg-primary/90">
                Check your hold with the AI coach
              </Link>
            </div>
          </section>
        </>
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionTitle title="Every category entered" description="The same match score is ranked separately in each category." />
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <caption className="sr-only">Results per category</caption>
            <thead className="bg-secondary text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 text-left">Category</th>
                <th scope="col" className="px-3 py-2 text-right">Rank</th>
                <th scope="col" className="hidden px-3 py-2 text-right sm:table-cell">Top %</th>
                <th scope="col" className="hidden px-3 py-2 text-left md:table-cell">Series</th>
                <th scope="col" className="px-3 py-2 text-right">Total</th>
                <th scope="col" className="px-3 py-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {a.entries.map((e) => (
                <tr key={e.eventCode} className="border-t">
                  <td className="px-3 py-2.5">
                    <Link href={`/events/${e.eventSlug}?tab=qualification&q=${encodeURIComponent(e.comp)}`} className="font-medium hover:text-primary hover:underline">
                      {e.eventLabel}
                    </Link>
                    <div className="text-xs text-muted-foreground">{e.eventCode}</div>
                  </td>
                  <td className="px-3 py-2.5 text-right font-heading font-bold tabular-nums">
                    {e.rank ?? "—"}
                    <span className="font-sans text-xs font-normal text-muted-foreground"> / {e.fieldSize}</span>
                  </td>
                  <td className="hidden px-3 py-2.5 text-right tabular-nums sm:table-cell">{e.rank ? `${(100 - e.percentile).toFixed(1)}%` : "—"}</td>
                  <td className="hidden px-3 py-2.5 tabular-nums text-muted-foreground md:table-cell">{e.series ? e.series.map((s) => s.toFixed(1)).join(" · ") : "—"}</td>
                  <td className="px-3 py-2.5 text-right font-heading font-bold tabular-nums">{e.status === "C" ? e.total.toFixed(1) : "—"}</td>
                  <td className="px-3 py-2.5 text-right"><StatusBadge status={e.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
