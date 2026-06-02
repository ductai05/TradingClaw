import type { ReactNode } from "react"

import { AuthLogo } from "./auth-logo"

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
}

const marketRows = [
  { symbol: "BTC", price: "$68,420", delta: "+2.4%", tone: "text-emerald-300" },
  { symbol: "ETH", price: "$3,810", delta: "+1.2%", tone: "text-emerald-300" },
  { symbol: "SOL", price: "$161.20", delta: "-0.7%", tone: "text-rose-300" },
]

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="auth-screen min-h-dvh overflow-hidden bg-slate-950 text-white">
      <div className="mx-auto grid min-h-dvh w-full max-w-6xl grid-cols-1 gap-6 px-4 py-4 md:grid-cols-[minmax(0,1fr)_minmax(360px,420px)] md:px-8 md:py-6">
        <section className="hidden min-h-[520px] flex-col justify-between py-6 md:flex">
          <AuthLogo />
          <div className="max-w-lg">
            <div className="mb-5 flex items-center gap-2 text-xs uppercase text-slate-400">
              <span className="h-px w-8 bg-emerald-300/70" />
              Live risk desk
            </div>
            <div className="grid gap-3">
              {marketRows.map((row) => (
                <div
                  key={row.symbol}
                  className="interactive-lift grid grid-cols-[64px_1fr_72px] items-center rounded-lg border border-white/10 bg-white/[0.06] px-4 py-3 text-sm shadow-sm backdrop-blur"
                >
                  <span className="font-medium text-white">{row.symbol}</span>
                  <span className="text-slate-300">{row.price}</span>
                  <span className={row.tone}>{row.delta}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="grid max-w-lg grid-cols-3 gap-3 text-xs text-slate-300">
            <div className="rounded-lg border border-white/10 bg-white/[0.05] p-3 backdrop-blur">
              <div className="text-slate-500">Latency</div>
              <div className="mt-1 text-white">24 ms</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.05] p-3 backdrop-blur">
              <div className="text-slate-500">Exposure</div>
              <div className="mt-1 text-white">Balanced</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.05] p-3 backdrop-blur">
              <div className="text-slate-500">Alerts</div>
              <div className="mt-1 text-white">3 active</div>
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
