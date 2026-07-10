import { Target } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

const GOAL_OPTIONS = [
  "Build a balanced long-term portfolio",
  "Generate steady trading income",
  "Learn disciplined risk management",
]

interface InvestmentGoalStepProps {
  error?: string
  investmentGoal: string
  onInvestmentGoalChange: (value: string) => void
}

export function InvestmentGoalStep({
  error,
  investmentGoal,
  onInvestmentGoalChange,
}: InvestmentGoalStepProps) {
  return (
    <div className="grid gap-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Target className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="grid gap-1">
          <h2 className="text-xl font-semibold tracking-normal">Set an investment goal</h2>
          <p className="text-sm text-muted-foreground">Use your own words or start from one of these options.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {GOAL_OPTIONS.map((goal) => (
          <Button
            key={goal}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onInvestmentGoalChange(goal)}
          >
            {goal}
          </Button>
        ))}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="onboarding-investment-goal">Investment goal</Label>
        <Textarea
          id="onboarding-investment-goal"
          value={investmentGoal}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "onboarding-investment-goal-error" : undefined}
          onChange={(event) => onInvestmentGoalChange(event.target.value)}
        />
        {error ? (
          <p id="onboarding-investment-goal-error" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  )
}
