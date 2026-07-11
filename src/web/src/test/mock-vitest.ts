// JSDOM context bridge under Node v24 to ensure JSDOM's window inherits __vitest_worker__
if (typeof window !== "undefined") {
  const w = window as unknown as { __vitest_worker__?: unknown }
  const g = typeof global !== "undefined" ? (global as unknown as { __vitest_worker__?: unknown }) : null
  const gt = typeof globalThis !== "undefined" ? (globalThis as unknown as { __vitest_worker__?: unknown }) : null
  
  const worker = gt?.__vitest_worker__ || g?.__vitest_worker__
  if (worker && !w.__vitest_worker__) {
    w.__vitest_worker__ = worker
  }
}
export {}
