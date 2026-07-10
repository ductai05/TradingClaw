// JSDOM context bridge under Node v24 to ensure JSDOM's window inherits __vitest_worker__
if (typeof window !== "undefined") {
  const w = window as any
  const g = typeof global !== "undefined" ? (global as any) : null
  const gt = typeof globalThis !== "undefined" ? (globalThis as any) : null
  
  const worker = gt?.__vitest_worker__ || g?.__vitest_worker__
  if (worker && !w.__vitest_worker__) {
    w.__vitest_worker__ = worker
  }
}
export {}
