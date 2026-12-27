import Link from "next/link"
import { athleteKey, titleCase, type FinalEntry } from "@/lib/results"
import { MedalDot, SectionTitle } from "@/components/stat"
import { FinalsRaceChart } from "@/components/charts/finals-race-chart"

export function FinalsSection({ finals }: { finals: FinalEntry[] }) {
  const maxShots = Math.max(...finals.map((f) => f.shots.length))
  const series = finals.map((f) => ({ name: titleCase(f.name), cumulative: f.cumulative, rank: f.rank }))

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <SectionTitle
          title="The final, shot by shot"
          description="Cumulative score after every shot. Elimination starts after shot 10; the lowest shooter drops out after each subsequent shot."
        />
        <div className="rounded-lg border bg-card p-3 md:p-5">
          <FinalsRaceChart series={series} />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle title="Final result" />
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <caption className="sr-only">Finals results with every shot value</caption>
            <thead className="bg-secondary text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 text-left">Rank</th>
                <th scope="col" className="px-3 py-2 text-left">Shooter</th>
                <th scope="col" className="px-3 py-2 text-right">Total</th>
                <th scope="col" className="px-3 py-2 text-left">Shots</th>
              </tr>
            </thead>
            <tbody>
              {finals.map((f) => (
                <tr key={f.comp} className="border-t align-top">
                  <td className="px-3 py-3"><MedalDot rank={f.rank} /></td>
                  <td className="px-3 py-3">
                    <Link href={`/athletes/${athleteKey(f)}`} className="font-semibold hover:text-primary hover:underline">
                      {titleCase(f.name)}
                    </Link>
                    <div className="text-xs text-muted-foreground">
                      {f.state} · #{f.comp}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right font-heading text-lg font-bold tabular-nums">{f.total.toFixed(1)}</td>
                  <td className="px-3 py-3">
                    <div className="flex min-w-max gap-1">
                      {Array.from({ length: maxShots }).map((_, i) => {
                        const v = f.shots[i]
                        if (v === undefined) return <span key={i} className="w-9" />
                        const tone = v >= 10.5 ? "bg-primary text-primary-foreground" : v >= 10 ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
                        return (
                          <span key={i} className={`w-9 rounded py-1 text-center text-xs font-semibold tabular-nums ${tone}`} title={`Shot ${i + 1}`}>
                            {v.toFixed(1)}
                          </span>
                        )
                      })}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-primary" />10.5+</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-accent" />10.0–10.4</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-muted" />below 10.0</span>
        </p>
      </section>
    </div>
  )
}
