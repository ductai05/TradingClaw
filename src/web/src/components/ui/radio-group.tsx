import * as React from "react"

import { cn } from "@/lib/utils"

function RadioGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div role="radiogroup" className={cn("grid gap-2", className)} {...props} />
}

function RadioGroupItem({
  className,
  label,
  ...props
}: React.ComponentProps<"input"> & { label?: string }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <input type="radio" className={cn("size-4 accent-primary", className)} {...props} />
      {label ? <span>{label}</span> : null}
    </label>
  )
}

export { RadioGroup, RadioGroupItem }
