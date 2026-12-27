// Parses the extracted NRAI result PDF text into structured JSON.
// Usage: node scripts/parse-results.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"

const src = readFileSync(new URL("./source/results.txt", import.meta.url), "utf8")
const lines = src.split(/\r?\n/).map((l) => l.replace(/\s+$/, ""))

const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8 }
const QUAL_END = /^(.*?)-(\d*?)(\d{1,3}(?:\.\d)?)-(\d+)?x(VIII|VII|VI|IV|V|III|II|I|\d+|-)?-?(C|DNF|DNS|DSQ|DQB)$/
const FINAL_END = /^((?:\d{2,3}\.\d)+?)(\d\.\d)(VIII|VII|VI|IV|V|III|II|I)C$/
const HEADER_SKIP = new Set([
  "69TH NATIONAL SHOOTING CHAMPIONSHIP COMPETITIONS (RIFLE",
  "EVENTS)",
  "PUNE MAHARASHTRA",
  "27-11-2026 - 23-12-2026",
  "",
])

const tenth = (s) => Math.round(parseFloat(s) * 10)

// Split a concatenated string of 6 series scores (each 0.0–109.0, at most one decimal)
// so that the sum matches the known total (in tenths).
function splitSeries(str, targetTenths, count = 6) {
  const results = []
  function rec(i, acc, sum) {
    if (results.length) return
    if (acc.length === count) {
      if (i === str.length && sum === targetTenths) results.push([...acc])
      return
    }
    for (let len = 1; len <= 5 && i + len <= str.length; len++) {
      const tok = str.slice(i, i + len)
      if (!/^\d{1,3}(\.\d)?$/.test(tok)) continue
      if (tok.length > 1 && tok.startsWith("0") && !tok.startsWith("0.")) continue
      const next = str[i + len]
      if (next === ".") continue
      const v = tenth(tok)
      if (v > 1090) continue
      acc.push(v)
      rec(i + len, acc, sum + v)
      acc.pop()
    }
  }
  rec(0, [], 0)
  return results[0] ?? null
}

const events = new Map()
let currentEvent = null
let kind = null
let buffer = [] // pending raw records (before their page header)
let pending = [] // raw lines of current record
let finalLines = []
const stateCodes = new Set()

function eventFor(code, title) {
  if (!events.has(code)) events.set(code, { code, title, qualification: [], finals: [] })
  return events.get(code)
}

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim()
  if (line === "QUALIFICATION RESULT" || line === "RESULT OF FINALISTS") {
    kind = line === "QUALIFICATION RESULT" ? "qual" : "final"
    const title = lines[i + 1].trim()
    const code = title.match(/^\(([^)]+)\)/)[1]
    currentEvent = eventFor(code, title.replace(/^\([^)]+\)\s*/, ""))
    i++
    continue
  }
  if (/^Page \d+ of \d+$/.test(line)) {
    for (const rec of buffer) {
      if (rec.type === "qual") currentEvent.qualification.push(rec)
      else currentEvent.finals.push(rec)
    }
    buffer = []
    pending = []
    continue
  }
  if (HEADER_SKIP.has(line) || line.startsWith("Total Competitors") || line.startsWith("SrNo") ||
      line === "Series" || line.startsWith("PenaltyTotal") || line.startsWith("No.Athlete") ||
      line === "Comp" || line.startsWith("1st Comp") || line.startsWith("Stage2nd") || line.startsWith("ShotRank") ||
      line === "Tie") {
    continue
  }

  // Finals record terminator
  const fm = line.match(FINAL_END)
  if (fm && pending.length) {
    pending.push(line)
    buffer.push({ type: "final", raw: pending })
    pending = []
    continue
  }
  const qm = line.match(QUAL_END)
  if (qm) {
    pending.push(line)
    buffer.push({ type: "qual", raw: pending, m: qm })
    pending = []
    continue
  }
  pending.push(line)
}

// First pass: collect state codes from data lines that begin with the state
for (const ev of events.values()) {
  for (const r of ev.qualification) {
    const prefixLines = r.raw.slice(0, -1)
    const pre = r.m[1].match(/^([A-Z][A-Z.&]*?)(?=\d)/)
    if (prefixLines.length > 0 && pre && !/^\d/.test(r.m[1])) {
      // only trust if the data line itself is just state+numbers
      stateCodes.add(pre[1])
    }
  }
}
const statesByLength = [...stateCodes].sort((a, b) => b.length - a.length)

function parseHead(textLines, expectedSr) {
  // textLines: name lines (first starts with sr+comp)
  let id = null
  const nameParts = []
  for (const l of textLines) {
    const idm = l.match(/^\((SHF\d+)\)$/)
    if (idm) id = idm[1]
    else nameParts.push(l.trim())
  }
  let first = nameParts.shift() ?? ""
  const srStr = String(expectedSr)
  let sr = expectedSr
  if (first.startsWith(srStr)) first = first.slice(srStr.length)
  else {
    const m = first.match(/^(\d+)/)
    sr = m ? Number(m[1]) : expectedSr
  }
  const compM = first.match(/^(\d+)/)
  const comp = compM ? compM[1] : ""
  first = first.slice(comp.length)
  const name = [first, ...nameParts].join(" ").replace(/\s+/g, " ").trim()
  return { sr, comp, id, name }
}

function splitStateFromName(name) {
  for (const s of statesByLength) {
    if (name.endsWith(s) && name.length > s.length) {
      return { name: name.slice(0, -s.length).trim(), state: s }
    }
  }
  return { name, state: "" }
}

const out = []
for (const ev of events.values()) {
  const qual = []
  let expectedSr = 1
  for (const r of ev.qualification) {
    const [, beforeTotal, pen, total, inner, rankRaw, status] = r.m
    // beforeTotal = [STATE or NAMESTATE] + series digits
    const lead = beforeTotal.match(/^(.*?[A-Z.)\s])(?=[\d])/) // up to first digit after letters
    let prefix = ""
    let seriesStr = beforeTotal
    const nameLines = r.raw.slice(0, -1)
    let headLines = nameLines
    if (lead) {
      prefix = lead[1]
      seriesStr = beforeTotal.slice(prefix.length)
    }
    if (nameLines.length === 0) {
      // the whole record is on one line: sr+comp+NAME+STATE+series
      headLines = [prefix]
      prefix = ""
    }
    const head = parseHead(headLines, expectedSr)
    let state = prefix.trim()
    let name = head.name
    if (!state || !stateCodes.has(state)) {
      if (state) name = `${name} ${state}`.trim()
      const split = splitStateFromName(name.replace(/\s+$/, ""))
      name = split.name
      state = split.state
    }
    const totalT = tenth(total)
    const penT = pen ? tenth(pen) : 0
    let series = splitSeries(seriesStr, totalT + penT)
    if (!series && pen) {
      // penalty digit may actually belong to the total
      series = splitSeries(seriesStr, tenth(pen + total))
    }
    if (!series) series = splitSeries(seriesStr, totalT)
    let rank = null
    let finalist = false
    if (rankRaw && rankRaw !== "-") {
      if (ROMAN[rankRaw]) {
        rank = ROMAN[rankRaw]
        finalist = true
      } else rank = Number(rankRaw)
    }
    qual.push({
      sr: head.sr,
      comp: head.comp,
      id: head.id,
      name,
      state,
      series: series ? series.map((v) => v / 10) : null,
      penalty: penT / 10,
      total: totalT / 10,
      innerTens: inner ? Number(inner) : 0,
      rank,
      status,
      finalist,
    })
    expectedSr = head.sr + 1
  }

  const finals = []
  for (const r of ev.finals) {
    const raw = r.raw
    const idIdx = raw.findIndex((l) => /^\(SHF\d+\)$/.test(l))
    // data starts at the line that begins with STATE followed by a number
    let dataStart = raw.findIndex((l, idx) => idx > 0 && /^[A-Z][A-Z.&]*\d/.test(l))
    let headLines
    let firstData
    if (dataStart === -1) {
      // name+state+first series concatenated on line 0
      dataStart = 0
    }
    if (dataStart === 0) {
      const m = raw[0].match(/^(.*?)(\d{2}\.\d)$/)
      headLines = [m[1]]
      firstData = m[2]
    } else {
      headLines = raw.slice(0, dataStart)
      const m = raw[dataStart].match(/^([A-Z.&]+)(\d.*)$/)
      headLines = [...headLines]
      firstData = m[2]
      headLines.push(`__STATE__${m[1]}`)
    }
    const stateLine = headLines.find((l) => l.startsWith("__STATE__"))
    const head = parseHead(headLines.filter((l) => !l.startsWith("__STATE__")), finals.length + 1)
    let name = head.name
    let state = stateLine ? stateLine.replace("__STATE__", "") : ""
    if (!state) {
      const s = splitStateFromName(name)
      name = s.name
      state = s.state
    }
    const nums = [firstData, ...raw.slice(dataStart + 1, -1)].map(Number)
    const last = raw[raw.length - 1].match(FINAL_END)
    const totals = last[1].match(/\d{2,3}\.\d/g).map(Number)
    const total = totals[totals.length - 1]
    const shots = []
    const cumulative = []
    nums.forEach((n, idx) => {
      if (idx === 0) cumulative.push(n)
      else if (n <= 10.9) shots.push(n)
      else cumulative.push(n)
    })
    finals.push({
      rank: ROMAN[last[3]],
      comp: head.comp,
      id: head.id ?? (idIdx >= 0 ? raw[idIdx].slice(1, -1) : null),
      name,
      state,
      firstSeries: nums[0],
      shots,
      cumulative,
      total,
    })
  }
  out.push({ code: ev.code, title: ev.title, finals, qualification: qual })
}

const failed = out.flatMap((e) => e.qualification.filter((q) => q.status === "C" && !q.series).map((q) => `${e.code} ${q.name}`))
console.log("events", out.map((e) => `${e.code}: q=${e.qualification.length} f=${e.finals.length}`).join("\n"))
console.log("series split failures:", failed.length, failed.slice(0, 10))
console.log("no state:", out.flatMap((e) => e.qualification.filter((q) => !q.state).map((q) => q.name)).slice(0, 10))
console.log("states:", statesByLength.join(" "))

mkdirSync(new URL("../lib/data/", import.meta.url), { recursive: true })
writeFileSync(new URL("../lib/data/results.json", import.meta.url), JSON.stringify(out))
