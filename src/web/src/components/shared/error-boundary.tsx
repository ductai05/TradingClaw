import { Component, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { RotateCcw, TriangleAlert } from "lucide-react"

import { Button } from "@/components/ui/button"
import { notifyUnexpectedError } from "./toast-events"

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error) {
    notifyUnexpectedError(error.message)
  }

  retry = () => {
    this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="grid max-w-md gap-4 rounded-lg border border-border bg-card p-6 text-center">
          <TriangleAlert className="mx-auto h-8 w-8 text-destructive" aria-hidden="true" />
          <div>
            <h1 className="text-lg font-semibold">Application error</h1>
            <p className="mt-2 text-sm text-muted-foreground">{this.state.error.message}</p>
          </div>
          <div className="flex justify-center gap-2">
            <Button type="button" onClick={this.retry}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
            <Button type="button" variant="outline" render={<Link to="/" />}>
              Dashboard
            </Button>
          </div>
        </div>
      </div>
    )
  }
}
