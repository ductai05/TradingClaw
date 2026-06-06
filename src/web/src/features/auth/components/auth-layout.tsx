import type { ReactNode } from "react"
import { Activity, ChartCandlestick, Crosshair, ShieldCheck } from "lucide-react"

import { AuthLogo } from "./auth-logo"

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
}

const marketRows = [
  { symbol: "BTCUSDT", price: "$68,420", delta: "+2.4%", tone: "text-emerald-300" },
  { symbol: "ETHUSDT", price: "$3,810", delta: "+1.2%", tone: "text-emerald-300" },
  { symbol: "SOLUSDT", price: "$161.20", delta: "-0.7%", tone: "text-rose-300" },
]

const terminalRows = [
  ["TradingClaw", "scan", "risk gate armed"],
  ["Kronos", "trend", "awaiting backend"],
  ["FinBERT", "sentiment", "neutral watch"],
]

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="auth-screen min-h-dvh overflow-hidden bg-slate-950 text-white">
      <div className="mx-auto grid min-h-dvh w-full max-w-6xl grid-cols-1 gap-6 px-4 py-4 md:grid-cols-[minmax(0,1fr)_minmax(360px,420px)] md:px-8 md:py-6">
        <section className="hidden min-h-[640px] flex-col justify-between py-6 md:flex">
          <AuthLogo />
          <div className="mt-8 grid max-w-xl gap-6">
            <div className="grid gap-4">
              <div className="flex w-fit items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-300/10 px-3 py-1 text-xs uppercase tracking-[0.18em] text-emerald-200">
                <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                TradingClaw command layer
              </div>
              <div className="grid gap-3">
                <h2 className="max-w-2xl text-5xl font-semibold leading-tight tracking-normal text-white">
                  Claw into the market with controlled signals.
                </h2>
                <p className="max-w-xl text-base leading-7 text-slate-300">
                  TradingClaw combines terminal-grade market monitoring, sandbox-first execution, and AI-assisted review in one protected workspace.
                </p>
              </div>
            </div>

            <div className="grid gap-3 rounded-lg border border-white/10 bg-slate-950/70 p-4 shadow-2xl shadow-emerald-950/20 backdrop-blur">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 text-xs text-slate-400">
                <span className="flex items-center gap-2">
                  <ChartCandlestick className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  Terminal watch
                </span>
                <span className="rounded-full bg-emerald-300/10 px-2 py-1 text-emerald-200">sandbox safe</span>
              </div>
              <div className="grid gap-2">
                {marketRows.map((row) => (
                  <div
                    key={row.symbol}
                    className="grid grid-cols-[96px_1fr_72px] items-center rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-white">{row.symbol}</span>
                    <span className="font-mono text-slate-300">{row.price}</span>
                    <span className={row.tone}>{row.delta}</span>
                  </div>
                ))}
              </div>
              <div className="grid gap-2 pt-1 font-mono text-xs">
                {terminalRows.map(([agent, action, state]) => (
                  <div key={`${agent}-${action}`} className="grid grid-cols-[84px_72px_1fr] gap-2 text-slate-400">
                    <span className="text-cyan-300">{agent}</span>
                    <span>{action}</span>
                    <span className="text-slate-200">{state}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid max-w-xl grid-cols-3 gap-3 text-xs text-slate-300">
            <div className="rounded-lg border border-white/10 bg-white/[0.05] p-3 backdrop-blur">
              <Activity className="mb-2 h-4 w-4 text-cyan-300" aria-hidden="true" />
              <div className="text-slate-500">Signal loop</div>
              <div className="mt-1 text-white">review first</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.05] p-3 backdrop-blur">
              <ShieldCheck className="mb-2 h-4 w-4 text-emerald-300" aria-hidden="true" />
              <div className="text-slate-500">Execution</div>
              <div className="mt-1 text-white">Testnet</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.05] p-3 backdrop-blur">
              <Crosshair className="mb-2 h-4 w-4 text-amber-300" aria-hidden="true" />
              <div className="text-slate-500">Risk</div>
              <div className="mt-1 text-white">fail closed</div>
            </div>
          </div>
        </section>

        <section className="flex min-h-dvh items-center justify-center py-4 md:min-h-0 md:py-6">
          <div className="w-full max-w-[420px] rounded-lg border border-white/15 bg-slate-950/72 p-5 shadow-2xl shadow-black/35 backdrop-blur-xl sm:p-6">
            <div className="mb-6 md:hidden">
              <AuthLogo compact />
            </div>
            <div className="mb-6">
              <h1 className="text-2xl font-semibold tracking-normal text-white">{title}</h1>
              <p className="mt-2 text-sm leading-6 text-slate-300">{subtitle}</p>
            </div>
            {children}
          </div>
        </section>
      </div>
    </main>
  )
}
