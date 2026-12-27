import { completed, mean, round1, round2, scoreDistribution, seriesAverages, stdDev, type EventData } from "@/lib/results"
import { SectionTitle, Stat } from "@/components/stat"
import { DistributionChart } from "@/components/charts/distribution-chart"
import { SeriesTrendChart } from "@/components/charts/series-trend-chart"

export function EventAnalytics({ ev }: { ev: EventData }) {
  const done = completed(ev)
  const dist = scoreDistribution(ev)
  const trend = seriesAverages(ev, 50)
  const totals = done.map((q) => q.total).sort((a, b) => b - a)
  const pct = (p: number) => totals[Math.min(totals.length - 1, Math.floor(totals.length * p))] ?? 0
  const withSeries = done.filter((q) => q.series && q.series.every((s) => s > 0))
  const avgSd = round2(mean(withSeries.map((q) => stdDev(q.series!))))
  const top8 = done.slice(0, 8)
  const xTop = round1(mean(top8.map((q) => q.innerTens)))
  const tie = (() => {
    const counts = new Map<number, number>()
    for (const t of totals) counts.set(t, (counts.get(t) ?? 0) + 1)
    return Math.max(0, ...counts.values())
  })()

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Top 10%" value={pct(0.1).toFixed(1)} hint="score needed" />
        <Stat label="Top 25%" value={pct(0.25).toFixed(1)} hint="score needed" />
        <Stat label="Avg series spread" value={`±${avgSd}`} hint="std. dev. across 6 series" />
        <Stat label="Inner tens, top 8" value={xTop} hint={`Biggest tie: ${tie} shooters on one total`} />
      </div>

      <section className="flex flex-col gap-4">
        <SectionTitle title="Score distribution" description="How many shooters landed in each 2-point band. The bottom 5% are grouped into the first bar." />
        <div className="rounded-lg border bg-card p-3 md:p-5">
          <DistributionChart data={dist} cutoff={totals[7] ?? 0} />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle
          title="Series trend — does the field fade?"
          description="Average score per 10-shot series for the whole field and for the top 50. A falling line late in the match points to fatigue or pressure."
        />
        <div className="rounded-lg border bg-card p-3 md:p-5">
          <SeriesTrendChart data={trend} />
        </div>
      </section>
    </div>
  )
}
