# Project memory

## Product intent & audience

- **SuperSonic Trading & Banking Desk**: web app combining trading and banking with customer management ("neural" interpreted as modern/smart; treated as branding, not ML functionality).
- Audience: internal desk/banking staff managing customers, accounts, trades, and transactions.
- Single-tenant trading bank data model: customers, accounts, assets, trades, transactions (Supabase-backed).

## Brand personality & voice

- Premium, high-tech fintech feel; "SuperSonic" implies speed and futuristic confidence.
- Dark-themed, terminal-like trading aesthetic.

## Visual design & UX direction

- Dark theme with dashboard-style layout: app shell with navigation sidebar/header plus scrolling live market ticker at top.
- Three main views:
  - **Dashboard**: firm stats (AUM, active customers, 24h volume), live market board with sparkline charts, top movers, recent activity.
  - **Customers**: searchable directory table with add/edit/delete; row click opens a detail drawer plus deposit/withdrawal panel under the cash balance.
  - **Trading**: order ticket (customer, asset, buy/sell, quantity), live quotes, execution updates cash balances + ledger, plus trade blotter.
- Customer detail drawer is tabbed below the risk meter; contact details (phone, payout destination) shown alongside other customer info.
  - **Performance** tab: portfolio value over time (replaying ledger + trade history) plus asset allocation donut with color-coded legend.
  - **Trade history** tab: per-customer order trail plus separate cash transfers section with timestamps.
- Patterns to keep: modals/drawers for detail/edit flows; sparklines and donut charts; tabbed sections inside drawers; inline quick-action forms with busy/loading button states and confirmation feedback that names specifics (e.g. withdrawal confirmations state the destination).
- Live-feel interactions: simulated streaming prices, ticker tape, moving values.

## Decisions, constraints & rationale

- Supabase is the persistence layer; customers and trades survive reloads.
- Market data is simulated locally (12 seeded assets: stocks, crypto, forex, commodities, index); real feed not yet wired.
- Demo data: 6 seeded customers, seeded market assets.
- Market engine lives client-side; data access via a shared data hook tying Supabase to views.
- Cash operations (deposit/withdrawal) live in the Customers view data layer (owns the data hook); the drawer is presentational. Each operation updates balance immediately, writes a matching transaction ledger entry, and blocks withdrawals exceeding available balance.
- Customers have a **payout destination** field (free-text account label, e.g. "Chase ••••4821"): editable in add/edit customer form, displayed in the detail drawer, persisted in Supabase. Withdrawals are blocked until a payout destination is on file; withdrawal confirmations name the destination.
- Portfolio performance chart is derived by replaying full ledger + trade history — no stored time-series.
- Build and type check pass.

## Open questions & assumptions

- Wire a real market data feed? (offered, not confirmed)
- Authentication/roles not addressed — assumed single-user/internal desk for now.
- "Neural" in the product name: treated as branding; unclear if user wants actual ML/AI features.
- Tier/risk-score semantics currently heuristic/demo values.
- Deposits/withdrawals recorded as ledger entries — assumed adequate for audit; no separate approval/limit workflow.
- Payout destination is a plain text label (no account validation/verification); "modified payout destination" was interpreted as adding this capability — user may have meant something else (e.g. external payout system).
- Historical portfolio value relies on event replay; no stored historical price snapshots.