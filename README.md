# My Launchpad

A complete Ammora launchpad web application: public token discovery, token
research and trading, token creation, graduation, creator workspace, operator
workspace, liquidity management, revenue claims and token vesting.

- **Profile:** GIWA Sepolia testnet (chain 91342), generation `auto-route`
- **SDK:** @ammora-protocol/sdk 0.3.9 (Math 0.3.0), viem, Next.js 15 App Router,
  React 19, strict TypeScript, Node 24
- **Modes:** `DEMO` (labeled sample data, no wallet needed, no transactions)
  and `GIWA` (real reads, connected wallet). The two data sources are never
  mixed: live mode never falls back to demo fixtures.

## Quick start (local review)

```bash
npm run start:local
```

One command installs locked dependencies (first run only), seeds the local
store idempotently, starts the dev server and waits for health checks. Then
open the printed URL (default http://127.0.0.1:3000/).

- Stop with Ctrl+C. Drafts, settings and uploads in `./data` are preserved.
- Restart with the same command; the seed is not duplicated.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run start:local` | Full local stack (install → seed → dev server → readiness) |
| `npm run dev` | Dev server only |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Unit tests (vitest) |
| `npm start` | Serve a production build |

## Configuration

Copy `.env.example` to `.env.local`. Public values use `NEXT_PUBLIC_*`;
server-only values (RPC endpoints, storage credentials, operator passphrase)
never enter the browser bundle. Missing critical configuration produces an
actionable setup state instead of a silent failure — see SETUP_REQUIRED.md.

## Project layout

- `app/` — routes (27 pages), API routes under `app/api/`
- `components/` — AppShell, token cards/feed, chart, trade panel, wallet dialog
- `lib/` — config, amounts (bigint), graduation policy, demo fixtures,
  charts adapter, SDK adapters, storage adapters, operator auth, store
- `scripts/start-local.mjs` — one-command full-stack start
- `docs/` — source lock, capability/feature coverage (203 commands),
  page/screen coverage, graduation policy, chart coverage, delivery state

## Graduation policy

Recommended default: **Standard target — 6.5 WETH**
(`migrationQuoteThresholdRaw = 6500000000000000000`, 18-decimal WETH, net
quote reserve on the curve). This is a proposal; no Config is registered yet
and registration needs the operator's wallet review and signature.

**Config #6 is blocked** for new launches even if enabled: chain 91342,
Registry `0x6d043014972b87406C4757a5f2d655A24e0b0aF9`, Config 6, hash
`0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667`.
It reached its 0.05 WETH target but cannot graduate (missing base inventory
for its graduation pool). See docs/graduation-policy-coverage.json.

## Deployment

Local review first. The operator Deployment tab (`/operator?tab=deployment`)
shows readiness, target, missing connections and costs. Remote provisioning
happens only from the final authenticated Deploy action after the owner
selects it. The DEMO preview cannot deploy.

## Docs

- OWNER_GUIDE.md — plain-language owner guide (buttons, wallet, creating a
  token, claiming fees, releases, deployment)
- SETUP_REQUIRED.md — every unresolved setup value and its owner action
- docs/architecture.md — architecture and application contracts
- docs/delivery-state.json — current delivery state, blockers, next step
