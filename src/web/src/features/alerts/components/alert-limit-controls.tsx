import { Button } from '@/components/ui/button'

interface AlertLimitControlsProps {
  limit: number
  onLimitChange: (limit: number) => void
}

const limits = [10, 25, 50, 100, 200]

export function AlertLimitControls({ limit, onLimitChange }: AlertLimitControlsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {limits.map((value) => (
        <Button
          key={value}
          variant={value === limit ? 'default' : 'outline'}
          size="sm"
          onClick={() => onLimitChange(value)}
        >
          {value}
        </Button>
      ))}
    </div>
  )
}
