import { apiClient } from "@/lib/api-client"
import { API_ENDPOINTS } from "@/lib/api-contracts"
import type { TutorExplanation } from "./types"

export async function explainAlert(alertId: string): Promise<TutorExplanation> {
  const isMock = import.meta.env.VITE_ENABLE_MOCKS === "true"
  
  if (isMock) {
    // Return mock data for development without real backend
    await new Promise(r => setTimeout(r, 1500))
    return {
      alertId,
      severity: "medium",
      explanation: "This alert triggered because the asset price dropped below the trailing stop threshold you configured for this simulation. The model observed increased selling pressure just prior.",
      recommendations: [
        "Consider widening your stop-loss margin if this asset naturally exhibits high volatility.",
        "Review the 4-hour trend to ensure you aren't trading against the macro direction."
      ]
    }
  }

  // Real backend call
  const response = await apiClient.post<{ topic: string; explanation: string; parameters?: Record<string, unknown> }>(API_ENDPOINTS.tutorExplain, {
    topic: "alert",
    alert_id: alertId
  })
  
  return {
    alertId,
    severity: "info",
    explanation: response.data.explanation,
    recommendations: []
  }
}
