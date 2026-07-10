import { useState } from "react"
import { LogOut } from "lucide-react"
import { useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/use-auth"
import { cn } from "@/lib/utils"
import { notifySignOut } from "./toast-events"

interface LogoutControlProps {
  className?: string
  compact?: boolean
  label?: string
  mobile?: boolean
}

export function LogoutControl({
  className,
  compact = false,
  label = "Log out",
  mobile = false,
}: LogoutControlProps) {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [pending, setPending] = useState(false)

  async function handleLogout() {
    if (pending) return
    setPending(true)

    const result = await logout()
    notifySignOut(Boolean(result.error))
    navigate("/login", { replace: true })
  }

  if (mobile) {
    return (
      <button
        type="button"
        className={cn(
          "flex h-14 flex-col items-center justify-center gap-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60",
          className,
        )}
        disabled={pending}
        onClick={handleLogout}
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        {pending ? "Signing out" : label}
      </button>
    )
  }

  return (
    <Button
      type="button"
      variant="ghost"
      className={cn(
        "w-full justify-start gap-2 text-muted-foreground hover:text-foreground",
        compact && "h-8 w-auto justify-center px-2",
        className,
      )}
      disabled={pending}
      onClick={handleLogout}
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      {compact ? (
        <span className="sr-only">{pending ? "Signing out" : label}</span>
      ) : (
        <span>{pending ? "Signing out" : label}</span>
      )}
    </Button>
  )
}
