import { GitBranch, Globe } from "lucide-react"

import { Button } from "@/components/ui/button"

const providers = [
  { label: "Google", icon: Globe },
  { label: "GitHub", icon: GitBranch },
]

export function SocialLoginPlaceholders() {
  return (
    <div className="grid grid-cols-2 gap-2">
      {providers.map(({ label, icon: Icon }) => (
        <Button
          key={label}
          type="button"
          variant="outline"
          className="h-9 border-white/15 bg-white/[0.07] text-slate-100 opacity-90 hover:bg-white/10 disabled:cursor-not-allowed disabled:text-slate-100"
          disabled
        >
          <Icon className="size-4" aria-hidden="true" />
          {label}
        </Button>
      ))}
    </div>
  )
}
