import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { Bell } from 'lucide-react'

export default function Alerts() {
  return (
    <div>
      <PageHeader title="Alerts" subtitle="Price and signal notifications" />
      <EmptyState
        icon={Bell}
        title="No alerts configured"
        description="Set up price alerts and AI signal notifications to stay informed."
      />
    </div>
  )
}
