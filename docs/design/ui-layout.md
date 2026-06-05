# UI Layout Design - TradingClaw

## Tổng quan

Tài liệu này mô tả thiết kế layout cho các trang chính trong TradingClaw, dựa trên cấu trúc UI hiện tại và các best practices cho trading platform.

---

## 1. Dashboard Layout

### Cấu trúc hiện tại
- **PageHeader**: Title "Dashboard" với subtitle
- **PortfolioSummaryBar**: Thanh tóm tắt portfolio (top)
- **Grid Layout**: 4 columns trên XL screen
  - Col 1-2: PortfolioValueCard (biểu đồ giá trị portfolio)
  - Col 3: ActiveBotsGrid (grid các bot đang chạy)
  - Col 4: DashboardQuickActions (nút hành động nhanh)
  - Col 1-2: RecentAlertsTimeline (timeline alerts gần đây)
  - Col 3-4: MarketOverviewCard (2 cards cho 2 market)

### Đề xuất cải tiến

#### 1.1 Responsive Breakpoints
```
Mobile (< 768px): 1 column
Tablet (768-1024px): 2 columns
Desktop (1024-1280px): 3 columns
XL Desktop (> 1280px): 4 columns
```

#### 1.2 Widget System
```typescript
interface DashboardWidget {
  id: string
  type: 'portfolio' | 'bots' | 'alerts' | 'market' | 'quick-actions'
  size: 'small' | 'medium' | 'large'
  position: { x: number; y: number }
  collapsible: boolean
}
```

#### 1.3 Layout Grid
```
┌─────────────────────────────────────────────────────────┐
│  PageHeader: Dashboard                                  │
│  Subtitle: Portfolio, bot, alert, and market overview  │
├─────────────────────────────────────────────────────────┤
│  PortfolioSummaryBar (full width)                       │
├─────────────────────────────────────────────────────────┤
│  ┌──────────────┐ ┌──────────────┐ ┌──────────┐ ┌────┐ │
│  │ Portfolio    │ │ Portfolio    │ │ Active   │ │ QA │ │
│  │ Value Chart  │ │ Value Chart  │ │ Bots     │ │    │ │
│  │ (large)      │ │ (large)      │ │ (medium) │ │    │ │
│  └──────────────┘ └──────────────┘ └──────────┘ └────┘ │
│  ┌──────────────────────────┐ ┌──────────────────────┐ │
│  │ Recent Alerts Timeline   │ │ Market Overview (2)   │ │
│  │ (large)                  │ │ (medium)              │ │
│  └──────────────────────────┘ └──────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

#### 1.4 Components
- **PortfolioSummaryBar**: Thanh ngang với các metrics chính (Total Value, 24h Change, PnL)
- **PortfolioValueCard**: Biểu đồ line chart với thời gian selector (1D, 1W, 1M, 3M, 1Y)
- **ActiveBotsGrid**: Grid 2x2 hoặc 3x2 của bot cards với status indicators
- **DashboardQuickActions**: 4-6 nút hành động nhanh (Create Bot, View Alerts, Go to Market, etc.)
- **RecentAlertsTimeline**: Vertical timeline với color-coded alerts
- **MarketOverviewCard**: Mini chart + key metrics cho top markets

---

## 2. Market Layout

### Cấu trúc hiện tại
- **Full-width workspace** (no padding on desktop)
- **MarketWorkspace component** chứa:
  - SymbolInfoBar: Thông tin symbol
  - PriceTickerBar: Ticker giá realtime
  - CandlestickChart: Biểu đồ nến
  - TimeframeSelector: Selector timeframe
  - SymbolSearch: Search symbol
  - AISignalPanel: Panel AI signals

### Đề xuất cải tiến

#### 2.1 Layout Structure
```
┌──────────────────────────────────────────────────────────────┐
│  SymbolInfoBar: BTC/USDT  |  $67,234.50  |  +2.34%  |  Vol  │
├──────────────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────────────────┐  │
│  │  Timeframe: 1m 5m 15m 1h 4h 1D  |  Indicators: MA RSI │  │
│  ├────────────────────────────────────────────────────────┤  │
│  │                                                        │  │
│  │           Candlestick Chart (TradingView style)       │  │
│  │                                                        │  │
│  │           Volume bars at bottom                        │  │
│  │                                                        │  │
│  └────────────────────────────────────────────────────────┘  │
├──────────────────────────────────────────────────────────────┤
│  ┌──────────────────────┐  ┌──────────────────────────────┐ │
│  │  AI Signal Panel     │  │  Order Book / Depth Chart    │ │
│  │  - Buy/Sell Signals  │  │  - Bid/Ask levels            │ │
│  │  - Confidence Score  │  │  - Spread indicator          │ │
│  │  - Reasoning         │  │  - Recent trades             │ │
│  └──────────────────────┘  └──────────────────────────────┘ │
├──────────────────────────────────────────────────────────────┤
│  PriceTickerBar: Horizontal scrolling ticker               │
└──────────────────────────────────────────────────────────────┘
```

#### 2.2 Panel System
```typescript
interface MarketPanel {
  id: string
  type: 'chart' | 'orderbook' | 'ai-signals' | 'trade-history' | 'positions'
  position: 'left' | 'right' | 'bottom'
  collapsible: boolean
  resizable: boolean
}
```

#### 2.3 Components
- **SymbolInfoBar**: Info bar với symbol, price, change, volume, high/low
- **TimeframeSelector**: Button group với active state
- **CandlestickChart**: Main chart area với zoom, pan, crosshair
- **IndicatorPanel**: Dropdown để add/remove indicators (MA, RSI, MACD, Bollinger)
- **AISignalPanel**: Card với AI-generated signals
- **OrderBookPanel**: Depth chart với bid/ask levels
- **TradeHistoryPanel**: Table với recent trades
- **PositionsPanel**: List open positions cho symbol

#### 2.4 Responsive
- Mobile: Chart full width, panels stacked below
- Tablet: Chart + 1 panel side-by-side
- Desktop: Chart center, panels left/right collapsible

---

## 3. Bots Layout

### Cấu trúc hiện tại
- **PageHeader**: Title "Bots"
- **BotCreationWizard**: Wizard để tạo bot mới
- **Grid Layout**: 1-3 columns của BotCard
- **BotDetailDrawer**: Drawer chi tiết bot (slide-in)

### Đề xuất cải tiến

#### 3.1 Layout Structure
```
┌─────────────────────────────────────────────────────────┐
│  PageHeader: Bots  |  [Create Bot] [Filter] [Sort]     │
├─────────────────────────────────────────────────────────┤
│  ┌───────────────────────────────────────────────────┐ │
│  │  BotCreationWizard (collapsible)                   │ │
│  │  Step 1: Strategy  →  Step 2: Parameters  →  ...   │ │
│  └───────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────┤
│  Filter Bar: [Status▼] [Strategy▼] [Symbol▼] [Search]  │
├─────────────────────────────────────────────────────────┤
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │ Bot Card │ │ Bot Card │ │ Bot Card │ │ Bot Card │ │
│  │ - Name   │ │ - Name   │ │ - Name   │ │ - Name   │ │
│  │ - Status │ │ - Status │ │ - Status │ │ - Status │ │
│  │ - PnL    │ │ - PnL    │ │ - PnL    │ │ - PnL    │ │
│  │ - Actions│ │ - Actions│ │ - Actions│ │ - Actions│ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │ Bot Card │ │ Bot Card │ │ Bot Card │ │ Bot Card │ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
└─────────────────────────────────────────────────────────┘
│  BotDetailDrawer (slide-in from right)                  │
└─────────────────────────────────────────────────────────┘
```

#### 3.2 Bot Card Design
```typescript
interface BotCardProps {
  bot: Bot
  onClick: () => void
}

// Card content:
// - Top: Bot name + status badge (running/stopped/error)
// - Middle: Key metrics (PnL, Win Rate, Total Trades)
// - Bottom: Action buttons (Start/Stop, Edit, Delete)
// - Hover: Show quick stats tooltip
```

#### 3.3 Components
- **BotCreationWizard**: Multi-step wizard với progress bar
- **BotFilterBar**: Filter dropdowns + search input
- **BotCard**: Card với glass surface styling
- **BotDetailDrawer**: Side drawer với tabs (Overview, Performance, Logs, Settings)
- **BotPerformanceSummary**: Mini charts và stats
- **SimulationHistoryTimeline**: Timeline của simulation runs

#### 3.4 View Modes
- **Grid View**: Default, 2-3 columns
- **List View**: Table với sortable columns
- **Compact View**: Smaller cards, more per row

---

## 4. Alerts Layout

### Cấu trúc hiện tại
- **PageHeader**: Title "Alerts" + AlertLimitControls
- **List Layout**: Vertical list của Alert cards
- **Real-time updates**: Toast notifications cho new alerts

### Đề xuất cải tiến

#### 4.1 Layout Structure
```
┌─────────────────────────────────────────────────────────┐
│  PageHeader: Alerts  |  [Limit: 50▼] [Filter] [Mark All]│
├─────────────────────────────────────────────────────────┤
│  Filter Bar: [Type▼] [Severity▼] [Symbol▼] [Date Range]│
├─────────────────────────────────────────────────────────┤
│  ┌───────────────────────────────────────────────────┐ │
│  │ Alert Card (severity-colored border)               │ │
│  │ [ICON] BTC/USDT: Price alert triggered            │ │
│  │        Simulation: sim-123  |  2 min ago          │ │
│  │        [View Details] [Dismiss] [Acknowledge]     │ │
│  └───────────────────────────────────────────────────┘ │
│  ┌───────────────────────────────────────────────────┐ │
│  │ Alert Card                                         │ │
│  └───────────────────────────────────────────────────┘ │
│  ...                                                  │
├─────────────────────────────────────────────────────────┤
│  Pagination: [Prev] Page 1 of 5 [Next]                 │
└─────────────────────────────────────────────────────────┘
```

#### 4.2 Alert Card Design
```typescript
interface AlertCardProps {
  alert: Alert
  onDismiss: () => void
  onAcknowledge: () => void
  onViewDetails: () => void
}

// Severity colors:
// - Critical: Red border + icon
// - Warning: Amber border + icon
// - Info: Blue border + icon
// - Success: Green border + icon
```

#### 4.3 Components
- **AlertLimitControls**: Dropdown/select cho limit
- **AlertFilterBar**: Multi-filter với date range picker
- **AlertCard**: Card với severity styling
- **AlertDetailModal**: Modal với full alert details
- **AlertBulkActions**: Select all + bulk dismiss/acknowledge
- **AlertStatsBar**: Summary stats (total, unread, critical)

#### 4.4 Grouping Options
- **By Time**: Grouped by hour/day
- **By Type**: Price, Volume, Strategy, System
- **By Symbol**: Grouped by trading pair
- **By Severity**: Critical, Warning, Info

---

## 5. Journal Layout

### Cấu trúc hiện tại
- **PageHeader**: Title "Journal"
- **EmptyState**: Placeholder cho journal entries

### Đề xuất cải tiến

#### 5.1 Layout Structure
```
┌─────────────────────────────────────────────────────────┐
│  PageHeader: Journal  |  [New Entry] [Filter] [Export] │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┬───────────────────────────────────────┐│
│  │             │  ┌─────────────────────────────────┐  ││
│  │  Calendar   │  │  Journal Entry Editor           │  ││
│  │  Sidebar    │  │  - Date/Time                   │  ││
│  │  - Month    │  │  - Symbol                      │  ││
│  │  - Week     │  │  - Trade Type (Long/Short)     │  ││
│  │  - Day      │  │  - Entry/Exit Price            │  ││
│  │  - Entries  │  │  - Position Size               │  ││
│  │  (marked)  │  │  - PnL                         │  ││
│  │             │  │  - Notes (rich text)           │  ││
│  │             │  │  - Screenshots                 │  ││
│  │             │  │  - Tags                        │  ││
│  │             │  │  - AI Tutor Feedback           │  ││
│  │             │  └─────────────────────────────────┘  ││
│  │             │                                       ││
│  │             │  ┌─────────────────────────────────┐  ││
│  │             │  │  AI Tutor Panel                 │  ││
│  │             │  │  - Analysis of trade            │  ││
│  │             │  │  - Suggestions                   │  ││
│  │             │  │  - Pattern recognition           │  ││
│  │             │  └─────────────────────────────────┘  ││
│  └─────────────┴───────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

#### 5.2 Components
- **CalendarSidebar**: Month/week/day view với marked entries
- **JournalEntryEditor**: Form với rich text editor
- **JournalEntryList**: List view của entries
- **AITutorPanel**: AI-powered analysis và feedback
- **JournalStats**: Stats overview (win rate, avg PnL, etc.)
- **TagManager**: Tag system cho categorization

#### 5.3 Entry Card Design
```typescript
interface JournalEntry {
  id: string
  date: Date
  symbol: string
  type: 'long' | 'short'
  entryPrice: number
  exitPrice: number
  pnl: number
  notes: string
  screenshots: string[]
  tags: string[]
  aiFeedback?: string
}
```

---

## 6. Reports Layout

### Cấu trúc hiện tại
- **PageHeader**: Title "Reports"
- **EmptyState**: Placeholder cho reports

### Đề xuất cải tiến

#### 6.1 Layout Structure
```
┌─────────────────────────────────────────────────────────┐
│  PageHeader: Reports  |  [Generate] [Export] [Schedule]│
├─────────────────────────────────────────────────────────┤
│  ┌───────────────────────────────────────────────────┐ │
│  │  Report Period Selector                            │ │
│  │  [This Week] [Last Week] [This Month] [Custom]     │ │
│  └───────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────┤
│  ┌──────────────────┬────────────────────────────────┐ │
│  │  Summary Cards   │  Performance Chart             │ │
│  │  - Total PnL      │  - PnL over time               │ │
│  │  - Win Rate      │  - Win/Loss ratio              │ │
│  │  - Total Trades   │  - Drawdown chart              │ │
│  │  - Avg Trade      │                                │ │
│  └──────────────────┴────────────────────────────────┘ │
├─────────────────────────────────────────────────────────┤
│  ┌───────────────────────────────────────────────────┐ │
│  │  Detailed Tables                                  │ │
│  │  Tabs: [Trades] [Bots] [Alerts] [Journal]        │ │
│  │                                                   │ │
│  │  Table with sortable columns, filters, export    │ │
│  └───────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────┤
│  ┌───────────────────────────────────────────────────┐ │
│  │  AI Insights                                     │ │
│  │  - Pattern analysis                              │ │
│  │  - Improvement suggestions                       │ │
│  │  - Risk assessment                               │ │
│  └───────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

#### 6.2 Components
- **ReportPeriodSelector**: Button group + custom date range
- **SummaryCards**: Grid của key metrics
- **PerformanceChart**: Multi-line chart với multiple metrics
- **DetailedTable**: Data table với sorting/filtering/export
- **AIInsightsPanel**: AI-generated insights
- **ReportScheduler**: Schedule recurring reports

#### 6.3 Report Types
- **Weekly Report**: 7-day performance summary
- **Monthly Report**: 30-day performance summary
- **Bot Performance**: Per-bot analysis
- **Strategy Analysis**: Strategy effectiveness
- **Risk Report**: Risk metrics và exposure

---

## 7. Settings Layout

### Cấu trúc hiện tại
- **PageHeader**: Title "Settings"
- **Tabbed Interface**: 5 tabs (Profile, Credentials, LLM, Notifications, Appearance)
- **GlassSurface**: Container với sidebar navigation

### Đề xuất cải tiến

#### 7.1 Layout Structure
```
┌─────────────────────────────────────────────────────────┐
│  PageHeader: Settings                                    │
├─────────────────────────────────────────────────────────┤
│  ┌──────────────┬───────────────────────────────────────┐│
│  │              │  ┌─────────────────────────────────┐  ││
│  │  Sidebar     │  │  Profile Tab                   │  ││
│  │  Navigation  │  │  - Avatar upload               │  ││
│  │              │  │  - Full name                    │  ││
│  │ [Profile]   │  │  - Email                        │  ││
│  │ [Credentials]│  │  - Risk preference             │  ││
│  │ [AI/LLM]    │  │  - Timezone                     │  ││
│  │ [Notifications]│  - Language                    │  ││
│  │ [Appearance]│  │  [Save Changes]                 │  ││
│  │              │  └─────────────────────────────────┘  ││
│  │              │                                       ││
│  │              │  (Other tabs similar structure)       ││
│  └──────────────┴───────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

#### 7.2 Tab Contents

**Profile Tab:**
- Avatar upload với preview
- Personal information form
- Risk preference slider (Conservative → Aggressive)
- Timezone selector
- Language selector

**Credentials Tab:**
- Connected exchanges list
- Add new credential form
- Credential management (edit/delete/test)
- Masked API keys với show/hide toggle
- Last used timestamp

**AI/LLM Tab:**
- LLM provider selection (OpenAI, Anthropic, etc.)
- API key input
- Model selection
- Temperature slider
- Max tokens setting
- System prompt customization

**Notifications Tab:**
- Email notifications toggle
- Push notifications toggle
- Alert types checkboxes
- Frequency settings
- Quiet hours

**Appearance Tab:**
- Theme selector (Light/Dark/System)
- Accent color picker
- Font size slider
- Compact mode toggle
- Animation preferences

#### 7.3 Components
- **SettingsSidebar**: Vertical navigation với icons
- **SettingsTabContent**: Content area cho mỗi tab
- **CredentialCard**: Card cho mỗi connected exchange
- **ThemePreview**: Live preview của theme changes
- **NotificationTest**: Send test notification button

---

## 8. Profile Layout

### Cấu trúc hiện tại
- **PageHeader**: Title "Profile"
- **ProfileForm**: Form với profile fields
- **Error/Loading states**: Protected workflow states

### Đề xuất cải tiến

#### 8.1 Layout Structure
```
┌─────────────────────────────────────────────────────────┐
│  PageHeader: Profile  |  [View Public Profile]         │
├─────────────────────────────────────────────────────────┤
│  ┌──────────────────┬────────────────────────────────┐ │
│  │  Avatar Section  │  Profile Form                   │ │
│  │  - Large avatar  │  - Full name                    │ │
│  │  - Upload button │  - Email                        │ │
│  │  - Remove button │  - Phone (optional)            │ │
│  │                  │  - Bio                          │ │
│  │  Stats:          │  - Risk preference              │ │
│  │  - Member since  │  - Trading experience           │ │
│  │  - Total trades  │  - Timezone                     │ │
│  │  - Win rate      │                                │ │
│  └──────────────────┴────────────────────────────────┘ │
├─────────────────────────────────────────────────────────┤
│  ┌───────────────────────────────────────────────────┐ │
│  │  Risk Assessment Section                          │ │
│  │  - Current risk level                             │ │
│  │  - Risk tolerance quiz                             │ │
│  │  - Recommended settings                            │ │
│  └───────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────┤
│  ┌───────────────────────────────────────────────────┐ │
│  │  Account Security                                  │ │
│  │  - Password change                                 │ │
│  │  - 2FA settings                                     │ │
│  │  - Active sessions                                  │ │
│  │  - Login history                                   │ │
│  └───────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

#### 8.2 Components
- **AvatarSection**: Avatar upload với preview
- **ProfileStats**: Stats cards cho user metrics
- **ProfileForm**: Form với validation
- **RiskAssessment**: Quiz/slider cho risk tolerance
- **SecuritySection**: Password change, 2FA, sessions
- **ActivityHistory**: Timeline của account activity

---

## 9. Common Layout Patterns

### 9.1 Page Structure
```typescript
interface PageLayout {
  header: {
    title: string
    subtitle?: string
    actions?: React.ReactNode[]
  }
  filters?: React.ReactNode
  content: React.ReactNode
  pagination?: React.ReactNode
}
```

### 9.2 Card Pattern
```typescript
interface CardProps {
  title?: string
  subtitle?: string
  actions?: React.ReactNode
  children: React.ReactNode
  variant?: 'default' | 'glass' | 'elevated'
  size?: 'small' | 'medium' | 'large'
  collapsible?: boolean
}
```

### 9.3 Grid System
```typescript
// Responsive grid utilities
const gridCols = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
}
```

### 9.4 Loading States
- **PageSkeleton**: Full page skeleton
- **CardSkeleton**: Card placeholder
- **TableSkeleton**: Table rows placeholder
- **ChartSkeleton**: Chart area placeholder

### 9.5 Error States
- **ErrorState**: Generic error với retry
- **EmptyState**: Empty data state với CTA
- **OfflineState**: Network error state
- **UnauthorizedState**: Auth error state

---

## 10. Responsive Design Guidelines

### 10.1 Breakpoints
```css
/* Mobile First Approach */
/* Default: < 640px (mobile) */
/* sm: 640px - 768px (large mobile) */
/* md: 768px - 1024px (tablet) */
/* lg: 1024px - 1280px (desktop) */
/* xl: 1280px - 1536px (large desktop) */
/* 2xl: > 1536px (extra large) */
```

### 10.2 Mobile Adaptations
- **Sidebar**: Hidden, replaced by BottomNav
- **Topbar**: Simplified, search collapsed
- **Grid**: 1 column default
- **Cards**: Full width, stacked
- **Tables**: Horizontal scroll or card view
- **Modals**: Full screen on mobile
- **Drawers**: Bottom sheet on mobile

### 10.3 Touch Targets
- Minimum 44x44px for buttons
- Spacing between interactive elements
- Swipe gestures for navigation
- Pull-to-refresh for data lists

---

## 11. Accessibility Guidelines

### 11.1 Keyboard Navigation
- Tab order logical
- Focus indicators visible
- Skip to main content link
- Keyboard shortcuts documented

### 11.2 Screen Reader Support
- ARIA labels on interactive elements
- Semantic HTML structure
- Alt text for images
- Live regions for dynamic content

### 11.3 Color Contrast
- WCAG AA compliant (4.5:1 for text)
- Color not sole indicator of state
- Focus on glass surface readability

---

## 12. Performance Considerations

### 12.1 Code Splitting
- Lazy load feature pages
- Split by route
- Dynamic imports for heavy components

### 12.2 Virtualization
- Virtual lists for long data
- Windowed rendering for charts
- Lazy loading images

### 12.3 Caching
- React Query for API caching
- Local storage for preferences
- Service worker for offline support

---

## 13. Implementation Priority

### Phase 1: Core Layouts (High Priority)
1. **Dashboard**: Enhance existing layout with better grid
2. **Market**: Implement panel system with resizable panels
3. **Bots**: Add filter bar and view modes
4. **Alerts**: Add grouping and bulk actions

### Phase 2: New Features (Medium Priority)
1. **Journal**: Implement full journal system
2. **Reports**: Implement reporting system
3. **Settings**: Enhance tabbed interface
4. **Profile**: Add security section

### Phase 3: Polish (Low Priority)
1. **Widget System**: Draggable dashboard widgets
2. **Customization**: User-customizable layouts
3. **Advanced Charts**: More chart types
4. **AI Features**: Enhanced AI integration

---

## 14. Component Library

### 14.1 Shared Components
- `PageHeader`: Standard page header
- `Card`: Reusable card component
- `DataTable`: Sortable/filterable table
- `FilterBar`: Consistent filter interface
- `EmptyState`: Empty data state
- `ErrorState`: Error state with retry
- `LoadingSkeleton`: Loading placeholder

### 14.2 Layout Components
- `Grid`: Responsive grid wrapper
- `Panel`: Collapsible/resizable panel
- `Drawer`: Side drawer
- `Modal`: Dialog modal
- `Tabs`: Tab navigation
- `Wizard`: Multi-step wizard

### 14.3 Feature Components
- `BotCard`: Bot display card
- `AlertCard`: Alert display card
- `JournalEntry`: Journal entry card
- `MarketChart`: Trading chart
- `PerformanceChart`: Performance visualization

---

## 15. Design Tokens

### 15.1 Spacing
```css
--spacing-xs: 0.25rem;  /* 4px */
--spacing-sm: 0.5rem;   /* 8px */
--spacing-md: 1rem;     /* 16px */
--spacing-lg: 1.5rem;   /* 24px */
--spacing-xl: 2rem;     /* 32px */
--spacing-2xl: 3rem;    /* 48px */
```

### 15.2 Border Radius
```css
--radius-sm: 0.25rem;   /* 4px */
--radius-md: 0.5rem;    /* 8px */
--radius-lg: 0.75rem;   /* 12px */
--radius-xl: 1rem;      /* 16px */
--radius-full: 9999px;
```

### 15.3 Shadows
```css
--shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
--shadow-md: 0 4px 6px rgba(0,0,0,0.1);
--shadow-lg: 0 10px 15px rgba(0,0,0,0.1);
--shadow-xl: 0 20px 25px rgba(0,0,0,0.15);
```

### 15.4 Glass Surface
```css
--glass-bg: rgba(255, 255, 255, 0.7);
--glass-border: rgba(255, 255, 255, 0.1);
--glass-blur: 12px;
```

---

## 16. Next Steps

1. **Review and approve** this design document
2. **Create component specifications** for each page
3. **Implement Phase 1 layouts** starting with Dashboard
4. **Test responsive behavior** across breakpoints
5. **Gather user feedback** and iterate
6. **Document component usage** in Storybook

---

## Appendix

### A. Current Component Inventory
- [x] PageHeader
- [x] Sidebar
- [x] Topbar
- [x] BottomNav
- [x] Card
- [x] Button
- [x] Input
- [x] EmptyState
- [x] ErrorState
- [x] LoadingSpinner
- [x] GlassSurface
- [x] FilterBar
- [x] DataTable
- [x] StatusBadge
- [x] ViewModeToggle
- [x] CardSkeleton
- [x] AddCredentialDialog
- [x] CredentialManagement
- [x] CredentialConfirmDialog
- [x] LLMProviderConfig: AI / LLM Settings provider picker, password key input, model selector, temperature slider, max tokens, safe unsupported credential gap state
- [x] LLMUsageLimits: AI / LLM Settings limit window, USD budget, soft and hard thresholds, unlimited mode, current summary
- [x] LLMUsageDashboard: AI / LLM Settings mock usage cards, manual refresh, green/yellow/red utilization bar
- [x] LLMUsageLog: AI / LLM Settings local merge-compatible usage table with filter and empty state

#### Tier 2 UI Redesign Page Updates
- [x] Bots: status, strategy, symbol, and search filters with grid/list view modes.
- [x] Alerts: severity, type, symbol, and date filters with counts, bulk actions, and pagination.
- [x] Journal: local entry form, marked-date sidebar, searchable entries, and AI Tutor feedback panels.
- [x] Settings: Profile, API Credentials, AI / LLM, Notifications, and Appearance tab polish, with credential creation supplied by the integrated Credential Flow.

#### Reports API Integration Notes
- Reports uses feature-local real data hooks under `src/web/src/features/reports/api/` for OHLCV candles, monitor alerts, bot simulations, and sentiment placeholder state.
- The Reports period selector supports This Week, Last Week, This Month, and Custom, with the selected period driving the candle query settings and visible period context.
- Reports panels render loading skeletons for chart and table surfaces while API requests are pending.
- Reports panels render empty states for no candles, no monitor alerts, no bot simulations, and no real sentiment API.
- `VITE_USE_MOCK_DATA=true` enables the Reports demo fallback from `reports-mock-data.ts`; real-mode API failures are shown as panel states instead of silently substituting demo data.

### B. Missing Components
- [ ] Panel (resizable)
- [ ] Calendar reusable component
- [ ] RichTextEditor
- [ ] Chart components
- [ ] Wizard reusable component
- [ ] Timeline

#### Reports API Follow-up Notes
- A reusable calendar component is still missing for future custom date-range input; the current Reports Custom period uses a deterministic default range.
- A real sentiment API remains unavailable; the Reports sentiment panel intentionally shows an empty state in real data mode.

#### AI / LLM Settings Follow-up Notes
- [ ] Real LLM credential persistence for OpenAI, Anthropic, Google AI, Groq, and Ollama - backend credential validation currently accepts only `binance` and `binance_testnet`
- [ ] Real LLM usage read API - AI / LLM Settings currently uses mock or empty data pending a backend reader for `llm_token_logs`

### C. References
- TailwindCSS documentation
- shadcn/ui components
- Radix UI primitives
- Lucide icons
- TradingView charting library

### D. Profile Onboarding Addendum
- **Route**: `/onboarding` is an auth-protected route outside the main app shell.
- **Missing profile behavior**: `GET /api/v1/profiles/me` returning 404 redirects to `/onboarding`; the frontend must not auto-create a default profile.
- **Existing profile behavior**: Users with an existing profile skip onboarding and continue to Dashboard or the requested protected route.
- **Wizard steps**: Welcome and full name, optional avatar, risk level, investment goal, review and confirm.
- **Required fields**: Full name, risk level, and investment goal. Avatar is optional and can be skipped.
- **Avatar preview**: Drag/drop or file picker shows a circular local preview. Permanent Supabase Storage persistence is deferred until a bucket and policies are defined.
- **Risk level UI**: Conservative, Balanced, and Aggressive cards map to `low`, `medium`, and `high`.
- **Create action**: `POST /api/v1/profiles/me` runs only from Review and Confirm and sends `onboarding_completed: true`.
- **Visual style**: Use one glass-style wizard surface, compact stepper, clear validation copy, smooth reduced-motion-safe transitions, and mobile single-column stacking.
- **Responsive constraints**: No horizontal scrolling at mobile widths; step labels, buttons, and review values must fit within their containers.
