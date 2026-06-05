import { Skeleton } from "@/components/ui/skeleton"

export function CardSkeleton() {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="mt-4 h-8 w-44" />
      <Skeleton className="mt-3 h-16 w-full" />
    </div>
  )
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className="mb-3 h-8 w-full last:mb-0" />
      ))}
    </div>
  )
}

export function FormSkeleton() {
  return (
    <div className="grid gap-4 rounded-lg border border-border bg-card p-4">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-9 w-full" />
    </div>
  )
}

export function PageSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-56" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </div>
  )
}
