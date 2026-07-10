import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

interface CardSkeletonProps {
  ariaLabel?: string
  className?: string
  count?: number
}

export function CardSkeleton({ ariaLabel = "Loading card", className, count = 1 }: CardSkeletonProps) {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          aria-label={ariaLabel}
          className={cn("rounded-lg border border-border bg-card/80 p-4", className)}
          key={index}
          role="status"
        >
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-4 h-8 w-40" />
          <Skeleton className="mt-3 h-14 w-full" />
        </div>
      ))}
    </>
  )
}
