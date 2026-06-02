import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react"

import { cn } from "@/lib/utils"

type GlassSurfaceVariant = "default" | "strong" | "subtle" | "danger"

interface GlassSurfaceProps<TElement extends ElementType = "div"> {
  as?: TElement
  children: ReactNode
  className?: string
  variant?: GlassSurfaceVariant
}

const variants: Record<GlassSurfaceVariant, string> = {
  default: "glass-surface",
  strong: "glass-surface glass-surface-strong",
  subtle: "glass-surface glass-surface-subtle",
  danger: "glass-surface glass-surface-danger",
}

export function GlassSurface<TElement extends ElementType = "div">({
  as,
  children,
  className,
  variant = "default",
  ...props
}: GlassSurfaceProps<TElement> & Omit<ComponentPropsWithoutRef<TElement>, keyof GlassSurfaceProps>) {
  const Component = as ?? "div"

  return (
    <Component className={cn(variants[variant], className)} {...props}>
      {children}
    </Component>
  )
}
