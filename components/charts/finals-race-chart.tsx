"use client"

import { useState } from "react"
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

const COLORS = ["var(--gold)", "var(--chart-1)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-5)", "var(--chart-5)", "var(--chart-5)"]

export function FinalsRaceChart({ series }: { series: { name: string; cumulative: number[]; rank: number }[] }) {
  const [active, setActive] = useState<string | null>(null)
  const maxShots = Math.max(...series.map((s) => s.cumulative.length))
  // Show the lead each shooter has over the field average per shot, which is far easier to read than raw totals.
  const data = Array.from({ length: maxShots }).map((_, i) => {
    const vals = series.map((s) => s.cumulative[i]).filter((v): v is number => v !== undefined)
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length
    const row: Record<string, number | string> = { shot: i + 1 }
    for (const s of series) if (s.cumulative[i] !== undefined) row[s.name] = Math.round((s.cumulative[i] - avg) * 10) / 10
    row.__avg = Math.round(avg * 10) / 10
    return row
  })

  return (
    <div className="flex flex-col gap-3">
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="shot" tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
            <YAxis tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" width={44} />
            <Tooltip
              contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
              labelFormatter={(l) => `After shot ${l}`}
              formatter={(v, n) => {
                const num = Number(v ?? 0)
                return [`${num > 0 ? "+" : ""}${num.toFixed(1)} vs avg`, String(n)]
              }}
            />
            {series.map((s, i) => (
              <Line
                key={s.name}
                type="monotone"
                dataKey={s.name}
                stroke={COLORS[i]}
                strokeWidth={active === s.name || (!active && i < 3) ? 3 : 1.5}
                strokeOpacity={active && active !== s.name ? 0.2 : 1}
                dot={false}
                connectNulls={false}
                isAnimationActive
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-muted-foreground">Y-axis: points ahead (+) or behind (−) the average of shooters still in the final.</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Highlight a finalist">
        {series.map((s, i) => (
          <button
            key={s.name}
            type="button"
            aria-pressed={active === s.name}
            onClick={() => setActive(active === s.name ? null : s.name)}
            className="flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium aria-pressed:border-ink aria-pressed:bg-secondary"
          >
            <span className="size-2.5 rounded-full" style={{ background: COLORS[i] }} />
            {s.rank}. {s.name}
          </button>
        ))}
      </div>
    </div>
  )
}
