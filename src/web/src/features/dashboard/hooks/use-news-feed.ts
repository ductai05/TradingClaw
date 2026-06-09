import { useState, useEffect } from "react"
import { getFinBertSentiment, type MlSentimentLabel } from "../../ml/ml-api"

export interface NewsArticle {
  id: string
  title: string
  snippet: string
  source: string
  publishedAt: string
  sentiment: MlSentimentLabel
  confidence: number | null
  mentionedAssets: string[]
}

const SUPPORTED_ASSETS_MAP: Record<string, string[]> = {
  BTCUSDT: ["BTC", "Bitcoin"],
  ETHUSDT: ["ETH", "Ethereum"],
  SOLUSDT: ["SOL", "Solana"],
  ADAUSDT: ["ADA", "Cardano"],
  BNBUSDT: ["BNB", "Binance Coin", "BinanceCoin"],
}

// Pool of financial news articles to simulate a live stream
const ARTICLE_POOL = [
  {
    title: "Bitcoin institutional inflows reach record highs as ETF demand surges",
    snippet: "A massive wave of capital enters spot Bitcoin exchange-traded funds, driving market momentum upward.",
    source: "https://bloomberg.internal/btc-etf-demand",
    fallbackSentiment: "positive" as const,
  },
  {
    title: "Regulatory concerns trigger sudden selloff in Solana and major altcoins",
    snippet: "Regulatory scrutiny raises fears of potential listing restrictions, causing altcoins to face selling pressure.",
    source: "https://reuters.internal/solana-selloff",
    fallbackSentiment: "negative" as const,
  },
  {
    title: "Ethereum developers successfully complete Dencun upgrade on testnet",
    snippet: "The major upgrade significantly reduces layer-2 transaction fees, bringing optimism to the ecosystem.",
    source: "https://coindesk.internal/eth-dencun-success",
    fallbackSentiment: "positive" as const,
  },
  {
    title: "Cardano faces key resistance at $0.50 as trading volume declines",
    snippet: "ADA is testing a critical resistance level, but low trading volume suggests lack of buying support.",
    source: "https://cointelegraph.internal/ada-resistance",
    fallbackSentiment: "neutral" as const,
  },
  {
    title: "Binance Coin gains momentum following new launchpool announcement",
    snippet: "Demand for BNB surges as users lock tokens to participate in the latest decentralized yield farming event.",
    source: "https://cryptopanic.internal/bnb-launchpool",
    fallbackSentiment: "positive" as const,
  },
  {
    title: "Federal Reserve interest rate decision leaves crypto markets in suspense",
    snippet: "Traders remain cautious as the central bank indicates higher rates for longer, damping high-risk asset demand.",
    source: "https://cnbc.internal/fed-rates-crypto",
    fallbackSentiment: "neutral" as const,
  },
  {
    title: "Bitcoin hash rate hits new milestone, reinforcing network security",
    snippet: "The mining difficulty adjustment shows strong miner interest despite rising operational costs.",
    source: "https://bloomberg.internal/btc-hashrate-record",
    fallbackSentiment: "positive" as const,
  },
  {
    title: "Ethereum layer-2 gas fees drop to multi-year lows",
    snippet: "L2 solutions report a 90% decrease in gas consumption following the latest protocol parameters implementation.",
    source: "https://coindesk.internal/eth-l2-gas-fees",
    fallbackSentiment: "positive" as const,
  },
  {
    title: "Solana transaction volume surpasses Ethereum, fueled by decentralised trading",
    snippet: "Solana handles record daily swap transactions, establishing strong competition for smart contract networks.",
    source: "https://cryptopanic.internal/solana-volume-eth",
    fallbackSentiment: "positive" as const,
  },
  {
    title: "Cardano founder announces new research partnership for scaling solutions",
    snippet: "The blockchain firm teams up with academic researchers to publish zero-knowledge proof scaling papers.",
    source: "https://cointelegraph.internal/cardano-zk-scaling",
    fallbackSentiment: "positive" as const,
  },
]

function getMentionedAssets(title: string, snippet: string): string[] {
  const text = `${title} ${snippet}`.toLowerCase()
  const assets: string[] = []
  Object.entries(SUPPORTED_ASSETS_MAP).forEach(([symbol, keywords]) => {
    if (keywords.some((k) => text.includes(k.toLowerCase()))) {
      assets.push(symbol)
    }
  })
  return assets
}

// Global state singleton to keep news synchronized between all active hooks/components
let globalArticles: NewsArticle[] = []
const listeners = new Set<(articles: NewsArticle[]) => void>()

function updateGlobalArticles(updater: (prev: NewsArticle[]) => NewsArticle[]) {
  globalArticles = updater(globalArticles)
  listeners.forEach((listener) => listener(globalArticles))
}

// Helper to score sentiment using backend FinBERT
async function scoreArticleSentiment(articleId: string, text: string) {
  try {
    const res = await getFinBertSentiment({ text })
    if (res && res.label) {
      updateGlobalArticles((prev) =>
        prev.map((art) =>
          art.id === articleId
            ? { ...art, sentiment: res.label || "neutral", confidence: res.confidence }
            : art
        )
      )
    }
  } catch (error) {
    console.error("FinBERT scoring failed for news article:", error)
  }
}

// Initialize global state with 3 initial articles scored asynchronously
let isInitialized = false
function initializeNewsFeed() {
  if (isInitialized) return
  isInitialized = true

  const initialList = ARTICLE_POOL.slice(0, 3).map((item, idx) => {
    const id = `news-${Date.now()}-${idx}`
    const mentionedAssets = getMentionedAssets(item.title, item.snippet)
    
    // Start scoring in the background
    void scoreArticleSentiment(id, `${item.title}. ${item.snippet}`)

    return {
      id,
      title: item.title,
      snippet: item.snippet,
      source: item.source,
      publishedAt: new Date(Date.now() - idx * 3600 * 1000).toISOString(),
      sentiment: item.fallbackSentiment,
      confidence: 0.85,
      mentionedAssets,
    }
  })

  globalArticles = initialList

  // Set up periodic live updates (adds a new article every 30 seconds)
  let poolIdx = 3
  setInterval(() => {
    const item = ARTICLE_POOL[poolIdx % ARTICLE_POOL.length]
    poolIdx++

    const id = `news-${Date.now()}`
    const mentionedAssets = getMentionedAssets(item.title, item.snippet)
    
    const newArticle: NewsArticle = {
      id,
      title: item.title,
      snippet: item.snippet,
      source: item.source,
      publishedAt: new Date().toISOString(),
      sentiment: item.fallbackSentiment,
      confidence: 0.80,
      mentionedAssets,
    }

    updateGlobalArticles((prev) => [newArticle, ...prev].slice(0, 15))
    
    // Run live FinBERT sentiment in the background
    void scoreArticleSentiment(id, `${item.title}. ${item.snippet}`)
  }, 30_000)
}

export function useNewsFeed(): NewsArticle[] {
  const [articles, setArticles] = useState<NewsArticle[]>(globalArticles)

  useEffect(() => {
    initializeNewsFeed()
    setArticles(globalArticles)

    const listener = (next: NewsArticle[]) => {
      setArticles(next)
    }
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }, [])

  return articles
}
