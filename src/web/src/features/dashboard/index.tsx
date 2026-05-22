import { PageHeader } from '@/components/shared/page-header'
import { AiForecastCard } from './components/ai-forecast-card'
import { FearGreedWidget } from './components/fear-greed-widget'
import { PortfolioSummary } from './components/portfolio-summary'

export default function Dashboard() {
  return (
    <div>
      <PageHeader title="Dashboard" subtitle="AI-powered overview of your trading activity" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <AiForecastCard />
        </div>
        <FearGreedWidget />
        <div className="lg:col-span-2">
          <PortfolioSummary />
        </div>
      </div>
    </div>
  )
}
