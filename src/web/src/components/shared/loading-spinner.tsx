import { cn } from '@/lib/utils'
import { PageSkeleton } from './skeletons'

interface LoadingSpinnerProps {
  fullPage?: boolean
  className?: string
}

export function LoadingSpinner({ fullPage, className }: LoadingSpinnerProps) {
  const spinner = (
    <div
      className={cn(
        'h-6 w-6 animate-spin rounded-full border-2 border-muted border-t-primary',
        className,
      )}
    />
  )

  if (fullPage) {
    return (
      <div className="fixed inset-0 bg-background/80 p-6 backdrop-blur-sm">
        <PageSkeleton />
      </div>
    )
  }

  return spinner
}
