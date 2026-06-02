import * as React from "react"

import { cn } from "@/lib/utils"

function Command({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="command" className={cn("overflow-hidden rounded-lg border bg-popover", className)} {...props} />
}

function CommandInput({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      data-slot="command-input"
      className={cn("h-10 w-full border-b bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground", className)}
      {...props}
    />
  )
}

function CommandList({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="command-list" className={cn("max-h-72 overflow-y-auto p-1", className)} {...props} />
}

function CommandItem({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      data-slot="command-item"
      className={cn(
        "flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-muted disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

function CommandEmpty({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="command-empty" className={cn("px-3 py-6 text-center text-sm text-muted-foreground", className)} {...props} />
}

export { Command, CommandInput, CommandList, CommandItem, CommandEmpty }
