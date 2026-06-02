import * as React from "react"

import { cn } from "@/lib/utils"

function Progress({
  className,
  value = 0,
  ...props
}: React.ComponentProps<"div"> & { value?: number }) {
  const bounded = Math.max(0, Math.min(100, value))

  return (
    <div
      data-slot="progress"
      className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={bounded}
      {...props}
    >
      <div className="h-full bg-primary transition-all" style={{ width: `${bounded}%` }} />
    </div>
  )
}

export { Progress }
