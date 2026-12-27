"use client"

import { useState } from "react"

type EventTotals = { slug: string; label: string; totals: number[] }

export function RankCheck({ events }: { events: EventTotals[] }) {
  const [slug, setSlug] = useState(events[0]?.slug ?? "")
  const [input, setInput] = useState("600.0")
  const ev = events.find((e) => e.slug === slug) ?? events[0]
  const score = Number.parseFloat(input)
  const valid = Number.isFinite(score) && score >= 0 && score <= 654
  const totals = ev.totals
  const n = totals.length
  const asc = [...totals].reverse()
  const pct = (p: number) => asc[Math.floor((p / 100) * (n - 1))]
  const cut = totals[Math.min(7, n - 1)]
  const marks = [
    { label: "Median", value: pct(50) },
    { label: "Top 25%", value: pct(75) },
    { label: "Top 10%", value: pct(90) },
    { label: "Final cut", value: cut },
  ]
  const rank = valid ? totals.filter((t) => t > score).length + 1 : null
  const min = Math.floor(Math.min(pct(5), valid ? score : Infinity))
  const max = Math.ceil(Math.max(totals[0], valid ? score : -Infinity))
  const pos = (v: number) => `${Math.max(0, Math.min(100, ((v - min) / (max - min || 1)) * 100))}%`
  const next = valid ? marks.find((m) => m.value > score) : null

  return (
    <div className="flex flex-col gap-5 rounded-xl border bg-card p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Category
          <select value={slug} onChange={(e) => setSlug(e.target.value)} className="h-10 rounded-md border bg-secondary px-3 text-sm outline-none focus:ring-2 focus:ring-ring">
            {events.map((e) => (
              <option key={e.slug} value={e.slug}>
                {e.label} ({e.totals.length})
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Your 60-shot score (decimal)
          <input
            inputMode="decimal"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="h-10 rounded-md border bg-secondary px-3 font-heading text-base tabular-nums outline-none focus:ring-2 focus:ring-ring"
            aria-invalid={!valid}
          />
        </label>
      </div>

      {valid && rank !== null ? (
        <div className="flex flex-col gap-5" aria-live="polite">
          <p className="text-lg leading-relaxed text-pretty">
            With <span className="font-heading font-bold">{score.toFixed(1)}</span> you would be ranked{" "}
            <span className="font-heading font-bold text-primary">#{rank.toLocaleString("en-IN")}</span> of {n.toLocaleString("en-IN")} —{" "}
            top {Math.max(1, Math.round((rank / n) * 100))}%.{" "}
            {score >= cut ? (
              <span className="text-primary">That makes the final.</span>
            ) : (
              <>
                The final needed <span className="font-semibold">{cut.toFixed(1)}</span>: you are{" "}
                <span className="font-semibold text-gold">{(cut - score).toFixed(1)}</span> away, about +{((cut - score) / 60).toFixed(2)} per shot.
              </>
            )}
          </p>

          <div className="relative h-16" role="img" aria-label={`Your score ${score.toFixed(1)} compared with field benchmarks`}>
            <div className="absolute inset-x-0 top-7 h-2 rounded-full bg-secondary" />
            {marks.map((m) => (
              <div key={m.label} className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: pos(m.value) }}>
                <span className="whitespace-nowrap text-[11px] text-muted-foreground">{m.label}</span>
                <span className="mt-1 h-4 w-0.5 bg-muted-foreground" />
                <span className="mt-1 text-[11px] font-semibold tabular-nums">{m.value.toFixed(1)}</span>
              </div>
            ))}
            <span className="absolute top-6 size-4 -translate-x-1/2 rounded-full border-2 border-background bg-primary" style={{ left: pos(score) }} />
          </div>

          {next && (
            <p className="rounded-lg bg-secondary p-3 text-sm leading-relaxed">
              Next milestone: <span className="font-semibold">{next.label}</span> at {next.value.toFixed(1)}. That is{" "}
              {(next.value - score).toFixed(1)} points — roughly {((next.value - score) / 6).toFixed(1)} per 10-shot series.
            </p>
          )}
        </div>
      ) : (
        <p className="text-sm text-destructive">Enter a score between 0 and 654.0</p>
      )}
    </div>
  )
}
