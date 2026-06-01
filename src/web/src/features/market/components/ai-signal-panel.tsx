import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Brain } from 'lucide-react'
import { useSignalUnavailable } from '../hooks/use-signal'

export function AiSignalPanel({ symbol }: { symbol: string }) {
  const state = useSignalUnavailable(symbol)

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Brain className="h-4 w-4 text-primary" />
          {state.title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{state.description}</p>
      </CardContent>
    </Card>
  )
}
