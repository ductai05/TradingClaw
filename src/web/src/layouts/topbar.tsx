import { Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useState, type FormEvent } from 'react'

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
    <header className="flex items-center justify-between px-6 py-3 border-b border-border bg-card shrink-0">
      {/* Search */}
      <form onSubmit={handleSearch} className="flex items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search symbol…"
            className="pl-9 pr-4 py-1.5 text-sm bg-muted rounded-md border border-border focus:outline-none focus:ring-1 focus:ring-primary w-52 placeholder:text-muted-foreground"
          />
        </div>
      </form>

      {/* Right side */}
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className={`h-2 w-2 rounded-full ${mocksEnabled ? 'bg-yellow-500' : 'bg-green-500 animate-pulse'}`} />
          {mocksEnabled ? 'Mock data active' : 'Real backend mode'}
        </span>
        <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-medium text-primary">
          TC
        </div>
      </div>
    </header>
  )
}
