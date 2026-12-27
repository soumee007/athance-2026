import Link from "next/link"
import { athleteKey, titleCase, type EventData } from "@/lib/results"
import { StatusBadge } from "@/components/stat"

const PAGE_SIZE = 50

export function QualificationTable({
  ev,
  slug,
  search,
}: {
  ev: EventData
  slug: string
  search: { q?: string; state?: string; page?: string; status?: string }
}) {
  const q = (search.q ?? "").trim().toUpperCase()
  const state = search.state ?? ""
  const status = search.status ?? ""
  const states = [...new Set(ev.qualification.map((r) => r.state).filter(Boolean))].sort()

  const filtered = ev.qualification.filter(
    (r) =>
      (!q || r.name.includes(q) || r.comp === q || r.id?.includes(q)) &&
      (!state || r.state === state) &&
      (!status || r.status === status),
  )
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const page = Math.min(pages, Math.max(1, Number(search.page) || 1))
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const pageHref = (p: number) => {
    const u = new URLSearchParams({ tab: "qualification" })
    if (search.q) u.set("q", search.q)
    if (state) u.set("state", state)
    if (status) u.set("status", status)
    u.set("page", String(p))
    return `/events/${slug}?${u.toString()}`
  }

  return (
    <div className="flex flex-col gap-4">
      <form className="flex flex-col gap-2 rounded-lg border bg-card p-3 md:flex-row md:items-end" action={`/events/${slug}`}>
        <input type="hidden" name="tab" value="qualification" />
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="q" className="text-xs font-medium text-muted-foreground">Name, Shooter ID or comp. no.</label>
          <input id="q" name="q" defaultValue={search.q} className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" placeholder="e.g. Kaur" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="state" className="text-xs font-medium text-muted-foreground">State / unit</label>
          <select id="state" name="state" defaultValue={state} className="rounded-md border bg-background px-3 py-2 text-sm">
            <option value="">All</option>
            {states.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="status" className="text-xs font-medium text-muted-foreground">Status</label>
          <select id="status" name="status" defaultValue={status} className="rounded-md border bg-background px-3 py-2 text-sm">
            <option value="">All</option>
            <option value="C">Completed</option>
            <option value="DNS">DNS</option>
            <option value="DNF">DNF</option>
            <option value="DSQ">DSQ</option>
          </select>
        </div>
        <button className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Filter</button>
      </form>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {filtered.length.toLocaleString("en-IN")} shooters{q || state || status ? " match" : ""}
      </p>

      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <caption className="sr-only">Qualification ranking</caption>
          <thead className="bg-secondary text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 text-left">Rank</th>
              <th scope="col" className="px-3 py-2 text-left">Shooter</th>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <th key={i} scope="col" className="hidden px-2 py-2 text-right lg:table-cell">S{i}</th>
              ))}
              <th scope="col" className="px-3 py-2 text-right">Total</th>
              <th scope="col" className="hidden px-3 py-2 text-right sm:table-cell">X</th>
              <th scope="col" className="px-3 py-2 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const best = r.series ? Math.max(...r.series) : 0
              return (
                <tr key={r.comp + r.sr} className={`border-t ${r.finalist ? "bg-accent/40" : ""}`}>
                  <td className="px-3 py-2.5 font-heading font-bold tabular-nums">
                    {r.rank ?? "—"}
                    {r.finalist ? <span className="ml-1.5 rounded bg-primary px-1 py-0.5 text-[10px] font-bold text-primary-foreground">QF</span> : null}
                  </td>
                  <td className="px-3 py-2.5">
                    <Link href={`/athletes/${athleteKey(r)}`} className="font-semibold hover:text-primary hover:underline">
                      {titleCase(r.name)}
                    </Link>
                    <div className="text-xs text-muted-foreground">
                      {r.state} · #{r.comp}
                      {r.id ? ` · ${r.id}` : ""}
                    </div>
                  </td>
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <td key={i} className={`hidden px-2 py-2.5 text-right tabular-nums lg:table-cell ${r.series && r.series[i] === best && best > 0 ? "font-bold text-primary" : "text-muted-foreground"}`}>
                      {r.series ? r.series[i].toFixed(1) : "—"}
                    </td>
                  ))}
                  <td className="px-3 py-2.5 text-right font-heading font-bold tabular-nums">
                    {r.status === "C" || r.total > 0 ? r.total.toFixed(1) : "—"}
                    {r.penalty ? <span className="block text-xs font-normal text-destructive">−{r.penalty} pen.</span> : null}
                  </td>
                  <td className="hidden px-3 py-2.5 text-right tabular-nums sm:table-cell">{r.innerTens || "—"}</td>
                  <td className="px-3 py-2.5 text-right"><StatusBadge status={r.status} /></td>
                </tr>
              )
            })}
            {!rows.length && (
              <tr>
                <td colSpan={11} className="px-3 py-10 text-center text-muted-foreground">No shooters match these filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-2 text-sm">
          <Link
            href={pageHref(page - 1)}
            aria-disabled={page === 1}
            className="rounded-md border bg-card px-3 py-1.5 font-medium aria-disabled:pointer-events-none aria-disabled:opacity-40"
          >
            Previous
          </Link>
          <span className="tabular-nums text-muted-foreground">
            Page {page} of {pages}
          </span>
          <Link
            href={pageHref(page + 1)}
            aria-disabled={page === pages}
            className="rounded-md border bg-card px-3 py-1.5 font-medium aria-disabled:pointer-events-none aria-disabled:opacity-40"
          >
            Next
          </Link>
        </nav>
      )}
    </div>
  )
}
