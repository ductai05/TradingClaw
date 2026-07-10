import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { GraduationCap, Loader2, BookOpen } from "lucide-react"
import { api } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import { cn } from "@/lib/utils"
import { Link } from "react-router-dom"

interface MarketAnalysis {
  feedback: string
  recommendations: string[]
  signal?: "Bullish" | "Bearish" | "Neutral" | null
  generatedVia?: "llm" | "fallback"
}

interface TutorFeedbackResponse {
  context: string
  feedback: string
  recommendations: string[]
  signal?: "Bullish" | "Bearish" | "Neutral" | null
  generated_via?: "llm" | "fallback"
}

const signalColors: Record<string, string> = {
  Bullish: "border-emerald-500/30 bg-emerald-500/10 text-emerald-500",
  Bearish: "border-rose-500/30 bg-rose-500/10 text-rose-500",
  Neutral: "border-border bg-muted text-muted-foreground",
}

export function TutorPanel({ symbol }: { symbol: string }) {
  const [analysis, setAnalysis] = useState<MarketAnalysis | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  async function handleAnalyze() {
    try {
      setLoading(true)
      setError(null)
      const isMock = import.meta.env.VITE_ENABLE_MOCKS === "true"

      if (isMock) {
        await new Promise((r) => setTimeout(r, 1500))
        setAnalysis({
          signal: "Neutral",
          feedback: `Analysis for ${symbol}: The asset is currently trading in a tight range. Recent sandbox orders indicate you're testing breakout strategies.`,
          recommendations: [
            "Consider setting alerts at key support/resistance levels.",
            "Review your journal to see past performance on similar setups.",
          ],
          generatedVia: "fallback",
        })
      } else {
        const data = await api.post<TutorFeedbackResponse>(API_ENDPOINTS.tutorFeedback, {
          context: "market_analysis",
          symbol,
        })
        setAnalysis({
          feedback: data.feedback,
          recommendations: data.recommendations ?? [],
          signal: data.signal ?? null,
          generatedVia: data.generated_via,
        })
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err : new Error("Unable to load analysis."))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-card/60 backdrop-blur rounded-lg border border-border overflow-hidden p-4 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <GraduationCap className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-sm">Tutor Coaching</h3>
      </div>

      {!analysis && !loading && (
        <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3">
          <p className="text-sm text-muted-foreground">
            Get an AI read on the current market context for {symbol}.
          </p>
          <Button onClick={handleAnalyze} size="sm" className="gap-2 interactive-lift">
            <GraduationCap className="h-4 w-4" />
            Analyze Market
          </Button>
        </div>
      )}

      {loading && (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-6 w-6 text-primary animate-spin" />
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 text-sm rounded-md">
          Failed to load analysis: {error.message}
        </div>
      )}

      {analysis && !loading && (
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Analysis</h4>
                {analysis.generatedVia ? (
                  <Badge
                    variant="outline"
                    className={cn(
                      "uppercase",
                      analysis.generatedVia === "llm"
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-border bg-muted text-muted-foreground",
                    )}
                  >
                    {analysis.generatedVia === "llm" ? "AI" : "Fallback"}
                  </Badge>
                ) : null}
              </div>
              {analysis.signal ? (
                <Badge variant="outline" className={cn("uppercase", signalColors[analysis.signal] ?? signalColors.Neutral)}>
                  {analysis.signal}
                </Badge>
              ) : null}
            </div>
            <p className="text-sm leading-relaxed">{analysis.feedback}</p>
            <p className="text-[10px] text-muted-foreground">
              AI output is informational only and not trading advice.
            </p>
          </div>

          {analysis.recommendations.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Recommendations</h4>
              <ul className="list-disc pl-4 space-y-1 text-sm">
                {analysis.recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-4 border-t border-border mt-auto">
            <Link
              to="/journal"
              state={{
                journalPrefill: {
                  symbol,
                  notes: `Tutor analysis (${symbol}): ${analysis.feedback}`,
                  tags: ["tutor"],
                },
              }}
            >
              <Button variant="outline" size="sm" className="w-full gap-2">
                <BookOpen className="h-4 w-4" />
                Log in Journal
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
