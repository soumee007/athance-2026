"use client"

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

export function CategoryCompareChart({ data }: { data: { name: string; label: string; best: number; cutoff: number; median: number }[] }) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 4, left: -8 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
          <YAxis domain={[560, 640]} allowDataOverflow tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" width={44} />
          <Tooltip
            cursor={{ fill: "var(--secondary)" }}
            contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
            labelFormatter={(l, p) => (p?.[0]?.payload?.label ? `${l} · ${p[0].payload.label}` : String(l))}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="best" name="Top score" fill="var(--gold)" radius={[3, 3, 0, 0]} />
          <Bar dataKey="cutoff" name="Final cut (8th)" fill="var(--chart-1)" radius={[3, 3, 0, 0]} />
          <Bar dataKey="median" name="Median" fill="var(--chart-5)" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
