import { Search } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useState, type FormEvent } from 'react'
import { LogoutControl } from '@/components/shared/logout-control'
import { ThemeToggle } from '@/components/shared/theme-toggle'

export function Topbar() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const mocksEnabled = import.meta.env.VITE_ENABLE_MOCKS === 'true'

  function handleSearch(e: FormEvent) {
    e.preventDefault()
    const symbol = query.trim().toUpperCase()
    if (symbol) navigate(`/market/${symbol}USDT`)
    setQuery('')
  }

  return (
    <header className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 shrink-0 md:px-6">
      <form onSubmit={handleSearch} className="flex min-w-0 items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search symbol..."
            className="w-44 rounded-md border border-border bg-muted py-1.5 pr-4 pl-9 text-sm placeholder:text-muted-foreground focus:ring-1 focus:ring-primary focus:outline-none md:w-52"
          />
        </div>
      </form>

      <div className="flex items-center gap-3">
        <ThemeToggle />
        <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
          <span className={`h-2 w-2 rounded-full ${mocksEnabled ? 'bg-yellow-500' : 'bg-green-500 animate-pulse'}`} />
          {mocksEnabled ? 'Mock data active' : 'Real backend mode'}
        </span>
        <Link
          to="/profile"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20 text-xs font-medium text-primary"
        >
          TC
        </Link>
        <LogoutControl compact className="hidden sm:inline-flex" />
      </div>
    </header>
  )
}
