type Insights = {
  avg: number
  sd: number
  best: number
  worst: number
  firstHalf: number
  secondHalf: number
  gapToFinal: number
  consistencyPercentile: number
  vsField: { series: string; athlete: number; field: number }[]
}

export function buildTips(ins: Insights, total: number) {
  const tips: { title: string; body: string }[] = []
  const fade = ins.secondHalf - ins.firstHalf

  if (fade <= -1.5) {
    tips.push({
      title: "Late-match fade",
      body: `Second half was ${Math.abs(fade).toFixed(1)} points lower than the first. Build endurance with full 60-shot sessions and plan a reset routine after shot 30.`,
    })
  } else if (fade >= 1.5) {
    tips.push({
      title: "Slow starter",
      body: `You finished ${fade.toFixed(1)} points stronger than you started. A longer sighter routine and a fixed pre-match warm-up can bring that level forward.`,
    })
  } else {
    tips.push({ title: "Even pacing", body: "Both halves were within 1.5 points of each other — your match rhythm holds up well." })
  }

  if (ins.consistencyPercentile >= 70) {
    tips.push({ title: "Very consistent", body: `Series spread of ±${ins.sd} is steadier than ${ins.consistencyPercentile}% of the field. Gains now come from raising the average, not stability.` })
  } else if (ins.best - ins.worst >= 3) {
    const worstIdx = ins.vsField.findIndex((s) => s.athlete === ins.worst)
    tips.push({
      title: `One costly series (${ins.vsField[worstIdx]?.series ?? "—"})`,
      body: `Your best and worst series differ by ${(ins.best - ins.worst).toFixed(1)} points. Matching your average in that series alone would add about ${(ins.avg - ins.worst).toFixed(1)} points.`,
    })
  }

  if (ins.gapToFinal > 0 && ins.gapToFinal <= 6) {
    tips.push({ title: "Final within reach", body: `Just ${ins.gapToFinal.toFixed(1)} points — about ${(ins.gapToFinal / 60).toFixed(2)} per shot — separated you from the final.` })
  } else if (ins.gapToFinal <= 0) {
    tips.push({ title: "Final-level qualifier", body: `You cleared the final cut by ${Math.abs(ins.gapToFinal).toFixed(1)} points with ${total.toFixed(1)}.` })
  } else {
    const perShot = total / 60
    tips.push({ title: "Per-shot average", body: `You averaged ${perShot.toFixed(2)} per shot. Moving to ${(perShot + 0.05).toFixed(2)} adds 3 points over a match.` })
  }

  return tips
}
