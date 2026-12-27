"use client"

import { useEffect, useRef, useState } from "react"
import type { PoseLandmarker } from "@mediapipe/tasks-vision"
import { Camera, Square } from "lucide-react"

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm"
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"
const WINDOW_MS = 2000

type Metrics = { sway: number; tilt: number; lean: number; hold: number; bestHold: number; score: number }
type Phase = "idle" | "loading" | "running" | "error"

const NOSE = 0
const L_SH = 11
const R_SH = 12
const L_HIP = 23
const R_HIP = 24
const LINKS: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [24, 26], [25, 27], [26, 28],
]

export function PoseCoach() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const landmarkerRef = useRef<PoseLandmarker | null>(null)
  const rafRef = useRef<number>(0)
  const streamRef = useRef<MediaStream | null>(null)
  const historyRef = useRef<{ t: number; x: number; y: number }[]>([])
  const holdStartRef = useRef<number | null>(null)
  const bestHoldRef = useRef(0)
  const [phase, setPhase] = useState<Phase>("idle")
  const [error, setError] = useState("")
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => () => stop(), [])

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
      setPhase("running")
      loop()
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      setError(msg.includes("Permission") || msg.includes("NotAllowed") ? "Camera permission was denied. Allow camera access and try again." : `Could not start the coach: ${msg}`)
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
      const pts = res.landmarks[0]
      if (pts) {
        setVisible(true)
        draw(ctx, pts, canvas.width, canvas.height)
        compute(pts, now)
      } else {
        setVisible(false)
        holdStartRef.current = null
      }
    }
    rafRef.current = requestAnimationFrame(loop)
  }

  function draw(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[], w: number, h: number) {
    const css = getComputedStyle(document.documentElement)
    ctx.lineWidth = 4
    ctx.strokeStyle = css.getPropertyValue("--primary").trim() || "#2563eb"
    for (const [a, b] of LINKS) {
      ctx.beginPath()
      ctx.moveTo(pts[a].x * w, pts[a].y * h)
      ctx.lineTo(pts[b].x * w, pts[b].y * h)
      ctx.stroke()
    }
    ctx.fillStyle = css.getPropertyValue("--gold").trim() || "#eab308"
    ctx.beginPath()
    ctx.arc(pts[NOSE].x * w, pts[NOSE].y * h, 8, 0, Math.PI * 2)
    ctx.fill()
  }

  function compute(pts: { x: number; y: number }[], now: number) {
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

    const tilt = (Math.atan2(pts[R_SH].y - pts[L_SH].y, pts[R_SH].x - pts[L_SH].x) * 180) / Math.PI
    const tiltNorm = Math.abs(((tilt + 90) % 180) - 90)
    const shMid = (pts[L_SH].x + pts[R_SH].x) / 2
    const hipMid = (pts[L_HIP].x + pts[R_HIP].x) / 2
    const lean = ((shMid - hipMid) / torso) * 100

    const steady = sway < 1.2 && hist.length > 15
    if (steady) holdStartRef.current ??= now
    else holdStartRef.current = null
    const hold = holdStartRef.current ? (now - holdStartRef.current) / 1000 : 0
    bestHoldRef.current = Math.max(bestHoldRef.current, hold)

    const score = Math.max(0, Math.min(100, Math.round(100 - sway * 22 - Math.max(0, tiltNorm - 4) * 2 - Math.max(0, Math.abs(lean) - 12) * 0.8)))
    setMetrics({ sway, tilt: tiltNorm, lean, hold, bestHold: bestHoldRef.current, score })
  }

  const feedback = metrics ? buildFeedback(metrics) : []

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="flex flex-col gap-3 lg:col-span-2">
        <div className="relative aspect-video overflow-hidden rounded-xl bg-ink">
          <video ref={videoRef} playsInline muted className="absolute inset-0 size-full -scale-x-100 object-cover" aria-label="Your camera feed" />
          <canvas ref={canvasRef} className="absolute inset-0 size-full -scale-x-100 object-cover" aria-hidden="true" />
          {phase !== "running" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-ink-foreground">
              <p className="max-w-sm text-sm leading-relaxed opacity-80">
                {phase === "loading" ? "Loading pose model and camera…" : phase === "error" ? error : "Place the camera at chest height, 2–3 m away, so your whole upper body and hips are visible."}
              </p>
              <button
                type="button"
                onClick={start}
                disabled={phase === "loading"}
                className="flex items-center gap-2 rounded-md bg-gold px-5 py-2.5 text-sm font-bold text-gold-foreground disabled:opacity-60"
              >
                <Camera className="size-4" aria-hidden="true" />
                {phase === "loading" ? "Starting…" : "Start camera"}
              </button>
            </div>
          )}
          {phase === "running" && !visible && (
            <p className="absolute inset-x-0 top-3 mx-auto w-fit rounded bg-background/90 px-3 py-1 text-xs font-medium">Step back — no body detected</p>
          )}
        </div>
        {phase === "running" && (
          <button type="button" onClick={() => stop()} className="flex w-fit items-center gap-2 rounded-md border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary">
            <Square className="size-4" aria-hidden="true" /> Stop camera
          </button>
        )}
      </div>

      <aside className="flex flex-col gap-3" aria-live="polite">
        <div className="flex items-center justify-between rounded-xl border bg-card p-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Stability score</p>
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
          <Metric label="Upper-body lean" value={metrics ? `${metrics.lean.toFixed(0)}%` : "—"} ok={metrics ? Math.abs(metrics.lean) < 20 : null} />
        </dl>
        <ul className="flex flex-col gap-2">
          {(feedback.length ? feedback : [{ title: "Waiting for you", body: "Start the camera and take your aiming position. Feedback updates live." }]).map((f) => (
            <li key={f.title} className="rounded-lg border bg-card p-3">
              <p className="text-sm font-semibold">{f.title}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
            </li>
          ))}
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
        {ok !== null && <span className={`size-2 rounded-full ${ok ? "bg-primary" : "bg-gold"}`} aria-label={ok ? "within range" : "needs attention"} />}
        {value}
      </dd>
    </div>
  )
}

function buildFeedback(m: Metrics) {
  const out: { title: string; body: string }[] = []
  if (m.sway >= 2.5) out.push({ title: "Too much movement", body: "Breathe out halfway, pause, and let the body settle before you start your aim." })
  else if (m.sway >= 1.2) out.push({ title: "Small sway", body: "Relax the shoulders and push weight evenly through both feet to quiet the hold." })
  else out.push({ title: "Hold is steady", body: "Good — this is the window to squeeze. Try to stretch this steady hold to 6–8 seconds." })
  if (m.tilt >= 8) out.push({ title: "Shoulders tilted", body: "Level the shoulders; let the support arm rest on the hip instead of lifting the shoulder." })
  if (Math.abs(m.lean) >= 20) out.push({ title: "Upper body leaning", body: "A slight backward lean is normal — but keep the hips over the feet and stack bone on bone." })
  return out
}
