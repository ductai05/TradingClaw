import * as React from "react"

import { cn } from "@/lib/utils"

function Popover({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}

function PopoverTrigger({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}

function PopoverContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="popover-content"
      className={cn("rounded-lg border bg-popover p-3 text-popover-foreground shadow-md", className)}
      {...props}
    />
  )
}

export { Popover, PopoverTrigger, PopoverContent }
