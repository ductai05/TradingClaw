import { useState } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { Badge } from '@/components/ui/badge'
import { PriceForecastChart } from './components/price-forecast-chart'
import { SentimentTimeline } from './components/sentiment-timeline'
import { AnomalyDetectionPanel } from './components/anomaly-detection-panel'
import { SignalHistoryTable } from './components/signal-history-table'
import { PeriodSelector } from './components/period-selector'
import { PsychologyScorePanel } from '@/features/psychology/components/psychology-score-panel'
import type { ReportPeriodValue } from './types'
import { getReportPeriod, isReportsMockDataEnabled, REPORT_SYMBOL } from './api/reports-api'
import {
  useReportAnomalies,
  useReportForecast,
  useReportSentiment,
  useReportSignals,
} from './api/use-report-data'

export default function Reports() {
  const [period, setPeriod] = useState<ReportPeriodValue>("this-week")
  const selectedPeriod = getReportPeriod(period)
  const isMock = isReportsMockDataEnabled()
  const forecast = useReportForecast(REPORT_SYMBOL, period)
  const sentiment = useReportSentiment()
  const anomalies = useReportAnomalies(REPORT_SYMBOL, period)
  const signals = useReportSignals()

  return (
    <div className="space-y-6 pb-4">
      <PageHeader
        title="Machine Learning Reports"
        subtitle="Live visualization of TradingClaw's predictive models and XAI engine"
      />

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card/60 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium">Report period</p>
          <p className="text-xs text-muted-foreground">{selectedPeriod.rangeLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          {isMock && <Badge variant="outline">Demo fallback</Badge>}
          <PeriodSelector value={period} onChange={setPeriod} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PriceForecastChart
          data={forecast.data?.data ?? []}
          error={forecast.error}
          isLoading={forecast.isLoading}
          isMock={isMock}
          onRetry={() => void forecast.refetch()}
          periodLabel={selectedPeriod.label}
          status={forecast.data?.status}
        />
        <SentimentTimeline
          data={sentiment.data?.data ?? []}
          error={sentiment.error}
          isLoading={sentiment.isLoading}
          isMock={isMock}
          onRetry={() => void sentiment.refetch()}
          status={sentiment.data?.status}
        />
        <AnomalyDetectionPanel
          data={anomalies.data?.data ?? []}
          error={anomalies.error}
          isLoading={anomalies.isLoading}
          isMock={isMock}
          onRetry={() => void anomalies.refetch()}
          status={anomalies.data?.status}
        />
        <SignalHistoryTable
          data={signals.data ?? []}
          error={signals.error}
          isLoading={signals.isLoading}
          isMock={isMock}
          onRetry={() => void signals.refetch()}
        />
        <PsychologyScorePanel />
      </div>
    </div>
  )
}
