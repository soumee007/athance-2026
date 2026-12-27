import Link from "next/link"
import { statePerformance, titleCase, type EventData } from "@/lib/results"
import { SectionTitle } from "@/components/stat"

export function StateStandings({ ev }: { ev: EventData }) {
  const rows = statePerformance(ev)
  const maxTop3 = Math.max(...rows.map((r) => r.top3Total ?? 0))
  const minTop3 = Math.min(...rows.filter((r) => r.top3Total).map((r) => r.top3Total!))

  return (
    <section className="flex flex-col gap-4">
      <SectionTitle
        title="State & unit strength"
        description="Unofficial aggregate of each state's three best individual scores. Official team results depend on declared team members."
      />
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <caption className="sr-only">State standings</caption>
          <thead className="bg-secondary text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 text-left">#</th>
              <th scope="col" className="px-3 py-2 text-left">State / unit</th>
              <th scope="col" className="px-3 py-2 text-left">Best-3 aggregate</th>
              <th scope="col" className="hidden px-3 py-2 text-left md:table-cell">Best shooter</th>
              <th scope="col" className="px-3 py-2 text-right">Shooters</th>
              <th scope="col" className="hidden px-3 py-2 text-right sm:table-cell">In top 50</th>
              <th scope="col" className="hidden px-3 py-2 text-right sm:table-cell">Average</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const w = r.top3Total ? 8 + ((r.top3Total - minTop3) / Math.max(maxTop3 - minTop3, 1)) * 92 : 0
              return (
                <tr key={r.state} className="border-t">
                  <td className="px-3 py-2.5 font-heading font-bold tabular-nums">{i + 1}</td>
                  <td className="px-3 py-2.5 font-semibold">{r.state}</td>
                  <td className="px-3 py-2.5">
                    {r.top3Total ? (
                      <div className="flex min-w-40 items-center gap-2">
                        <div className="h-2 flex-1 rounded-full bg-muted">
                          <div className={`h-2 rounded-full ${i < 3 ? "bg-gold" : "bg-primary"}`} style={{ width: `${w}%` }} />
                        </div>
                        <span className="w-14 text-right font-heading font-bold tabular-nums">{r.top3Total.toFixed(1)}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">fewer than 3 scores</span>
                    )}
                  </td>
                  <td className="hidden px-3 py-2.5 md:table-cell">
                    {titleCase(r.bestName)} <span className="tabular-nums text-muted-foreground">{r.best.toFixed(1)}</span>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{r.shooters}</td>
                  <td className="hidden px-3 py-2.5 text-right tabular-nums sm:table-cell">{r.inTop50}</td>
                  <td className="hidden px-3 py-2.5 text-right tabular-nums sm:table-cell">{r.average.toFixed(1)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        <Link href="/analytics" className="underline">See cross-category analytics</Link>
      </p>
    </section>
  )
}
