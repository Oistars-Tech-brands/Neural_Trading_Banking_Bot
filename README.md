# Neural Trading & Banking Bot

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=111827)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=111827)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

SuperSonic is a full-screen trading and banking desk for managing customers, cash accounts, simulated market quotes, and trade activity. It combines a responsive React interface with a Supabase-backed data model.

> [!WARNING]
> This application is a demonstration/prototype. Market quotes are generated locally and are not real market data. The included Supabase policies currently permit anonymous and authenticated full CRUD access. Do not use production customer or financial data without first adding authentication, authorization, audit logging, and server-side controls.

## Features

- Live-style ticker and randomized market sparklines
- Customer creation, editing, status, tier, risk score, and payout destination
- Cash deposits and withdrawals with transaction history
- Buy and sell order tickets with account-balance checks
- Asset board, trade blotter, top movers, and recent activity
- Supabase schema, indexes, constraints, and Row Level Security migrations

## Interface

<table>
  <tr>
    <td width="50%"><img src="docs/images/dashboard.svg" alt="Trading dashboard overview" /></td>
    <td width="50%"><img src="docs/images/customers.svg" alt="Customer management view" /></td>
  </tr>
  <tr>
    <td><img src="docs/images/trading.svg" alt="Trading terminal view" /></td>
    <td><img src="docs/images/architecture.svg" alt="Application architecture" /></td>
  </tr>
</table>

<p align="center">
  <img src="docs/images/setup.svg" alt="Setup and deployment flow" width="75%" />
</p>

## Architecture

| Area | Technology |
| --- | --- |
| UI | React 18, TypeScript, Lucide icons |
| Styling | Tailwind CSS |
| Build | Vite 7 |
| Data | Supabase PostgreSQL and Data API |
| Live quotes | Browser-side random-walk simulation |

```text
Browser
  ├── React views: Dashboard, Customers, Trading
  ├── Market engine: simulated prices and sparklines
  └── Supabase client
           │
           ▼
Supabase PostgreSQL
  ├── customers
  ├── accounts
  ├── assets
  ├── trades
  └── transactions
```

## Getting Started

### Prerequisites

- Node.js 20.19+ or 22.12+
- npm
- A Supabase project

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Set:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Use the Supabase **Project URL** and **anon/public** key only for the browser client. Never commit service-role keys or database passwords.

### 3. Apply database migrations

Use the Supabase CLI:

```bash
npx supabase login
npx supabase init
npx supabase link --project-ref your-project-ref
npx supabase db push
```

Alternatively, run all SQL files in `supabase/migrations/` through the Supabase SQL Editor, in timestamp order.

### 4. Start the app

```bash
npm run dev
```

Open the local URL printed by Vite.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript validation |
| `npm run lint` | Run ESLint |

## Database Model

- `customers`: identity, contact details, tier, status, risk score, payout destination
- `accounts`: customer currency balances
- `assets`: tradable instruments and base prices
- `trades`: customer buy/sell executions
- `transactions`: deposits, withdrawals, fees, and settlements

Customer deletion cascades to accounts, trades, and transactions.

## Security

Review [SECURITY.md](docs/SECURITY.md) before deployment. The current prototype has intentionally permissive Supabase RLS policies for shared demo access.

## ProGuard

This is a browser application and does not directly run Android/ProGuard. `proguard-rules.pro` is included as a deployment reference for projects that package or wrap the application in Android WebView or are sharing Java/Kotlin modules. See [the rule file](proguard-rules.pro) before enabling shrinking or obfuscation.

## Disclaimer

Neural Trading & Banking Bot is for software demonstration only. It does not provide investment advice, brokerage, banking, settlement, custody, or regulatory compliance.
