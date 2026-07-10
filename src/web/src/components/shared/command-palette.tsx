import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/hooks/use-auth"

const actions = [
  { label: "Dashboard", to: "/", protected: true },
  { label: "Market", to: "/market", protected: true },
  // { label: "Bots", to: "/bots", protected: true }, // Temporarily hidden: integrated into Market panel
  { label: "Alerts", to: "/alerts", protected: true },
  { label: "Settings", to: "/settings", protected: true },
  { label: "Profile", to: "/profile", protected: true },
  { label: "Sign in", to: "/login", protected: false },
]

export function CommandPalette() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return actions.filter((action) => {
      if (action.protected && !isAuthenticated) return false
      if (!normalized) return true
      return action.label.toLowerCase().includes(normalized)
    })
  }, [isAuthenticated, query])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen((value) => !value)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  function runAction(to: string) {
    setOpen(false)
    setQuery("")
    navigate(to)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Command Palette</DialogTitle>
        </DialogHeader>
        <Input
          aria-label="Command search"
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="grid gap-1">
          {filtered.map((action) => (
            <Button
              key={action.to}
              type="button"
              variant="ghost"
              className="justify-start"
              onClick={() => runAction(action.to)}
            >
              {action.label}
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
