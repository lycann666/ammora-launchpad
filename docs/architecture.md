# Architecture

## Overview

My Launchpad is a Next.js 15 App Router application (React 19, strict
TypeScript, Node 24) with a single-process local stack: the Next.js server
serves the UI and the API routes, a JSON file store under `./data` persists
drafts/settings/journal/uploads/metadata, and an in-process worker handles
bounded discovery. No cloud account, public domain or paid service is needed
for local review.

```
Browser ──► Next.js (App Router, :3000)
              ├─ app/ routes (27 pages, server + client components)
              ├─ app/api/* (health, tokens, curve, upload, metadata, ops,
              │   settings, operator auth, launch policy)
              ├─ lib/sdk-adapters.ts ──► viem public client ──► GIWA Sepolia RPC
              │     (ALCClient curve reads/quotes, deployment verification)
              ├─ lib/storage-adapter.ts ──► ./data/uploads + ./data/metadata
              │     (local provider; Cloudinary/Supabase/Pinata gated)
              └─ lib/store.ts ──► ./data/*.json (settings, ops journal, seed)
```

## Modes

- **DEMO** (`NEXT_PUBLIC_APP_MODE=demo`): deterministic fixtures from
  `lib/demo-data.ts`, preview scenario selector (visitor/holder/creator/
  recipient/operator — fictional personas, never a wallet session). No
  transaction is ever sent; review flows end in a labeled demo state.
- **GIWA** (`NEXT_PUBLIC_APP_MODE=giwa`): real reads through
  `lib/sdk-adapters.ts` and a connected wallet. Missing feeds show honest
  setup-required states; demo fixtures are never used as fallback.

## Key modules

| Area | Implementation |
| --- | --- |
| Config | `lib/config.ts` — chain 91342, SDK 0.3.9, Standard 6.5 WETH target, blocked Config #6 |
| Amounts | `lib/amounts.ts` — bigint/parseUnits/formatUnits, fee splits (bps), allocation reconciliation |
| Graduation | `lib/graduation.ts` — curve+migration budget invariants, Standard proposal, Config qualification |
| SDK | `lib/sdk-adapters.ts` — ALCClient reads/quotes, migration preflight, deployment verification, capability records |
| Charts | `lib/charts.ts` — deterministic candle adapter (Lightweight preview; same adapter feeds Advanced later) |
| Wallet | `lib/wallet.tsx` — EIP-6963 discovery + EIP-1193 fallback, no auto-connect, wrong-network handling |
| Storage | `lib/storage-adapter.ts` — local provider (magic-byte validation, 5 MB limit), provider registry |
| Operator auth | `lib/operator-auth.ts` — server passphrase → expiring httpOnly cookie; DEMO preview never sets it |
| Transactions | `app/api/ops` journal + shared state machine (draft → awaiting-signature → submitted → confirming → verified/reverted/rejected/unknown); unknown outcomes are never resent |

## Data flow

- Discovery: DEMO fixtures in demo mode; in GIWA mode the feed is
  setup-required until an authorized indexer or bounded RPC discovery is
  configured. Direct-address token reads stay available.
- Token detail: chart via the app data adapter; trades/holders from the
  indexer in live mode, fixtures in demo.
- Creation: wizard → draft (localStorage) → upload (server-validated) →
  metadata JSON (durable, public readback) → policy check (Standard
  proposal; Config #6 rejected) → review → wallet signature → receipt
  reconciliation → result page. Changing any input invalidates the review.
- Revenue/vesting/liquidity/earn: entitlement and position reads through
  typed adapters; each claim/exit has its own review, signature and receipt.

## Security notes

- No private key, mnemonic or secret enters browser bundles, `NEXT_PUBLIC`
  variables, logs or source control. Storage credentials are server-side.
- Operator mutations require the operator cookie; hiding a route is not
  authorization. The DEMO scenario selector cannot set the cookie.
- Uploads are validated by real file bytes (magic numbers), size-limited,
  and stored under content-hash names; no arbitrary remote-URL proxying.
- CSP/security headers are set in `next.config.ts`.
- User-supplied token names/descriptions are rendered as text, never HTML.

## Deployment

`scripts/start-local.mjs` is the local entry point. The operator Deployment
tab prepares the remote workflow (provider adapter, migrations, health
probes, rollback) but performs no remote work until the owner selects the
final authenticated Deploy action. See docs/delivery-state.json.
