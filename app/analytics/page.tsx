import Link from "next/link"
import type { Metadata } from "next"
import { athleteKey, completed, eventSummary, getEvents, titleCase } from "@/lib/results"
import { SectionTitle } from "@/components/stat"
import { CategoryCompareChart } from "@/components/charts/category-compare-chart"

export const metadata: Metadata = {
  title: "Championship analytics",
  description: "Cross-category comparison of qualification scores, final cut-offs and the top scores of the 69th NSCC rifle women events.",
}

export default function AnalyticsPage() {
  const events = getEvents()
  const compare = events
    .map((e) => {
      const s = eventSummary(e.data)
      return { name: e.code, label: e.label, best: s.best, median: s.median, cutoff: s.finalCutoff, count: s.completed }
    })
    .filter((e) => e.count >= 8)

  const main = events.find((e) => e.code === "NW-28")!
  const top = completed(main.data).slice(0, 20)

  const finalistStates = new Map<string, { finalists: number; medals: number }>()
  for (const e of events) {
    for (const f of e.data.finals) {
      const cur = finalistStates.get(f.state) ?? { finalists: 0, medals: 0 }
      cur.finalists++
      if (f.rank <= 3) cur.medals++
      finalistStates.set(f.state, cur)
    }
  }
  const stateRows = [...finalistStates.entries()].sort((a, b) => b[1].medals - a[1].medals || b[1].finalists - a[1].finalists)

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Championship analytics</h1>
        <p className="max-w-2xl leading-relaxed text-muted-foreground text-pretty">
          How hard was it to reach a final in each category, and who dominated? Every figure is computed from the published
          result sheets.
        </p>
      </header>

      <section className="flex flex-col gap-4">
        <SectionTitle title="Category difficulty" description="Top qualification score, final cut-off (8th place) and median score per category." />
        <div className="rounded-lg border bg-card p-3 md:p-5">
          <CategoryCompareChart data={compare} />
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="flex flex-col gap-4">
          <SectionTitle title="Top 20 qualification scores" description="Women National (NW-28) — the open ranking every shooter enters." />
          <ol className="flex flex-col divide-y rounded-lg border bg-card">
            {top.map((q) => (
              <li key={q.comp} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                <span className="w-6 font-heading font-bold tabular-nums text-muted-foreground">{q.rank}</span>
                <Link href={`/athletes/${athleteKey(q)}`} className="min-w-0 flex-1 truncate font-medium hover:text-primary hover:underline">
                  {titleCase(q.name)}
                </Link>
                <span className="hidden text-xs text-muted-foreground sm:inline">{q.state}</span>
                <span className="w-14 text-right font-heading font-bold tabular-nums">{q.total.toFixed(1)}</span>
                <span className="w-8 text-right text-xs tabular-nums text-muted-foreground">{q.innerTens}x</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col gap-4">
          <SectionTitle title="Finals by state" description="Finalist places and podium finishes across all categories with a final." />
          <div className="overflow-hidden rounded-lg border bg-card">
            <table className="w-full text-sm">
              <caption className="sr-only">Finalists and medals per state</caption>
              <thead className="bg-secondary text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left">State / unit</th>
                  <th scope="col" className="px-3 py-2 text-right">Finalists</th>
                  <th scope="col" className="px-3 py-2 text-right">Podiums</th>
                </tr>
              </thead>
              <tbody>
                {stateRows.map(([state, v]) => (
                  <tr key={state} className="border-t">
                    <td className="px-3 py-2.5 font-medium">{state}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{v.finalists}</td>
                    <td className="px-3 py-2.5 text-right">
                      <span className={`rounded px-2 py-0.5 font-bold tabular-nums ${v.medals ? "bg-gold text-gold-foreground" : "text-muted-foreground"}`}>{v.medals}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}
