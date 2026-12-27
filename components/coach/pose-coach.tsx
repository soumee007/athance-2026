"use client"

import { useEffect, useRef, useState } from "react"
import type { PoseLandmarker } from "@mediapipe/tasks-vision"
import { Camera, Square } from "lucide-react"

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm"
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"
const WINDOW_MS = 2000
const OK_COLOR = "#2dd4bf"
const BAD_COLOR = "#f43f5e"

type Pt = { x: number; y: number; visibility?: number }
type Mode = "rifle" | "pistol"
type Phase = "idle" | "loading" | "running" | "error"
type Issue = { id: string; joints: number[]; label: string; title: string; body: string }
type Metrics = { sway: number; tilt: number; lean: number; hold: number; bestHold: number; score: number; goodPct: number }

const NOSE = 0, L_EYE = 2, R_EYE = 5
const L_SH = 11, R_SH = 12, L_EL = 13, R_EL = 14, L_WR = 15, R_WR = 16
const L_HIP = 23, R_HIP = 24, L_KN = 25, R_KN = 26, L_AN = 27, R_AN = 28
const JOINTS = [NOSE, L_SH, R_SH, L_EL, R_EL, L_WR, R_WR, L_HIP, R_HIP, L_KN, R_KN, L_AN, R_AN]
const LINKS: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [24, 26], [25, 27], [26, 28],
]

const seen = (p: Pt) => (p.visibility ?? 1) > 0.5
const levelDeg = (a: Pt, b: Pt) => {
  const deg = Math.abs((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI)
  return Math.min(deg, 180 - deg)
}
const angleAt = (a: Pt, b: Pt, c: Pt) => {
  const v1 = Math.atan2(a.y - b.y, a.x - b.x)
  const v2 = Math.atan2(c.y - b.y, c.x - b.x)
  const d = Math.abs(((v1 - v2) * 180) / Math.PI)
  return d > 180 ? 360 - d : d
}

export function PoseCoach() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const landmarkerRef = useRef<PoseLandmarker | null>(null)
  const rafRef = useRef<number>(0)
  const streamRef = useRef<MediaStream | null>(null)
  const historyRef = useRef<{ t: number; x: number; y: number }[]>([])
  const holdStartRef = useRef<number | null>(null)
  const bestHoldRef = useRef(0)
  const framesRef = useRef({ good: 0, total: 0 })
  const modeRef = useRef<Mode>("rifle")
  const [mode, setMode] = useState<Mode>("rifle")
  const [phase, setPhase] = useState<Phase>("idle")
  const [error, setError] = useState("")
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [issues, setIssues] = useState<Issue[]>([])
  const [visible, setVisible] = useState(false)

  useEffect(() => () => stop(), [])

  function chooseMode(m: Mode) {
    modeRef.current = m
    setMode(m)
    framesRef.current = { good: 0, total: 0 }
  }

  async function start() {
    setPhase("loading")
    setError("")
    try {
      if (!landmarkerRef.current) {
        const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision")
        const fileset = await FilesetResolver.forVisionTasks(WASM)
        landmarkerRef.current = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL, delegate: "GPU" },
          runningMode: "VIDEO",
          numPoses: 1,
        })
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 960, height: 540, facingMode: "user" }, audio: false })
      streamRef.current = stream
      const video = videoRef.current!
      video.srcObject = stream
      await video.play()
      historyRef.current = []
      holdStartRef.current = null
      framesRef.current = { good: 0, total: 0 }
      setPhase("running")
      loop()
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      setError(msg.includes("Permission") || msg.includes("NotAllowed") ? "Camera permission was denied. Allow camera access and try again." : `Could not start the camera check: ${msg}`)
      setPhase("error")
      stop(false)
    }
  }

  function stop(resetPhase = true) {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (resetPhase) setPhase((p) => (p === "running" ? "idle" : p))
  }

  function loop() {
    const video = videoRef.current
    const canvas = canvasRef.current
    const lm = landmarkerRef.current
    if (!video || !canvas || !lm || !streamRef.current) return
    const now = performance.now()
    if (video.readyState >= 2) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext("2d")!
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const res = lm.detectForVideo(video, now)
      const pts = res.landmarks[0] as Pt[] | undefined
      if (pts) {
        setVisible(true)
        const found = compute(pts, now)
        draw(ctx, pts, canvas.width, canvas.height, found)
      } else {
        setVisible(false)
        holdStartRef.current = null
      }
    }
    rafRef.current = requestAnimationFrame(loop)
  }

  function draw(ctx: CanvasRenderingContext2D, pts: Pt[], w: number, h: number, found: Issue[]) {
    const bad = new Set(found.flatMap((i) => i.joints))
    ctx.lineWidth = 4
    for (const [a, b] of LINKS) {
      if (!seen(pts[a]) || !seen(pts[b])) continue
      ctx.strokeStyle = bad.has(a) || bad.has(b) ? `${BAD_COLOR}aa` : `${OK_COLOR}cc`
      ctx.beginPath()
      ctx.moveTo(pts[a].x * w, pts[a].y * h)
      ctx.lineTo(pts[b].x * w, pts[b].y * h)
      ctx.stroke()
    }
    const pulse = 3 * Math.sin(performance.now() / 160)
    for (const j of JOINTS) {
      const p = pts[j]
      if (!seen(p)) continue
      const isBad = bad.has(j)
      ctx.fillStyle = isBad ? BAD_COLOR : OK_COLOR
      ctx.beginPath()
      ctx.arc(p.x * w, p.y * h, isBad ? 9 : 6, 0, Math.PI * 2)
      ctx.fill()
      if (isBad) {
        ctx.strokeStyle = BAD_COLOR
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(p.x * w, p.y * h, 16 + pulse, 0, Math.PI * 2)
        ctx.stroke()
        ctx.lineWidth = 4
      }
    }
    // Canvas is mirrored with CSS, so flip text back before drawing labels.
    ctx.save()
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
    ctx.font = "600 15px Inter, system-ui, sans-serif"
    for (const issue of found) {
      const p = pts[issue.joints[0]]
      if (!seen(p)) continue
      const x = w - p.x * w + 22
      const y = p.y * h - 14
      const tw = ctx.measureText(issue.label).width
      ctx.fillStyle = "rgba(7,10,15,0.85)"
      ctx.fillRect(x - 6, y - 16, tw + 12, 24)
      ctx.fillStyle = BAD_COLOR
      ctx.fillText(issue.label, x, y)
    }
    ctx.restore()
  }

  function compute(pts: Pt[], now: number): Issue[] {
    const shoulderW = Math.hypot(pts[L_SH].x - pts[R_SH].x, pts[L_SH].y - pts[R_SH].y) || 0.1
    const torso = Math.hypot((pts[L_SH].x + pts[R_SH].x) / 2 - (pts[L_HIP].x + pts[R_HIP].x) / 2, (pts[L_SH].y + pts[R_SH].y) / 2 - (pts[L_HIP].y + pts[R_HIP].y) / 2) || 0.2
    const scale = Math.max(shoulderW, torso * 0.5)

    const hist = historyRef.current
    hist.push({ t: now, x: pts[NOSE].x / scale, y: pts[NOSE].y / scale })
    while (hist.length && now - hist[0].t > WINDOW_MS) hist.shift()
    const mx = hist.reduce((a, p) => a + p.x, 0) / hist.length
    const my = hist.reduce((a, p) => a + p.y, 0) / hist.length
    // Sway = RMS distance of the head from its own average position, as % of body scale.
    const sway = Math.sqrt(hist.reduce((a, p) => a + (p.x - mx) ** 2 + (p.y - my) ** 2, 0) / hist.length) * 100

    const tilt = levelDeg(pts[L_SH], pts[R_SH])
    const shMid = (pts[L_SH].x + pts[R_SH].x) / 2
    const hipMid = (pts[L_HIP].x + pts[R_HIP].x) / 2
    const lean = ((shMid - hipMid) / torso) * 100

    const found: Issue[] = []
    if (sway >= 2.5)
      found.push({ id: "sway", joints: [NOSE], label: "Head moving", title: "Too much movement", body: "Breathe out halfway, pause, and let the body settle before you start the aim." })
    if (seen(pts[L_EYE]) && seen(pts[R_EYE]) && levelDeg(pts[L_EYE], pts[R_EYE]) > 14)
      found.push({ id: "head", joints: [NOSE], label: "Head tilted", title: "Head tilted too far", body: "Bring the head more upright so the eye looks straight through the sight, not from the corner." })
    if (tilt >= 8)
      found.push({ id: "shoulders", joints: [L_SH, R_SH], label: "Level shoulders", title: "Shoulders not level", body: "Drop the raised shoulder. Let the arms hang from relaxed shoulders instead of lifting them." })
    if (seen(pts[L_HIP]) && seen(pts[R_HIP]) && levelDeg(pts[L_HIP], pts[R_HIP]) > 7)
      found.push({ id: "hips", joints: [L_HIP, R_HIP], label: "Hips uneven", title: "Weight on one leg", body: "Spread the weight evenly over both feet so the hips sit level." })
    if (Math.abs(lean) >= (modeRef.current === "rifle" ? 28 : 18))
      found.push({ id: "lean", joints: [L_SH, R_SH, L_HIP, R_HIP], label: "Over-leaning", title: "Upper body leaning too much", body: "Stack the shoulders over the hips. Lean only enough to balance the gun's weight." })
    if (seen(pts[L_AN]) && seen(pts[R_AN])) {
      const feet = Math.abs(pts[L_AN].x - pts[R_AN].x) / shoulderW
      if (feet < 0.7) found.push({ id: "feet-narrow", joints: [L_AN, R_AN], label: "Widen stance", title: "Feet too close", body: "Set the feet about shoulder-width apart for a stable base." })
      else if (feet > 1.9) found.push({ id: "feet-wide", joints: [L_AN, R_AN], label: "Stance too wide", title: "Feet too wide", body: "Bring the feet in to roughly shoulder width; a wide stance tenses the legs." })
    }
    for (const [hip, knee, ankle] of [[L_HIP, L_KN, L_AN], [R_HIP, R_KN, R_AN]] as const) {
      if (seen(pts[hip]) && seen(pts[knee]) && seen(pts[ankle]) && angleAt(pts[hip], pts[knee], pts[ankle]) < 160) {
        found.push({ id: `knee-${knee}`, joints: [knee], label: "Knee bent", title: "Knee bent", body: "Keep the legs straight but not locked hard — soft, upright knees." })
        break
      }
    }
    if (modeRef.current === "pistol") {
      const right = pts[R_WR].y < pts[L_WR].y
      const [sh, el, wr] = right ? [R_SH, R_EL, R_WR] : [L_SH, L_EL, L_WR]
      if (seen(pts[sh]) && seen(pts[el]) && seen(pts[wr])) {
        if (angleAt(pts[sh], pts[el], pts[wr]) < 160)
          found.push({ id: "elbow", joints: [el, wr], label: "Straighten arm", title: "Shooting arm bent", body: "Extend the arm fully and lock the wrist so the pistol moves as one unit with the arm." })
        if (Math.abs(pts[wr].y - pts[sh].y) / scale > 0.35)
          found.push({ id: "arm-height", joints: [wr], label: "Arm at eye line", title: "Arm not at shoulder height", body: "Raise the arm to shoulder level and bring the sight to the eye, not the head down to the sight." })
      }
    }

    const steady = sway < 1.2 && hist.length > 15
    if (steady) holdStartRef.current ??= now
    else holdStartRef.current = null
    const hold = holdStartRef.current ? (now - holdStartRef.current) / 1000 : 0
    bestHoldRef.current = Math.max(bestHoldRef.current, hold)

    framesRef.current.total += 1
    if (!found.length) framesRef.current.good += 1
    const goodPct = Math.round((framesRef.current.good / framesRef.current.total) * 100)

    const score = Math.max(0, Math.min(100, Math.round(100 - sway * 18 - found.length * 9)))
    setMetrics({ sway, tilt, lean, hold, bestHold: bestHoldRef.current, score, goodPct })
    setIssues((prev) => (prev.map((i) => i.id).join() === found.map((i) => i.id).join() ? prev : found))
    return found
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="flex flex-col gap-3 lg:col-span-2">
        <div role="radiogroup" aria-label="Discipline" className="flex w-fit gap-1 rounded-lg border bg-card p-1">
          {(["rifle", "pistol"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => chooseMode(m)}
              className="rounded-md px-4 py-1.5 text-sm font-semibold capitalize text-muted-foreground aria-checked:bg-primary aria-checked:text-primary-foreground"
            >
              {m === "rifle" ? "Air Rifle standing" : "Air Pistol"}
            </button>
          ))}
        </div>
        <div className="relative aspect-video overflow-hidden rounded-xl border bg-ink">
          <video ref={videoRef} playsInline muted className="absolute inset-0 size-full -scale-x-100 object-cover" aria-label="Your camera feed" />
          <canvas ref={canvasRef} className="absolute inset-0 size-full -scale-x-100 object-cover" aria-hidden="true" />
          {phase !== "running" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-ink-foreground">
              <p className="max-w-sm text-sm leading-relaxed opacity-80">
                {phase === "loading" ? "Loading pose model and camera…" : phase === "error" ? error : "Place the camera at chest height, 2–3 m away, so your whole body from head to feet is visible."}
              </p>
              <button
                type="button"
                onClick={start}
                disabled={phase === "loading"}
                className="flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-60"
              >
                <Camera className="size-4" aria-hidden="true" />
                {phase === "loading" ? "Starting…" : "Start camera"}
              </button>
            </div>
          )}
          {phase === "running" && !visible && (
            <p className="absolute inset-x-0 top-3 mx-auto w-fit rounded bg-background/90 px-3 py-1 text-xs font-medium">Step back — no body detected</p>
          )}
          {phase === "running" && visible && (
            <p className="absolute left-3 top-3 flex items-center gap-2 rounded bg-background/85 px-2.5 py-1 text-xs font-semibold">
              <span className={`size-2 rounded-full ${issues.length ? "bg-destructive" : "bg-primary"}`} aria-hidden="true" />
              {issues.length ? `${issues.length} posture fault${issues.length > 1 ? "s" : ""} — follow the red dots` : "Good position"}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-primary" aria-hidden="true" /> Joint in good position</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-destructive" aria-hidden="true" /> Red dot = fix this joint</span>
          {phase === "running" && (
            <button type="button" onClick={() => stop()} className="ml-auto flex items-center gap-2 rounded-md border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-secondary">
              <Square className="size-4" aria-hidden="true" /> Stop camera
            </button>
          )}
        </div>
      </div>

      <aside className="flex flex-col gap-3" aria-live="polite">
        <div className="flex items-center justify-between rounded-xl border bg-card p-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Form score</p>
            <p className="font-heading text-5xl font-bold tabular-nums">{metrics ? metrics.score : "—"}</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Steady hold</p>
            <p className="font-heading text-2xl font-bold tabular-nums">{metrics ? `${metrics.hold.toFixed(1)}s` : "—"}</p>
            <p className="text-xs text-muted-foreground tabular-nums">best {metrics ? metrics.bestHold.toFixed(1) : "0.0"}s</p>
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-2">
          <Metric label="Head sway" value={metrics ? `${metrics.sway.toFixed(1)}%` : "—"} ok={metrics ? metrics.sway < 1.2 : null} />
          <Metric label="Shoulder tilt" value={metrics ? `${metrics.tilt.toFixed(0)}°` : "—"} ok={metrics ? metrics.tilt < 8 : null} />
          <Metric label="Clean frames" value={metrics ? `${metrics.goodPct}%` : "—"} ok={metrics ? metrics.goodPct >= 70 : null} />
        </dl>
        <ul className="flex flex-col gap-2">
          {phase !== "running" || !metrics ? (
            <li className="rounded-lg border bg-card p-3">
              <p className="text-sm font-semibold">Waiting for you</p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                Start the camera and take your shooting position. Joints turn red the moment your body position goes wrong.
              </p>
            </li>
          ) : issues.length ? (
            issues.map((f) => (
              <li key={f.id} className="rounded-lg border border-destructive/40 bg-destructive/10 p-3">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <span className="size-2 rounded-full bg-destructive" aria-hidden="true" />
                  {f.title}
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
              </li>
            ))
          ) : (
            <li className="rounded-lg border border-primary/40 bg-primary/10 p-3">
              <p className="text-sm font-semibold">Position looks good</p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                {metrics.sway < 1.2 ? "Steady too — this is the window to squeeze. Stretch the hold to 6–8 seconds." : "Now quiet the hold: breathe out halfway and pause."}
              </p>
            </li>
          )}
        </ul>
      </aside>
    </div>
  )
}

function Metric({ label, value, ok }: { label: string; value: string; ok: boolean | null }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 flex items-center gap-1.5 font-heading text-lg font-bold tabular-nums">
        {ok !== null && <span className={`size-2 rounded-full ${ok ? "bg-primary" : "bg-destructive"}`} aria-label={ok ? "within range" : "needs attention"} />}
        {value}
      </dd>
    </div>
  )
}
