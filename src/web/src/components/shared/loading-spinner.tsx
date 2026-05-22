import { cn } from '@/lib/utils'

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
      <div className="fixed inset-0 flex items-center justify-center bg-background/60 backdrop-blur-sm">
        {spinner}
      </div>
    )
  }

  return spinner
}
