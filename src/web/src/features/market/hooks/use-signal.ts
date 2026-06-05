export function useSignalUnavailable(symbol: string) {
  return {
    symbol,
    title: 'Signal backend unavailable',
    description: 'The active backend contract does not expose a real AI signal endpoint.',
  }
}
