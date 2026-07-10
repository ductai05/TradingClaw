import { expect, test, vi } from "vitest"
import * as marketData from "../features/market/hooks/use-market-data"

test("spyOn test", () => {
  const spy = vi.spyOn(marketData, "useSelectedAssetSummary").mockReturnValue({
    selectedAsset: { symbol: "MOCK" }
  } as any)
  
  const res = marketData.useSelectedAssetSummary("BTCUSDT")
  expect(res.selectedAsset?.symbol).toBe("MOCK")
  spy.mockRestore()
})
