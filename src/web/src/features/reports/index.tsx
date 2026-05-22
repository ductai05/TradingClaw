import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { BarChart3 } from 'lucide-react'

export default function Reports() {
  return (
    <div>
      <PageHeader title="Reports" subtitle="Weekly and monthly performance reports" />
      <EmptyState
        icon={BarChart3}
        title="No reports yet"
        description="Reports are generated weekly once your bots have been running for at least 7 days."
      />
    </div>
  )
}
