# TradingClaw Software Architecture

> **Source**: Migrated from `docs/architecture/overview.md` on 2026-05-23.
> **Backend code root**: `src/apps/` (not `backend/app/`)

*(Software Architecture Documentation)*

## 1. Architecture Overview

The **TradingClaw** system is designed around an extended **MVC (Model - View - Controller)** model, adapted for service-oriented architecture and real-time data processing.

The architecture divides the system into four main layers: **External Components, VIEW Layer (API & Communication), CONTROLLER Layer (Logic Orchestration), and MODEL Layer (Data & AI Logic)**. This separation supports strong modularity, maintainability, and scalability, especially when integrating AI agents.

---

## 2. System Components

### 2.1 External Components

These are entities that interact with the TradingClaw backend but are outside the direct control of the core backend.

* **Trader / Admin UI (Vite + React 19 + TypeScript):** Web user interface built with Vite + React 19 + TypeScript. It connects to the backend through HTTP (REST) and WebSockets, and displays TradingView charts, the AI chatbot, and dashboards.
* **Market Data APIs (Binance / VNDirect):** Third-party market data sources that provide tick data and real-time order book information.
* **External LLMs (Groq / OpenRouter / Gemini / OpenAI):** External large language model services. The system calls these APIs through the fallback chain `Groq -> OpenRouter -> Gemini -> OpenAI -> rule-based` (see [`docs/backend/api/llm-providers.md`](../api/llm-providers.md)) to perform natural language processing tasks instead of self-hosting models, which reduces infrastructure cost.

### 2.2 VIEW Layer (API & Presentation Layer)

In the TradingClaw backend architecture, the "View" layer acts as the communication gateway through API endpoints. It receives requests and returns data. This layer is built with **FastAPI**.

* **REST Endpoints:** Handle traditional HTTP requests such as GET, POST, PUT, and DELETE. Examples include `GetRiskAlerts` for retrieving risk alerts and `LogOrder` for recording trading orders.
* **WebSocket Endpoints:** Handle persistent bidirectional connections for low-latency data transmission (<1s). Channels include `StreamUserData` for user data streams and `TickData` for market price streams.

### 2.3 CONTROLLER Layer (Business Logic & Orchestration Layer)

This layer is the orchestration center of the application. It handles core business logic and coordinates AI agents.

* **Application Controller (Main Logic Coordinator):** Receives requests or data from the View layer and acts as the central logic router, distributing tasks to sub-controllers or background tasks.
* **FastAPI Background Tasks:** Handle heavy asynchronous tasks, such as news aggregation and behavior logging, so the main user-serving thread is not blocked.
* **Agent Orchestrator (LangGraph State Manager):** Manages state and execution flow for AI agents. LangGraph helps the Insight, Tutor, and Monitor agents coordinate, handle faults, and fall back when necessary.
* **Risk & Order Controller:** Manages trading rules through the engine bot. It is responsible for complex orders such as *Trailing Stop* and *OCO*, and for triggering **RiskGuard** during extreme market volatility.
* **Backtest Controller (Strategy Simulation):** Coordinates the paper-trading simulation environment, allowing users to test strategies against historical data without financial risk.

### 2.4 MODEL Layer (Data & AI Logic Layer)

The TradingClaw Model layer stores conventional data and also contains AI processing logic.

* **AI Logic Models (LangChain):**
  * **TradingClaw-Insight (Sentiment & XAI):** Analyzes market sentiment, produces forecasts, and generates explainable AI outputs for users. See [`services/agents/insight-agent.md`](../services/agents/insight-agent.md).
  * **TradingClaw-Tutor (Behavioral Analysis):** Analyzes user trading data to identify psychological weaknesses such as FOMO or panic behavior. See [`services/agents/tutor-agent.md`](../services/agents/tutor-agent.md).
  * *These modules communicate directly with External LLMs through API calls.*
* **Database (PostgreSQL / Supabase):** Core relational database management system. Migrations live at `src/db/`. See [`database-design.md`](database-design.md).
* **Specific Data Models:** Provide structures mapped to database entities:
  * `Order/Journal Model`: Stores trading journals and order information.
  * `Market Data Model`: Stores price history, technical indicators, and sentiment scores.
  * `User Model`: Manages user information, AES-256 encrypted API keys, and behavioral analysis profiles.

---

## 3. Data Flow and Core Interactions

Based on the architecture diagram, the main data flows operate as follows:

1. **Market Data Stream:**
   * `Market Data APIs` push `Tick Data` into `WebSocket Endpoints` in the VIEW layer.
   * Data passes through the `Application Controller` and is processed asynchronously by `FastAPI Background Tasks`.
   * Processed data is stored in the `Market Data Model` and streamed directly into `AI Logic Models` for sentiment analysis and forecasting.
2. **Trader Request / Order Processing Flow:**
   * The user interacts with the `UI (Vite + React)` and sends requests through HTTP/WebSockets to `Endpoints`.
   * The `Application Controller` receives the request and calls the `Agent Orchestrator` for Q&A/advisory requests or the `Risk & Order Controller` for order placement.
   * For trading orders, the Controller checks `RiskGuard`, then updates status in the `Order/Journal Model` in the database.
3. **AI Analysis Flow:**
   * When analysis is required, the `Agent Orchestrator` or `Background Tasks` activates `AI Logic Models`.
   * These models (`TradingClaw-Insight` / `Tutor`) prepare the prompt and context, then perform `API Calls` to `External LLMs`.
   * Results are stored in the `MODEL (PostgreSQL)` layer and routed back through the `Application Controller` to the user via WebSocket or REST.

---

## 4. Architectural Highlights

* **Separation of AI logic and system logic:** Encapsulating `AI Logic Models` and managing them through the `Agent Orchestrator (LangGraph)` keeps the backend (FastAPI) stable even when third-party LLM APIs fail because of timeouts or rate limits.
* **Asynchronous processing:** The combination of WebSockets and `FastAPI Background Tasks` satisfies key non-functional requirements for chart latency below 1 second and alert delivery below 2 seconds.
* **Security & risk reduction:** `Risk & Order Controller` modules are independent gates. Every buy/sell signal must pass through this checkpoint before it is persisted or executed, supporting the "No Withdrawal" and "Risk Guard" criteria.

## Unit Test References

- Architecture integration tests: `src/apps/tests/test_architecture.py`
- Controller routing tests: `src/apps/tests/test_controllers.py`

## Demo Procedure

1. Start the backend: `uvicorn src.apps.main:app --reload`
2. Open `/docs` for the Swagger UI
3. Verify `/health` returns `200 OK`
4. Check component connectivity via the health endpoint
