"use client"

import { useEffect, useRef, useState } from "react"
import { RotateCcw } from "lucide-react"
import { DIAGNOSIS, diagnoseGroup } from "@/lib/diagnosis"

const SIZE = 360
const C = SIZE / 2
const RW = 16
const SHOTS = 10
const BREATH_MS = 5000
const LEVELS = { Beginner: 0.6, Club: 1, Expert: 1.5 } as const
type Level = keyof typeof LEVELS
type Breath = "Inhale" | "Exhale" | "Pause — shoot now"
type Shot = { x: number; y: number; score: number; jerk: boolean; inPause: boolean }

function shotScore(d: number) {
  if (d > 10 * RW) return 0
  return Math.min(10.9, Math.floor((11 - d / RW) * 10) / 10)
}

function breathAt(t: number): { phase: Breath; calm: number } {
  const p = t % BREATH_MS
  if (p < 2000) return { phase: "Inhale", calm: 0 }
  if (p < 3500) return { phase: "Exhale", calm: (p - 2000) / 1500 }
  return { phase: "Pause — shoot now", calm: 1 }
}

export function AimGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointer = useRef({ x: 0, y: 0, vx: 0, vy: 0, t: 0 })
  const aim = useRef({ x: 0, y: 0 })
  const pressStart = useRef<number | null>(null)
  const phases = useRef([Math.random() * 6, Math.random() * 6, Math.random() * 6, Math.random() * 6])
  const levelRef = useRef<Level>("Club")
  const shotsRef = useRef<Shot[]>([])
  const [level, setLevel] = useState<Level>("Club")
  const [shots, setShots] = useState<Shot[]>([])
  const [breath, setBreath] = useState<Breath>("Inhale")
  const [message, setMessage] = useState("Move the sight onto the black with your mouse or finger. Press and hold to squeeze, release to fire.")
  const done = shots.length >= SHOTS

  useEffect(() => {
    let raf = 0
    let lastPhase: Breath | null = null
    const canvas = canvasRef.current!
    const dpr = window.devicePixelRatio || 1
    canvas.width = SIZE * dpr
    canvas.height = SIZE * dpr
    const ctx = canvas.getContext("2d")!
    ctx.scale(dpr, dpr)

    const frame = (now: number) => {
      const { phase, calm } = breathAt(now)
      if (phase !== lastPhase) {
        lastPhase = phase
        setBreath(phase)
      }
      const t = now / 1000
      const [a, b, c, d] = phases.current
      const amp = (5 + 20 * (1 - calm)) * LEVELS[levelRef.current]
      const wx = amp * (Math.sin(1.3 * t + a) * 0.6 + Math.sin(2.9 * t + b) * 0.3 + Math.sin(7.3 * t + c) * 0.1)
      const wy = amp * (Math.sin(1.1 * t + d) * 0.6 + Math.sin(3.4 * t + a) * 0.3 + Math.sin(6.7 * t + b) * 0.1) + amp * 0.5 * Math.sin((now / BREATH_MS) * Math.PI * 2)
      aim.current = { x: pointer.current.x + wx, y: pointer.current.y + wy }
      drawTarget(ctx, shotsRef.current, aim.current, pressStart.current !== null)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  function toLocal(e: React.PointerEvent) {
    const r = canvasRef.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * SIZE - C, y: ((e.clientY - r.top) / r.height) * SIZE - C }
  }

  function onMove(e: React.PointerEvent) {
    const p = toLocal(e)
    const now = performance.now()
    const dt = Math.max(1, now - pointer.current.t)
    pointer.current = { x: p.x, y: p.y, vx: (p.x - pointer.current.x) / dt, vy: (p.y - pointer.current.y) / dt, t: now }
  }

  function press() {
    if (done || pressStart.current !== null) return
    pressStart.current = performance.now()
  }

  function release() {
    if (pressStart.current === null || done) return
    const held = performance.now() - pressStart.current
    pressStart.current = null
    const jerk = held < 180
    const moving = Math.hypot(pointer.current.vx, pointer.current.vy) > 0.4
    let { x, y } = aim.current
    if (jerk) {
      const k = 6 + Math.random() * 8
      x -= k * 0.55
      y += k * 0.8
    }
    if (moving) {
      x += pointer.current.vx * 25
      y += pointer.current.vy * 25
    }
    const inPause = breathAt(performance.now()).phase.startsWith("Pause")
    const shot = { x, y, score: shotScore(Math.hypot(x, y)), jerk, inPause }
    shotsRef.current = [...shotsRef.current, shot]
    setShots(shotsRef.current)
    setMessage(
      jerk
        ? "Trigger jerk — you slapped it. Hold the press longer and let the shot surprise you."
        : moving
          ? "You were still moving the sight. Settle first, then squeeze."
          : !inPause
            ? "Fired while breathing — wait for the pause bar to turn teal."
            : shot.score >= 10
              ? "Clean shot: settled, in the pause, smooth squeeze."
              : "Good process. Keep the sight centred on the black.",
    )
  }

  function reset() {
    shotsRef.current = []
    setShots([])
    phases.current = phases.current.map(() => Math.random() * 6)
    setMessage("New series. Settle, breathe out halfway, squeeze in the pause.")
  }

  function chooseLevel(l: Level) {
    levelRef.current = l
    setLevel(l)
    reset()
  }

  const total = shots.reduce((a, s) => a + s.score, 0)
  const pauseShots = shots.filter((s) => s.inPause).length
  const jerks = shots.filter((s) => s.jerk).length
  const group = done ? DIAGNOSIS[diagnoseGroup(shots, RW)] : null

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="flex flex-col gap-3">
        <div role="radiogroup" aria-label="Difficulty" className="flex w-fit gap-1 rounded-lg border bg-card p-1">
          {(Object.keys(LEVELS) as Level[]).map((l) => (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={level === l}
              onClick={() => chooseLevel(l)}
              className="rounded-md px-3 py-1.5 text-sm font-semibold text-muted-foreground aria-checked:bg-primary aria-checked:text-primary-foreground"
            >
              {l}
            </button>
          ))}
        </div>
        <canvas
          ref={canvasRef}
          tabIndex={0}
          aria-label="Shooting target. Move the pointer to aim, press and hold then release to fire. Space bar also fires."
          onPointerMove={onMove}
          onPointerDown={(e) => {
            onMove(e)
            press()
          }}
          onPointerUp={release}
          onPointerLeave={() => (pressStart.current = null)}
          onKeyDown={(e) => {
            if (e.code === "Space") {
              e.preventDefault()
              press()
            }
          }}
          onKeyUp={(e) => e.code === "Space" && release()}
          className="aspect-square w-full max-w-[360px] cursor-crosshair touch-none rounded-xl border bg-ink outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="flex max-w-[360px] flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider">
            <span className="text-muted-foreground">Breath</span>
            <span className={breath.startsWith("Pause") ? "text-primary" : "text-gold"} aria-live="polite">
              {breath}
            </span>
          </div>
          <div className="flex h-2 gap-1" aria-hidden="true">
            <span className={`flex-[2] rounded-full ${breath === "Inhale" ? "bg-gold" : "bg-secondary"}`} />
            <span className={`flex-[1.5] rounded-full ${breath === "Exhale" ? "bg-gold" : "bg-secondary"}`} />
            <span className={`flex-[1.5] rounded-full ${breath.startsWith("Pause") ? "bg-primary" : "bg-secondary"}`} />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2">
          <Box label="Series" value={total.toFixed(1)} sub={`${shots.length}/${SHOTS} shots`} />
          <Box label="In breath pause" value={`${pauseShots}/${shots.length}`} sub="shots" />
          <Box label="Trigger jerks" value={String(jerks)} sub={jerks ? "slapped" : "smooth"} bad={jerks > 0} />
        </div>
        <p className="rounded-lg border bg-card p-3 text-sm leading-relaxed" aria-live="polite">
          {message}
        </p>
        <ol className="flex flex-wrap gap-1.5" aria-label="Shot scores">
          {shots.map((s, i) => (
            <li key={i} className={`rounded-md px-2 py-1 font-heading text-sm font-bold tabular-nums ${s.score >= 10 ? "bg-primary/15 text-primary" : s.score >= 9 ? "bg-secondary" : "bg-destructive/15 text-destructive"}`}>
              {s.score.toFixed(1)}
            </li>
          ))}
        </ol>
        {group && (
          <div className="flex flex-col gap-2 rounded-xl border border-primary/30 bg-primary/5 p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">Your group says</p>
            <p className="font-heading text-lg font-bold">{group.title}</p>
            <p className="text-sm leading-relaxed text-muted-foreground">{group.cause}</p>
            <p className="text-sm leading-relaxed">{group.fix}</p>
            <p className="text-sm text-muted-foreground">
              Series {total.toFixed(1)} × 6 = <span className="font-semibold text-foreground">{(total * 6).toFixed(1)}</span> projected match score.
            </p>
          </div>
        )}
        <button type="button" onClick={reset} className="flex w-fit items-center gap-2 rounded-md border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary">
          <RotateCcw className="size-4" aria-hidden="true" /> {done ? "Shoot another series" : "Restart series"}
        </button>
      </div>
    </div>
  )
}

function Box({ label, value, sub, bad }: { label: string; value: string; sub: string; bad?: boolean }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`font-heading text-2xl font-bold tabular-nums ${bad ? "text-destructive" : ""}`}>{value}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
    </div>
  )
}

function drawTarget(ctx: CanvasRenderingContext2D, shots: Shot[], aim: { x: number; y: number }, squeezing: boolean) {
  ctx.clearRect(0, 0, SIZE, SIZE)
  ctx.fillStyle = "#e9edf2"
  ctx.beginPath()
  ctx.arc(C, C, 10 * RW + 8, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = "#0a0e14"
  ctx.beginPath()
  ctx.arc(C, C, 7 * RW, 0, Math.PI * 2)
  ctx.fill()
  ctx.lineWidth = 1
  for (let k = 1; k <= 10; k++) {
    const r = (11 - k) * RW
    ctx.strokeStyle = r <= 7 * RW ? "rgba(233,237,242,0.7)" : "rgba(10,14,20,0.6)"
    ctx.beginPath()
    ctx.arc(C, C, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = "#e9edf2"
  ctx.beginPath()
  ctx.arc(C, C, 2, 0, Math.PI * 2)
  ctx.fill()

  shots.forEach((s, i) => {
    ctx.fillStyle = i === shots.length - 1 ? "#facc15" : "#2dd4bf"
    ctx.strokeStyle = "#0a0e14"
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(C + s.x, C + s.y, 5.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  })

  ctx.strokeStyle = squeezing ? "#facc15" : "#2dd4bf"
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(C + aim.x, C + aim.y, 20, 0, Math.PI * 2)
  ctx.moveTo(C + aim.x - 30, C + aim.y)
  ctx.lineTo(C + aim.x - 10, C + aim.y)
  ctx.moveTo(C + aim.x + 10, C + aim.y)
  ctx.lineTo(C + aim.x + 30, C + aim.y)
  ctx.moveTo(C + aim.x, C + aim.y - 30)
  ctx.lineTo(C + aim.x, C + aim.y - 10)
  ctx.moveTo(C + aim.x, C + aim.y + 10)
  ctx.lineTo(C + aim.x, C + aim.y + 30)
  ctx.stroke()
}
