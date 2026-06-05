import * as React from "react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type AuthFormFieldProps = React.ComponentProps<typeof Input> & {
  label: string
  error?: string
}

export const AuthFormField = React.forwardRef<HTMLInputElement, AuthFormFieldProps>(
  ({ className, error, id, label, ...props }, ref) => {
    const generatedId = React.useId()
    const inputId = id ?? generatedId
    const errorId = `${inputId}-error`

    return (
      <div className="grid gap-2">
        <Label htmlFor={inputId} className="text-sm font-medium text-slate-100">
          {label}
        </Label>
        <Input
          id={inputId}
          ref={ref}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "h-9 border-white/15 bg-white/[0.07] text-white placeholder:text-slate-500 focus-visible:border-emerald-300/70 focus-visible:ring-emerald-300/30",
            className,
          )}
          {...props}
        />
        {error ? (
          <p id={errorId} className="text-xs text-rose-300">
            {error}
          </p>
        ) : null}
      </div>
    )
  },
)

AuthFormField.displayName = "AuthFormField"
