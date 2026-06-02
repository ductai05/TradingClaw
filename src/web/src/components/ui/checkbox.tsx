import * as React from "react"
import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

type CheckboxProps = Omit<React.ComponentProps<"input">, "type"> & {
  label?: string
}

function Checkbox({ className, label, id, ...props }: CheckboxProps) {
  const generatedId = React.useId()
  const inputId = id ?? generatedId

  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <span className="relative inline-flex size-4 items-center justify-center">
        <input
          id={inputId}
          type="checkbox"
          className={cn(
            "peer size-4 appearance-none rounded border border-input bg-background outline-none transition focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 checked:border-primary checked:bg-primary",
            className
          )}
          {...props}
        />
        <Check className="pointer-events-none absolute size-3 text-primary-foreground opacity-0 peer-checked:opacity-100" />
      </span>
      {label ? <span>{label}</span> : null}
    </label>
  )
}

export { Checkbox }
