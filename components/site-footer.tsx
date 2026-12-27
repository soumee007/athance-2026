import { CHAMPIONSHIP } from "@/lib/results"

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm leading-relaxed text-muted-foreground md:flex-row md:justify-between">
        <p>
          Source: {CHAMPIONSHIP.source}. Ranks follow published totals. NRAI&apos;s own result sheets remain the official
          record. Team standings shown here are unofficial state aggregates.
        </p>
        <p className="shrink-0">© 2026 NishaanAI</p>
      </div>
    </footer>
  )
}
