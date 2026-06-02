import { create } from "zustand"
import { arrayMove } from "@dnd-kit/sortable"

const WATCHLIST_STORAGE_KEY = "tradingclaw-market-watchlist"
const DEFAULT_SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT"]

interface WatchlistStreamState {
  error?: string | null
  lastPrice?: number
  lastUpdatedAt?: string
  status?: string
}

interface WatchlistStore {
  symbols: string[]
  streams: Record<string, WatchlistStreamState>
  error: string | null
  addSymbol: (symbol: string) => void
  removeSymbol: (symbol: string) => void
  reorderSymbols: (activeSymbol: string, overSymbol: string) => void
  updateStream: (symbol: string, stream: WatchlistStreamState) => void
  reset: () => void
}

function normalizeSymbol(symbol: string) {
  return symbol.trim().toUpperCase()
}

function readStoredSymbols() {
  if (typeof window === "undefined") return DEFAULT_SYMBOLS
  try {
    const raw = window.localStorage.getItem(WATCHLIST_STORAGE_KEY)
    if (!raw) return DEFAULT_SYMBOLS
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return DEFAULT_SYMBOLS
    const symbols = parsed.filter((value): value is string => typeof value === "string")
    return symbols.length > 0 ? symbols : DEFAULT_SYMBOLS
  } catch {
    return DEFAULT_SYMBOLS
  }
}

function persistSymbols(symbols: string[]) {
  if (typeof window === "undefined") return null
  try {
    window.localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(symbols))
    return null
  } catch {
    return "Unable to save watchlist changes."
  }
}

function commitSymbols(symbols: string[]) {
  return {
    symbols,
    error: persistSymbols(symbols),
  }
}

export const useWatchlistStore = create<WatchlistStore>((set, get) => ({
  symbols: readStoredSymbols(),
  streams: {},
  error: null,
  addSymbol: (symbol) => {
    const normalized = normalizeSymbol(symbol)
    if (!normalized || get().symbols.includes(normalized)) return
    set(commitSymbols([...get().symbols, normalized]))
  },
  removeSymbol: (symbol) => {
    const normalized = normalizeSymbol(symbol)
    set(commitSymbols(get().symbols.filter((item) => item !== normalized)))
  },
  reorderSymbols: (activeSymbol, overSymbol) => {
    const symbols = get().symbols
    const from = symbols.indexOf(activeSymbol)
    const to = symbols.indexOf(overSymbol)
    if (from < 0 || to < 0 || from === to) return
    set(commitSymbols(arrayMove(symbols, from, to)))
  },
  updateStream: (symbol, stream) => {
    const normalized = normalizeSymbol(symbol)
    set((state) => ({
      streams: {
        ...state.streams,
        [normalized]: {
          ...state.streams[normalized],
          ...stream,
        },
      },
    }))
  },
  reset: () => set({ ...commitSymbols(DEFAULT_SYMBOLS), streams: {} }),
}))

export function resetWatchlistStore(symbols = DEFAULT_SYMBOLS) {
  useWatchlistStore.setState({ symbols, streams: {}, error: null })
  persistSymbols(symbols)
}
