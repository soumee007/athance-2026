export type GroupKey =
  | "center"
  | "wide"
  | "high"
  | "low"
  | "left"
  | "right"
  | "high-left"
  | "high-right"
  | "low-left"
  | "low-right"

export const DIAGNOSIS: Record<GroupKey, { title: string; cause: string; fix: string }> = {
  center: {
    title: "Tight and centred",
    cause: "Hold, breathing and trigger are working together.",
    fix: "Keep the routine identical for every shot. Now work on making the group even smaller with longer steady holds.",
  },
  wide: {
    title: "Shots spread all over",
    cause: "The hold changes from shot to shot — usually breathing at a different point or a position that isn't repeated.",
    fix: "Use one breathing pattern: breathe out halfway, pause, then aim. Mark your foot positions so the stance is the same every time.",
  },
  high: {
    title: "Group is high",
    cause: "Firing while still breathing in, or the head rising off the cheek-piece / sight.",
    fix: "Only press the trigger in the natural pause after a half exhale. Keep the head resting the same way on every shot.",
  },
  low: {
    title: "Group is low",
    cause: "Anticipating the shot — pushing the gun down or dropping the head just before it fires.",
    fix: "Do dry-fire drills and let the shot surprise you. Follow through: keep aiming for one second after the shot breaks.",
  },
  left: {
    title: "Group is left",
    cause: "Too much finger on the trigger pulls the muzzle sideways (for a right-hander).",
    fix: "Place the trigger on the first pad of the finger and press straight back.",
  },
  right: {
    title: "Group is right",
    cause: "Too little finger on the trigger pushes the muzzle (for a right-hander), or the grip is too tight.",
    fix: "Move the finger slightly deeper on the trigger and relax the grip pressure.",
  },
  "high-left": {
    title: "Group is high and left",
    cause: "Heeling — pushing the heel of the hand before the shot — or breathing in during the press.",
    fix: "Keep the grip pressure constant through the shot and press only in the breathing pause.",
  },
  "high-right": {
    title: "Group is high and right",
    cause: "Breaking the wrist upward or anticipating with the thumb.",
    fix: "Lock the wrist and keep the thumb relaxed; dry-fire with a coin on the barrel to feel stillness.",
  },
  "low-left": {
    title: "Group is low and left",
    cause: "Classic trigger jerk — slapping the trigger instead of squeezing it (right-hander).",
    fix: "Squeeze slowly and continuously so you don't know exactly when it fires. Slow dry-fire, 20 per day.",
  },
  "low-right": {
    title: "Group is low and right",
    cause: "Tightening the whole hand as the shot goes (milking the grip).",
    fix: "Isolate the trigger finger: the rest of the hand holds with the same pressure before, during and after the shot.",
  },
}

export function diagnoseGroup(shots: { x: number; y: number }[], ringWidth: number): GroupKey {
  if (!shots.length) return "center"
  const mx = shots.reduce((a, s) => a + s.x, 0) / shots.length
  const my = shots.reduce((a, s) => a + s.y, 0) / shots.length
  const spread = Math.sqrt(shots.reduce((a, s) => a + (s.x - mx) ** 2 + (s.y - my) ** 2, 0) / shots.length) / ringWidth
  if (spread > 2.6) return "wide"
  const dx = mx / ringWidth
  const dy = my / ringWidth
  if (Math.hypot(dx, dy) < 1) return "center"
  const v = dy < -0.6 ? "high" : dy > 0.6 ? "low" : ""
  const h = dx < -0.6 ? "left" : dx > 0.6 ? "right" : ""
  return ((v && h ? `${v}-${h}` : v || h) || "center") as GroupKey
}
