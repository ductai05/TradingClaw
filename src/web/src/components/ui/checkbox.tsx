import * as React from "react"

import { cn } from "@/lib/utils"

function Checkbox({
  className,
  label,
  id: providedId,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  const generatedId = React.useId()
  const id = providedId || generatedId

  const input = (
    <input
      type="checkbox"
      id={id}
      className={cn(
        "peer size-4 shrink-0 rounded-[4px] border border-white/25 bg-white/[0.05] accent-emerald-300 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-emerald-300/30 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
        className
      )}
      {...props}
    />
  )

  if (label) {
    return (
      <div className="flex items-center gap-2">
        {input}
        <label
          htmlFor={id}
          className="text-sm font-medium leading-none text-slate-300 select-none cursor-pointer peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
        >
          {label}
        </label>
      </div>
    )
  }

  return input
}

export { Checkbox }
