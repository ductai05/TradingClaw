import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { BookOpen } from 'lucide-react'

export default function Journal() {
  return (
    <div>
      <PageHeader title="Journal" subtitle="Trade journal and TradingClaw Tutor" />
      <EmptyState
        icon={BookOpen}
        title="No journal entries"
        description="Log your trades and let the AI Tutor help you reflect on your decisions."
      />
    </div>
  )
}
