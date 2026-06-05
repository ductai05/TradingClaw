# Data Model: Reports API Integration

## ReportPeriod

Represents the selected reporting period.

Fields:

- `value`: `this-week`, `last-week`, `this-month`, or `custom`
- `label`: user-visible period label
- `interval`: candle interval for market data requests
- `limit`: maximum candle count for the selected period
- `rangeLabel`: user-visible range context

Validation:

- `value` must be one of the four supported options.
- `custom` must still provide a deterministic default range when custom inputs are incomplete.

## ReportCandle

Represents one normalized candle returned by the market data backend and used by the forecast chart.

Fields:

- `time`: Unix timestamp in seconds
- `open`: numeric opening price
- `high`: numeric high price
- `low`: numeric low price
- `close`: numeric closing price
- `volume`: numeric volume

Validation:

- Numeric fields must be finite numbers.
- Invalid or missing required fields produce a malformed-response state.

## PriceForecast

Represents the existing forecast chart data contract.

Fields:

- `time`: Unix timestamp in seconds
- `price`: observed price
- `predictedPrice`: display forecast value derived from the latest available candle context
- `upperBand`: display confidence upper band
- `lowerBand`: display confidence lower band

Validation:

- Values must be finite numbers.
- Real-mode prices must be derived from candles, not fabricated from unrelated mock data.

## ReportAlert

Represents a monitor alert shown by the anomaly panel.

Fields:

- `id`: alert id
- `time`: Unix timestamp in seconds
- `price`: trigger price if available
- `severity`: `high`, `medium`, or `low`
- `description`: visible alert description
- `symbol`: optional symbol context
- `status`: optional alert or mode context

Validation:

- Missing optional fields fall back to clear display text.
- Missing required identifiers or invalid dates produce malformed-response state.

## ReportSignal

Represents a bot simulation shown by the signal history table.

Fields:

- `id`: simulation id
- `time`: ISO timestamp
- `symbol`: simulation symbol
- `type`: `BUY` or `SELL`
- `confidence`: numeric display confidence from available simulation state
- `model`: display source label
- `explanation`: visible summary derived from simulation state and alerts
- `status`: simulation status

Validation:

- Missing optional performance details use neutral display values.
- Missing required identifiers, symbol, status, or timestamps produce malformed-response state.

## SentimentState

Represents sentiment panel state.

Fields:

- `points`: sentiment entries when mock mode is enabled
- `status`: `mock`, `empty`, `loading`, or `error`
- `message`: visible explanation for empty or unavailable sentiment

Validation:

- Real mode with no sentiment source returns empty state.
- Mock mode may use existing `MOCK_SENTIMENT`.

## ReportPanelState

Represents per-panel rendering status.

Fields:

- `isLoading`: request is pending
- `isError`: request failed or response is malformed
- `isEmpty`: valid response has no displayable data
- `isMock`: data comes from explicit mock mode
- `error`: normalized error when present

State Transitions:

- Loading to loaded when valid data exists.
- Loading to empty when valid response has no data.
- Loading to error when API failure, unauthorized response, or malformed response occurs.
- Mock mode bypasses real API requests and returns loaded mock data.
