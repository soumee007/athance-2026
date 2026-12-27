"use client"

import { useState } from "react"
import { DIAGNOSIS, type GroupKey } from "@/lib/diagnosis"

const GRID: { key: GroupKey; label: string }[] = [
  { key: "high-left", label: "High left" },
  { key: "high", label: "High" },
  { key: "high-right", label: "High right" },
  { key: "left", label: "Left" },
  { key: "center", label: "Centre" },
  { key: "right", label: "Right" },
  { key: "low-left", label: "Low left" },
  { key: "low", label: "Low" },
  { key: "low-right", label: "Low right" },
]

export function TargetReader() {
  const [key, setKey] = useState<GroupKey>("low-left")
  const d = DIAGNOSIS[key]
  return (
    <div className="grid gap-5 rounded-xl border bg-card p-5 sm:grid-cols-[auto_1fr]">
      <div className="flex flex-col gap-2">
        <div role="radiogroup" aria-label="Where are most of your shots?" className="grid size-56 grid-cols-3 gap-1 rounded-full bg-[#e9edf2] p-6">
          {GRID.map((g) => (
            <button
              key={g.key}
              type="button"
              role="radio"
              aria-checked={key === g.key}
              aria-label={g.label}
              onClick={() => setKey(g.key)}
              className="flex items-center justify-center rounded-md bg-ink/80 outline-none hover:bg-ink focus-visible:ring-2 focus-visible:ring-ring aria-checked:bg-primary"
            >
              <span className={`size-2 rounded-full ${key === g.key ? "bg-primary-foreground" : "bg-ink-foreground/40"}`} aria-hidden="true" />
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={key === "wide"}
          onClick={() => setKey("wide")}
          className="rounded-md border px-3 py-1.5 text-sm font-semibold hover:bg-secondary aria-pressed:border-primary aria-pressed:text-primary"
        >
          Shots everywhere
        </button>
      </div>
      <div className="flex flex-col gap-2" aria-live="polite">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Most shots land: {GRID.find((g) => g.key === key)?.label ?? "spread out"}</p>
        <p className="font-heading text-xl font-bold">{d.title}</p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">Likely cause: </span>
          {d.cause}
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">Fix: </span>
          {d.fix}
        </p>
        <p className="mt-auto text-xs leading-relaxed text-muted-foreground">
          Directions assume a right-handed shooter — mirror left and right if you shoot left-handed. Check sights are zeroed
          before blaming technique.
        </p>
      </div>
    </div>
  )
}
