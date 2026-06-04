async (page) => {
  const baseUrl = "http://127.0.0.1:5173"
  const screenshotDir = "D:/Y3S2/[SE4AI]_TradingClaw/specs/015-tier2-integration/screenshots"
  const visualToken = "visual-access-token"
  const credentialKey = "visual-api-key"
  const credentialSecret = "visual-secret-key"
  const llmKey = "visual-llm-key"
  const profile = {
    id: "11111111-1111-1111-1111-111111111111",
    email: "trader@example.com",
    full_name: "Test Trader",
    avatar_url: "",
    risk_level: "medium",
    investment_goal: "Preserve capital while validating Tier 2 tools.",
    onboarding_completed: true,
    updated_at: "2026-06-03T00:00:00.000Z",
  }
  const alert = {
    alert_id: "alert-1",
    simulation_id: "sim-1",
    alert_type: "trailing_stop_triggered",
    trigger_price: "50900.00",
    tick: { symbol: "BTCUSDT", price: "50900.00", timestamp: "2026-06-03T00:00:00.000Z" },
    metadata: { severity: "critical", ui_type: "risk" },
    mode: "simulation",
    created_at: "2026-06-03T00:01:00.000Z",
  }
  const simulation = {
    alerts: [alert],
    config: { entry_price: "50000.00", trailing_distance: "2000.00" },
    created_at: "2026-06-02T00:00:00.000Z",
    execution_intent: { enabled: false },
    last_tick_at: "2026-06-03T00:01:00.000Z",
    order_execution: null,
    runtime_state: { peak_price: "53000.00" },
    simulation_id: "sim-1",
    simulation_type: "trailing_stop",
    status: "TRIGGERED",
    symbol: "BTCUSDT",
    updated_at: "2026-06-03T00:01:00.000Z",
    user_id: profile.id,
  }
  const candles = Array.from({ length: 24 }, (_, index) => ({
    symbol: "BTCUSDT",
    provider: "binance",
    timestamp: new Date(Date.UTC(2026, 5, 1, index)).toISOString(),
    open: String(68000 + index * 35),
    high: String(68500 + index * 35),
    low: String(67500 + index * 30),
    close: String(68200 + index * 40),
    volume: String(120 + index),
  }))
  const credentials = [
    {
      id: "cred-1",
      exchange_name: "binance_testnet",
      key_label: "Binance testnet key",
      masked_value: "bnt_****_9K2A",
      permissions: ["read", "trade"],
      status: "connected",
      updated_at: "2026-06-03T00:00:00.000Z",
    },
  ]
  const consoleMessages = []

  page.on("console", (message) => consoleMessages.push(`${message.type()}: ${message.text()}`))
  await page.route("**/*", async (route) => {
    const request = route.request()
    const [path, query = ""] = request.url().split("?")
    const limitMatch = /(?:^|&)limit=([^&]+)/.exec(query)
    const limit = limitMatch ? Number(decodeURIComponent(limitMatch[1])) : 10

    if (path.includes("/auth/v1/user")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: profile.id,
          aud: "authenticated",
          role: "authenticated",
          email: profile.email,
          app_metadata: {},
          user_metadata: { full_name: profile.full_name },
          created_at: "2026-06-02T00:00:00.000Z",
          updated_at: "2026-06-02T00:00:00.000Z",
        }),
      })
      return
    }

    if (path.includes("/auth/v1/token")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          access_token: visualToken,
          refresh_token: "visual-refresh-token",
          token_type: "bearer",
          expires_in: 3600,
          expires_at: 4102444800,
          user: {
            id: profile.id,
            aud: "authenticated",
            role: "authenticated",
            email: profile.email,
            app_metadata: {},
            user_metadata: { full_name: profile.full_name },
            created_at: "2026-06-02T00:00:00.000Z",
            updated_at: "2026-06-02T00:00:00.000Z",
          },
        }),
      })
      return
    }
    if (path.includes("/auth/v1/logout")) {
      await route.fulfill({ status: 204, contentType: "application/json", body: "" })
      return
    }

    if (path.endsWith("/profiles/me")) {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(profile) })
      return
    }
    if (path.endsWith("/monitor/status")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          total_simulations: 1,
          by_status: { running: 0, triggered: 1, stopped: 0 },
          components: { backend: "ok", bot_engine: "ok" },
          timestamp: "2026-06-03T00:00:00.000Z",
        }),
      })
      return
    }
    if (path.endsWith("/credentials") && request.method() === "GET") {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(credentials) })
      return
    }
    if (path.includes("/credentials/") && request.method() === "PUT") {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(credentials[0]) })
      return
    }
    if (path.endsWith("/monitor/alerts")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ alerts: [alert], limit, total: 1 }),
      })
      return
    }
    if (path.endsWith("/bots/simulations") && request.method() === "GET") {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([simulation]) })
      return
    }
    if (path.includes("/market-data/binance/ohlcv/")) {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(candles) })
      return
    }
    if (path.endsWith("/tutor/explain")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          summary: "Visual verification explanation.",
          recommendations: ["Review alert thresholds."],
        }),
      })
      return
    }

    await route.fallback()
  })

  await page.addInitScript(() => {
      window.localStorage.setItem("tradingclaw-theme", "dark")
  })

  async function authenticate() {
    await page.goto(`${baseUrl}/login`, { waitUntil: "domcontentloaded" })
    await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => undefined)
    if (!page.url().includes("/login")) return
    const emailInput = page.getByLabel("Email")
    if (!(await emailInput.isVisible({ timeout: 2000 }).catch(() => false))) return
    await emailInput.fill("trader@example.com")
    await page.getByLabel("Password").fill("visual-password")
    await page.getByRole("button", { name: /^sign in$/i }).click()
    await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 12000 })
    await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => undefined)
    const text = await page.locator("body").innerText({ timeout: 8000 })
    if (text.includes("Sign in")) throw new Error("Visual login did not complete.")
  }

  async function openAndVerify(path, expected) {
    await page.goto(`${baseUrl}${path}`, { waitUntil: "domcontentloaded" })
    await page.waitForLoadState("networkidle", { timeout: 2000 }).catch(() => undefined)
    await page.waitForTimeout(350)
    const text = await page.locator("body").innerText({ timeout: 8000 })
    if (text.includes("Sign in") || text.includes("Unable to restore session")) {
      throw new Error(`Protected route ${path} did not render authenticated content.`)
    }
    if (expected && !text.toLowerCase().includes(expected.toLowerCase())) {
      throw new Error(`Expected ${expected} on ${path}. Body started: ${text.slice(0, 400)}`)
    }
  }

  async function capture(name, path, expected, width) {
    await page.setViewportSize({ width, height: width <= 400 ? 900 : 1000 })
    await openAndVerify(path, expected)
    await page.screenshot({ path: `${screenshotDir}/${width}-${name}.png`, fullPage: true })
  }

  const pages = [
    ["bots", "/bots", "Bots"],
    ["alerts", "/alerts", "Alerts"],
    ["journal", "/journal", "Journal"],
    ["reports", "/reports", "Reports"],
    ["settings-profile", "/settings?tab=profile", "Profile"],
    ["settings-credentials", "/settings?tab=credentials", "API Credentials"],
    ["settings-llm", "/settings?tab=llm", "AI / LLM Settings"],
    ["settings-notifications", "/settings?tab=notifications", "Notifications"],
    ["settings-appearance", "/settings?tab=appearance", "Appearance"],
  ]

  await authenticate()

  for (const [name, path, expected] of pages) {
    for (const width of [360, 768, 1440]) {
      await capture(name, path, expected, width)
    }
  }

  await page.setViewportSize({ width: 1440, height: 1000 })
  await openAndVerify("/settings?tab=credentials", "API Credentials")
  await page.getByRole("button", { name: /add credential/i }).click()
  await page.getByLabel(/api key/i).fill(credentialKey)
  await page.getByLabel(/secret key/i).fill(credentialSecret)
  await page.screenshot({ path: `${screenshotDir}/1440-settings-credentials-dialog.png`, fullPage: true })
  await page.getByRole("button", { name: /cancel/i }).click()

  await openAndVerify("/settings?tab=llm", "AI / LLM Settings")
  await page.getByLabel(/api key/i).fill(llmKey)
  await page.getByRole("button", { name: /save/i }).click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${screenshotDir}/1440-settings-llm-save-state.png`, fullPage: true })

  const serializedConsole = consoleMessages.join("\n")
  for (const secret of [visualToken, credentialKey, credentialSecret, llmKey]) {
    if (serializedConsole.includes(secret)) throw new Error(`Console output leaked ${secret}`)
  }

  const overflowReport = await page.evaluate(() => {
    const offenders = []
    for (const el of Array.from(document.querySelectorAll("body *"))) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && (rect.right > window.innerWidth + 1 || rect.left < -1)) {
        offenders.push({
          tag: el.tagName,
          text: (el.textContent || "").trim().slice(0, 80),
          right: rect.right,
          left: rect.left,
          width: rect.width,
        })
        if (offenders.length >= 10) break
      }
    }
    return offenders
  })
  if (overflowReport.length) throw new Error(`Layout overflow candidates: ${JSON.stringify(overflowReport)}`)

  console.log(JSON.stringify({ screenshots: pages.length * 3 + 2, consoleMessages: consoleMessages.length }, null, 2))
}
