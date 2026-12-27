import Link from "next/link"
import type { Metadata } from "next"
import { Search } from "lucide-react"
import { athleteKey, completed, getEvent, searchAthletes, titleCase } from "@/lib/results"

export const metadata: Metadata = {
  title: "Find a shooter",
  description: "Search any shooter from the 69th NSCC rifle women events by name, Shooter ID or competitor number.",
}

export default async function AthletesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams
  const results = searchAthletes(q, 50)
  const main = getEvent("nw-28")!
  const featured = completed(main.data).slice(0, 12)

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Find a shooter</h1>
        <p className="leading-relaxed text-muted-foreground">Search by name, Shooter ID (e.g. SHF…) or competitor number.</p>
      </header>
      <form action="/athletes" role="search" className="flex gap-2">
        <label htmlFor="athlete-q" className="sr-only">Search shooters</label>
        <div className="flex flex-1 items-center gap-2 rounded-md border bg-card px-3 focus-within:ring-2 focus-within:ring-ring">
          <Search className="size-4 text-muted-foreground" aria-hidden="true" />
          <input id="athlete-q" name="q" defaultValue={q} autoFocus className="w-full bg-transparent py-2.5 text-sm outline-none" placeholder="Search…" />
        </div>
        <button className="rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Search</button>
      </form>

      {q.trim().length >= 2 ? (
        <section aria-live="polite" className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">{results.length ? `${results.length} shooters found` : `No shooter matches “${q}”.`}</p>
          <ul className="flex flex-col divide-y rounded-lg border bg-card">
            {results.map((r) => (
              <li key={r.key}>
                <Link href={`/athletes/${r.key}`} className="flex items-center gap-3 px-4 py-3 hover:bg-secondary">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{titleCase(r.name)}</span>
                    <span className="block text-xs text-muted-foreground">
                      {r.state}
                      {r.id ? ` · ${r.id}` : ""} · {r.events} {r.events === 1 ? "category" : "categories"}
                    </span>
                  </span>
                  <span className="font-heading font-bold tabular-nums">{r.best ? r.best.toFixed(1) : "—"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Top qualifiers</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {featured.map((f) => (
              <li key={f.comp}>
                <Link href={`/athletes/${athleteKey(f)}`} className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3 hover:border-primary">
                  <span className="w-6 font-heading font-bold text-muted-foreground tabular-nums">{f.rank}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{titleCase(f.name)}</span>
                  <span className="font-heading font-bold tabular-nums">{f.total.toFixed(1)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
