import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { isApiError } from '@/lib/api-errors'

interface ErrorStateProps {
  error: unknown
  title?: string
  onRetry?: () => void
}

export function ErrorState({ error, title = 'Backend request failed', onRetry }: ErrorStateProps) {
  const message = isApiError(error) ? error.message : 'The request could not be completed.'

  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-card px-4 py-10 text-center">
      <AlertTriangle className="mb-3 h-8 w-8 text-destructive" />
      <h3 className="text-base font-medium">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <Button className="mt-4" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  )
}
