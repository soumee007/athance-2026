import type { Metadata } from "next"
import { PoseCoach } from "@/components/coach/pose-coach"

export const metadata: Metadata = {
  title: "AI posture & hold coach",
  description: "On-device camera coach that measures head sway, shoulder tilt and hold stability for standing rifle shooters.",
}

export default function CoachPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <header className="flex max-w-3xl flex-col gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-primary">Dry-fire training aid</span>
        <h1 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">AI posture & hold coach</h1>
        <p className="leading-relaxed text-muted-foreground text-pretty">
          Stand side-on to your camera in your shooting position. The coach tracks your head, shoulders and hips and measures
          how still your hold is. Video never leaves your device — pose detection runs in the browser.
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
