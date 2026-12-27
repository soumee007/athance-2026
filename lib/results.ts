import "server-only"
import raw from "./data/results.json"

export type Status = "C" | "DNF" | "DNS" | "DSQ" | "DQB"

export type QualEntry = {
  sr: number
  comp: string
  id: string | null
  name: string
  state: string
  series: number[] | null
  penalty: number
  total: number
  innerTens: number
  rank: number | null
  status: Status
  finalist: boolean
}

export type FinalEntry = {
  rank: number
  comp: string
  id: string | null
  name: string
  state: string
  firstSeries: number
  shots: number[]
  cumulative: number[]
  total: number
}

export type EventData = {
  code: string
  title: string
  finals: FinalEntry[]
  qualification: QualEntry[]
}

export type EventMeta = {
  code: string
  slug: string
  label: string
  group: "National" | "Civilian" | "Master" | "Para & Deaf" | "Foreign"
  ageGroup: string
  title: string
}

const EVENT_META: Record<string, Omit<EventMeta, "code" | "slug" | "title">> = {
  "NW-28": { label: "Women", group: "National", ageGroup: "Senior" },
  "NW-29": { label: "Women", group: "Civilian", ageGroup: "Senior" },
  "NW-30": { label: "Junior Women", group: "National", ageGroup: "Junior" },
  "NW-31": { label: "Junior Women", group: "Civilian", ageGroup: "Junior" },
  "NW-32": { label: "Youth Women", group: "National", ageGroup: "Youth" },
  "NW-34": { label: "Sub-Youth Women", group: "National", ageGroup: "Sub-Youth" },
  "NW-162": { label: "Master Women", group: "Master", ageGroup: "Master" },
  "NW-33": { label: "Senior Master Women", group: "Master", ageGroup: "Senior Master" },
  D006: { label: "Deaf Women", group: "Para & Deaf", ageGroup: "Senior" },
  "F-18": { label: "Women (Foreign)", group: "Foreign", ageGroup: "Senior" },
  "F-19": { label: "Junior Women (Foreign)", group: "Foreign", ageGroup: "Junior" },
  "F-20": { label: "Youth Women (Foreign)", group: "Foreign", ageGroup: "Youth" },
  "F-21": { label: "Sub-Youth Women (Foreign)", group: "Foreign", ageGroup: "Sub-Youth" },
  "F-51": { label: "Super Master Women (Foreign)", group: "Foreign", ageGroup: "Super Master" },
}

const ORDER = ["NW-28", "NW-30", "NW-32", "NW-34", "NW-29", "NW-31", "NW-162", "NW-33", "D006", "F-18", "F-19", "F-20", "F-21", "F-51"]

export const CHAMPIONSHIP = {
  name: "69th National Shooting Championship Competitions",
  short: "69th NSCC",
  discipline: "Rifle",
  venue: "Pune, Maharashtra",
  dates: "27 Nov – 23 Dec 2026",
  source: "NRAI result sheets (qualification & finals PDF)",
}

const events = (raw as EventData[]).slice().sort((a, b) => ORDER.indexOf(a.code) - ORDER.indexOf(b.code))

export function slugFor(code: string) {
  return code.toLowerCase()
}

export function getEvents(): (EventMeta & { data: EventData })[] {
  return events.map((e) => ({
    code: e.code,
    slug: slugFor(e.code),
    title: e.title,
    ...(EVENT_META[e.code] ?? { label: e.title, group: "National" as const, ageGroup: "Senior" }),
    data: e,
  }))
}

export function getEvent(slug: string) {
  return getEvents().find((e) => e.slug === slug.toLowerCase()) ?? null
}

export function athleteKey(e: { id: string | null; name: string; state: string }) {
  if (e.id) return e.id.toLowerCase()
  return `${e.name}-${e.state}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
}

export function titleCase(s: string) {
  return s
    .toLowerCase()
    .replace(/(^|[\s.(-])([a-z])/g, (_, p, c) => p + c.toUpperCase())
    .trim()
}

// ---------- statistics ----------

export function mean(values: number[]) {
  if (!values.length) return 0
  return values.reduce((a, b) => a + b, 0) / values.length
}

export function stdDev(values: number[]) {
  if (values.length < 2) return 0
  const m = mean(values)
  return Math.sqrt(values.reduce((a, b) => a + (b - m) ** 2, 0) / values.length)
}

export function median(values: number[]) {
  if (!values.length) return 0
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

export const round1 = (n: number) => Math.round(n * 10) / 10
export const round2 = (n: number) => Math.round(n * 100) / 100

export function completed(ev: EventData) {
  return ev.qualification.filter((q) => q.status === "C")
}

export function eventSummary(ev: EventData) {
  const done = completed(ev)
  const totals = done.map((q) => q.total)
  const byStatus = ev.qualification.reduce<Record<string, number>>((acc, q) => {
    acc[q.status] = (acc[q.status] ?? 0) + 1
    return acc
  }, {})
  const sorted = [...totals].sort((a, b) => b - a)
  const finalCutoff = sorted[Math.min(7, sorted.length - 1)] ?? 0
  const top = done[0] ?? null
  const states = new Set(ev.qualification.map((q) => q.state).filter(Boolean))
  return {
    entries: ev.qualification.length,
    completed: done.length,
    byStatus,
    top,
    best: sorted[0] ?? 0,
    average: round2(mean(totals)),
    median: round1(median(totals)),
    finalCutoff,
    states: states.size,
    winner: ev.finals[0] ?? null,
  }
}

export function scoreDistribution(ev: EventData, binSize = 2) {
  const done = completed(ev).filter((q) => q.total > 0)
  if (!done.length) return []
  const totals = done.map((q) => q.total)
  // Focus on the competitive range; long tails are grouped into the first bin.
  const sorted = [...totals].sort((a, b) => a - b)
  const p5 = sorted[Math.floor(sorted.length * 0.05)]
  const lo = Math.floor(p5 / binSize) * binSize
  const hi = Math.ceil((sorted[sorted.length - 1] + 0.01) / binSize) * binSize
  const bins: { range: string; from: number; count: number }[] = []
  for (let b = lo; b < hi; b += binSize) bins.push({ range: `${b}`, from: b, count: 0 })
  let below = 0
  for (const t of totals) {
    if (t < lo) {
      below++
      continue
    }
    const idx = Math.min(bins.length - 1, Math.floor((t - lo) / binSize))
    bins[idx].count++
  }
  if (below) bins.unshift({ range: `<${lo}`, from: lo - binSize, count: below })
  return bins
}

export function seriesAverages(ev: EventData, topN?: number) {
  const done = completed(ev).filter((q) => q.series && q.series.every((s) => s > 0))
  const pool = topN ? done.slice(0, topN) : done
  return [0, 1, 2, 3, 4, 5].map((i) => ({
    series: `S${i + 1}`,
    field: round2(mean(done.map((q) => q.series![i]))),
    top: round2(mean(pool.map((q) => q.series![i]))),
  }))
}

export function statePerformance(ev: EventData) {
  const map = new Map<string, QualEntry[]>()
  for (const q of completed(ev)) {
    if (!q.state) continue
    if (!map.has(q.state)) map.set(q.state, [])
    map.get(q.state)!.push(q)
  }
  return [...map.entries()]
    .map(([state, list]) => {
      const sorted = [...list].sort((a, b) => b.total - a.total)
      const top3 = sorted.slice(0, 3)
      return {
        state,
        shooters: list.length,
        best: sorted[0].total,
        bestName: sorted[0].name,
        average: round2(mean(list.map((q) => q.total))),
        top3Total: top3.length === 3 ? round1(top3.reduce((a, b) => a + b.total, 0)) : null,
        inTop50: list.filter((q) => (q.rank ?? 9999) <= 50).length,
      }
    })
    .sort((a, b) => (b.top3Total ?? 0) - (a.top3Total ?? 0) || b.best - a.best)
}

export type AthleteEntry = QualEntry & {
  eventCode: string
  eventSlug: string
  eventLabel: string
  eventGroup: string
  fieldSize: number
  percentile: number
  final: FinalEntry | null
}

export function getAthletes() {
  const map = new Map<string, { key: string; id: string | null; name: string; state: string; entries: AthleteEntry[] }>()
  for (const ev of getEvents()) {
    const done = completed(ev.data).length
    for (const q of ev.data.qualification) {
      const key = athleteKey(q)
      if (!map.has(key)) map.set(key, { key, id: q.id, name: q.name, state: q.state, entries: [] })
      const final = ev.data.finals.find((f) => (f.id && f.id === q.id) || (f.name === q.name && f.state === q.state)) ?? null
      const percentile = q.status === "C" && q.rank ? round1(100 - ((q.rank - 1) / Math.max(done, 1)) * 100) : 0
      map.get(key)!.entries.push({
        ...q,
        eventCode: ev.code,
        eventSlug: ev.slug,
        eventLabel: ev.label,
        eventGroup: ev.group,
        fieldSize: done,
        percentile,
        final,
      })
    }
  }
  return map
}

let athleteCache: ReturnType<typeof getAthletes> | null = null
function athletes() {
  if (!athleteCache) athleteCache = getAthletes()
  return athleteCache
}

export function getAthlete(key: string) {
  return athletes().get(key.toLowerCase()) ?? null
}

export function searchAthletes(query: string, limit = 30) {
  const q = query.trim().toUpperCase()
  if (q.length < 2) return []
  const results: { key: string; name: string; state: string; id: string | null; best: number; events: number }[] = []
  for (const a of athletes().values()) {
    if (a.name.includes(q) || a.id?.includes(q) || a.entries.some((e) => e.comp === q)) {
      const best = Math.max(0, ...a.entries.filter((e) => e.status === "C").map((e) => e.total))
      results.push({ key: a.key, name: a.name, state: a.state, id: a.id, best, events: a.entries.length })
    }
  }
  return results.sort((a, b) => b.best - a.best).slice(0, limit)
}

export function athleteInsights(entry: AthleteEntry, ev: EventData) {
  if (!entry.series || entry.status !== "C") return null
  const s = entry.series
  const sd = stdDev(s)
  const avg = mean(s)
  const best = Math.max(...s)
  const worst = Math.min(...s)
  const field = seriesAverages(ev)
  const firstHalf = s[0] + s[1] + s[2]
  const secondHalf = s[3] + s[4] + s[5]
  const sorted = completed(ev)
    .map((q) => q.total)
    .sort((a, b) => b - a)
  const cutoff = sorted[Math.min(7, sorted.length - 1)]
  const fieldSds = completed(ev)
    .filter((q) => q.series && q.series.every((v) => v > 0))
    .map((q) => stdDev(q.series!))
  const betterConsistencyThan = fieldSds.filter((v) => v > sd).length / Math.max(fieldSds.length, 1)
  return {
    avg: round2(avg),
    sd: round2(sd),
    best,
    worst,
    spread: round1(best - worst),
    firstHalf: round1(firstHalf),
    secondHalf: round1(secondHalf),
    gapToFinal: round1(cutoff - entry.total),
    consistencyPercentile: Math.round(betterConsistencyThan * 100),
    vsField: s.map((v, i) => ({ series: `S${i + 1}`, athlete: v, field: field[i].field })),
  }
}
