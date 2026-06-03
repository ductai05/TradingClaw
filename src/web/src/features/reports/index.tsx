import { PageHeader } from '@/components/shared/page-header'
import { PriceForecastChart } from './components/price-forecast-chart'
import { SentimentTimeline } from './components/sentiment-timeline'
import { AnomalyDetectionPanel } from './components/anomaly-detection-panel'
import { SignalHistoryTable } from './components/signal-history-table'

export default function Reports() {
  return (
    <div className="space-y-6 pb-4">
      <PageHeader 
        title="Machine Learning Reports" 
        subtitle="Live visualization of TradingClaw's predictive models and XAI engine" 
      />
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PriceForecastChart />
        <SentimentTimeline />
        <AnomalyDetectionPanel />
        <SignalHistoryTable />
      </div>
    </div>
  )
}
