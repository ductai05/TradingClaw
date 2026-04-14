# TradingClaw
SE4AI-TradingClaw: AI agents analyze stock markets and financial transactions.

Contributors:
- Đinh Đức Tài - 23122013
- Đinh Đức Anh Khoa - 23122001
- Nguyễn Lê Hoàng Trung - 23122004
- Mai Đức Minh Huy - 23122008
- Lê Hoàng Minh Huy - 230122033

Course: CSC10011 - Software Engineering for Artificial Intelligence, AI23@HCMUS, VNUHCM

## Architecture: Web Frontend

The TradingClaw web application (`src/web`) acts as a realistic clickable prototype that currently uses mocked data via Mock Service Worker (MSW). It focuses on high performance and clean SaaS data density.

### Tech Stack
- **Framework**: Vite, React & TypeScript
- **Styling**: Tailwind CSS v4, `shadcn/ui` for primitives
- **Routing**: React Router v6
- **State**: TanStack Query v5 (server state), Zustand (UI state)
- **API Mocking**: MSW v2 (network-level interception, easily swappable with real backend)
- **Data Validation**: Zod
- **Networking**: Axios client
- **Charts**: TradingView Lightweight Charts

### Getting Started

```bash
# Navigate to the web frontend directory
cd src/web

# Install dependencies
npm install

# Start the development server (uses MSW mock handlers)
npm run dev
```

### Module Structure overview
- `src/features`: Domain-specific components, hooks, and API interactions (dashboard, bots, market, journal).
- `src/components`: Reusable shared UI components and shadcn generic elements.
- `src/mocks`: Local browser MSW initialization mapping to domain handlers to supply realistic API responses.
- `src/layouts`: Responsive wrapper frameworks encompassing Navigation elements and Shells.
