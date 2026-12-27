import type { Metadata } from "next"
import { PoseCoach } from "@/components/coach/pose-coach"

export const metadata: Metadata = {
  title: "Posture check — red-dot body scan",
  description: "On-device camera check that marks wrong joints with red dots: head, shoulders, hips, knees, stance and pistol arm, plus hold stability.",
}

export default function CoachPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <header className="flex max-w-3xl flex-col gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-primary">Dry-fire training aid</span>
        <h1 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
          Posture check <span className="text-brand-gradient">red-dot body scan</span>
        </h1>
        <p className="leading-relaxed text-muted-foreground text-pretty">
          Face the camera in your shooting position. Every joint is tracked live: teal means it&apos;s in place, a pulsing red dot
          shows exactly which part of the body is wrong and what to fix. Video never leaves your device.
        </p>
      </header>
      <PoseCoach />
      <p className="text-xs leading-relaxed text-muted-foreground">
        Use only with an unloaded rifle or a training aid, in a safe area. This tool estimates body position from a webcam and
        is not a substitute for a qualified coach.
      </p>
    </div>
  )
}
