import Link from "next/link"
import { Search } from "lucide-react"
import { LogoMark } from "./logo"

const NAV = [
  { href: "/", label: "Results" },
  { href: "/analytics", label: "Analytics" },
  { href: "/athletes", label: "Athletes" },
  { href: "/train", label: "Train" },
  { href: "/coach", label: "Posture Check" },
]

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2" aria-label="NishaanAI home">
          <LogoMark />
          <span className="font-heading text-lg font-bold tracking-tight">
            Nishaan<span className="text-primary">AI</span>
          </span>
        </Link>
        <nav aria-label="Main" className="ml-auto hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <form action="/athletes" className="ml-auto md:ml-2">
          <label htmlFor="header-search" className="sr-only">
            Search shooter by name, Shooter ID or competitor number
          </label>
          <div className="flex items-center gap-2 rounded-md border bg-card px-2.5 py-1.5 focus-within:ring-2 focus-within:ring-ring">
            <Search className="size-4 text-muted-foreground" aria-hidden="true" />
            <input
              id="header-search"
              name="q"
              placeholder="Search shooter"
              className="w-28 bg-transparent text-sm outline-none placeholder:text-muted-foreground sm:w-44"
            />
          </div>
        </form>
      </div>
      <nav aria-label="Mobile" className="flex gap-1 overflow-x-auto border-t px-2 md:hidden">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className="whitespace-nowrap px-3 py-2 text-sm font-medium text-muted-foreground">
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  )
}
