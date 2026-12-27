import type { Metadata } from "next"
import { completed, getEvents } from "@/lib/results"
import { AimGame } from "@/components/train/aim-game"
import { RankCheck } from "@/components/train/rank-check"
import { TargetReader } from "@/components/train/target-reader"
import { SectionTitle } from "@/components/stat"

export const metadata: Metadata = {
  title: "Training ground — aim game, rank check & level path",
  description:
    "Free training tools for beginner shooters: a breathing and trigger aim game, a check of where your score would rank at the 69th NSCC, a target-group reader and a level path built from real national scores.",
}

export default function TrainPage() {
  const events = getEvents()
    .map((e) => ({
      slug: e.slug,
      label: `${e.label} · ${e.group}`,
      totals: completed(e.data)
        .map((q) => q.total)
        .filter((t) => t > 0)
        .sort((a, b) => b - a),
    }))
    .filter((e) => e.totals.length >= 10)

  const field = events[0].totals
  const asc = [...field].reverse()
  const pct = (p: number) => asc[Math.floor((p / 100) * (asc.length - 1))]
  const levels = [
    {
      name: "Starter",
      target: "Any score",
      focus: "Safety, a repeatable stance and a natural point of aim.",
      drills: ["Dry-fire 15 minutes a day — no pellet, just the routine", "Close eyes in position, open: the sight should still be on the target"],
    },
    {
      name: "Club shooter",
      target: `${pct(25).toFixed(1)}+`,
      focus: "Stable hold and breathing in the same rhythm every shot.",
      drills: ["Hold the aim for 8 seconds without firing, rest, repeat ×10", "Play the aim game on Beginner until 6 of 10 shots land in the pause"],
    },
    {
      name: "State level",
      target: `${pct(50).toFixed(1)}+`,
      focus: "Smooth trigger — the shot should surprise you.",
      drills: ["Coin-on-barrel dry fire: coin must not fall", "Aim game on Club with zero trigger jerks for a full series"],
    },
    {
      name: "National contender",
      target: `${pct(75).toFixed(1)}+`,
      focus: "Consistency across all six series and match routine.",
      drills: ["Shoot full 60-shot matches with time limits", "Log every series and look for the weakest one in your analytics"],
    },
    {
      name: "Top 10%",
      target: `${pct(90).toFixed(1)}+`,
      focus: "Shot-by-shot decimal scoring and mental control under pressure.",
      drills: ["Count only shots of 10.3+; restart if three in a row are lower", "Aim game on Expert — beat 102.0 in a series"],
    },
    {
      name: "Finalist",
      target: `${field[7].toFixed(1)}+`,
      focus: "Final format: elimination shots and recovery after a bad one.",
      drills: ["Practise 10 single shots with 50 seconds each, like the final", "After any shot below 10.0, run a full reset routine before the next"],
    },
  ]

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-14 px-4 py-8 md:py-12">
      <header className="flex max-w-3xl flex-col gap-3">
        <span className="text-xs font-bold uppercase tracking-widest text-primary">Training ground</span>
        <h1 className="text-4xl font-bold leading-tight tracking-tight text-balance md:text-5xl">
          From zero to <span className="text-brand-gradient">finalist</span>, one shot at a time
        </h1>
        <p className="leading-relaxed text-muted-foreground text-pretty">
          Tools for shooters starting out, built on the real 69th NSCC scores. Train breathing and trigger control in the aim
          game, see where your score ranks today, read your target, and follow a level path to the next milestone — no coach
          needed to get started.
        </p>
      </header>

      <section aria-labelledby="game-heading" className="flex flex-col gap-5">
        <SectionTitle
          id="game-heading"
          title="Aim game: breath, hold, squeeze"
          description="The sight wobbles like a real hold — most while breathing, least in the natural pause. Press and hold to squeeze, release to fire. Slapping the trigger pulls the shot low-left, just like on the range."
        />
        <AimGame />
      </section>

      <section aria-labelledby="rank-heading" className="flex flex-col gap-5">
        <SectionTitle
          id="rank-heading"
          title="Where would my score rank?"
          description="Type a practice or match score to see your place in the real national field, the gap to the final and your next milestone."
        />
        <RankCheck events={events} />
      </section>

      <section aria-labelledby="reader-heading" className="flex flex-col gap-5">
        <SectionTitle
          id="reader-heading"
          title="Read your target"
          description="Tap where most of your shots group on the paper. The group's position tells you what is going wrong."
        />
        <TargetReader />
      </section>

      <section aria-labelledby="path-heading" className="flex flex-col gap-5">
        <SectionTitle
          id="path-heading"
          title="Level path"
          description={`Score benchmarks come from ${field.length.toLocaleString("en-IN")} completed scores in ${events[0].label}. Master each level's focus before chasing the next score.`}
        />
        <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {levels.map((l, i) => (
            <li key={l.name} className="flex flex-col gap-3 rounded-xl border bg-card p-5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Level {i}</span>
                <span className="font-heading text-lg font-bold tabular-nums text-primary">{l.target}</span>
              </div>
              <h3 className="text-xl font-bold">{l.name}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{l.focus}</p>
              <ul className="flex flex-col gap-1.5 border-t pt-3">
                {l.drills.map((d) => (
                  <li key={d} className="flex gap-2 text-sm leading-relaxed">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    {d}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
