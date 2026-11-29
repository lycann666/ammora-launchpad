# Launchpad pages and user journeys

Application implementation requirements, not already shipped SDK pages or a live qualification. Reviewed 2026-11-17. SDK 0.3.9.

| Page / route | Required experience | Data responsibility |
| --- | --- | --- |
| Home · `/` | Default entry is a product discovery screen: compact featured strip, scoped market summary, token search/filter/sort and table/grid feed visible without a marketing hero or wallet requirement. Link to the same Explore dataset and stable token details. | App shell + reviewed launch feed |
| Explore launches · `/launches` | Search token/name/address; New, Trending, Near graduation and Graduated tabs; sortable table and image grid, filter panel, watchlist, cursor pagination and URL-preserved state. Metrics include declared units/freshness; no missing-data zeros. Every card/row opens its own token detail. | App indexer/API + verified SDK reads |
| Watchlist · `/watchlist` | Save and remove tokens from cards/detail, persist by chain and token, open saved tokens, explain empty and unavailable entries. Browser-local by default; account sync only with an authenticated backend. | App storage; no SDK watchlist service |
| Token detail and trading · `/launch/[chainId]/[token]` | Chart, trades, holders, About/allocation and vesting tabs; social links, creator profile, copy/share/report, graduation state and buy/sell with review. Keep the same token URL after graduation. | SDK state/quotes/writes + indexed chart, trades and holders |
| Create a token · `/create` | Details/image/socials → approved policy → allocations/releases → optional first buy → review → approval/create → confirmation. Save a non-secret draft; revalidate after resume. File picker/drop zone uploads through the operator-configured storage adapter; no URL-only substitute. Verify image and JSON persistence/public delivery and explicitly approved Config before live Create. | App wizard/storage + supported LaunchFactory flow |
| Creation result and recovery · `/create/result/[chainId]/[hash]` | Show pending, reverted or verified creation; derive actual token from receipt, link to token and creator manager, copy/share URL, resume indexing or migration without creating again. | SDK receipt reconciliation + app journal |
| Public creator / wallet profile · `/profile/[chainId]/[address]` | Address identity, created launches and public chain activity; optional signed profile/social metadata. Link each launch to its detail. No private drafts, preferences, notifications or admin data. | Public indexer + authenticated app metadata |
| My portfolio · `/portfolio` | Token holdings, valuation coverage, LP positions, claimable fees and releases; connect prompt when disconnected and links to trade, position, revenue and vesting details. P&L only with reconciled cost basis. | SDK account reads + app pricing/history |
| Activity and updates · `/activity` | Filter own trades, launches, liquidity, claims and pending actions by token/type/status; export records and open receipt details. In-app updates may use the journal and indexed events; label historical coverage and local-only entries. | App journal/indexer; no implied email/push service |
| My launches · `/creator` | Owned launch list, drafts, phase, earnings and setup issues; create/resume draft and open the per-launch manager. Keep received fees separate from market value. | SDK roles/fees + app drafts/indexer |
| Manage one launch · `/creator/[chainId]/[token]` | Overview, permitted metadata edits, trading/graduation state, fees/recipients, allocations/releases and recovery tabs. Offer verified authority actions only; immutable economics require a new policy. | SDK role-specific actions + authenticated app metadata |
| Revenue and claims · `/revenue` | Separate FeeVault, Partner, LP, DFS and referrals; claimable, received, payout and role; source-specific claim review, delegation and payment history. | Supported SDK fee/distribution modules + indexed history |
| Token releases · `/vesting` | Received and created locks, next release, claimable and remaining; create supported standalone lock and open each lock detail. | SDK lock discovery/read/create/claim |
| Release schedule detail · `/vesting/[chainId]/[lock]` | Actual lock address, funding, token, recipient, schedule/cliff, graduation start, release/claim history and eligible claim. Show non-revocable restrictions for that profile. | SDK lock reads and verified recipient claim |
| Liquidity overview · `/liquidity` | Available pools and account positions, model/owner labels, deposit/add/remove entry points and links to full position management. | Supported ARL/ALMM SDK modules |
| Manage a liquidity position · `/liquidity/[chainId]/[model]/[positionKey]` | Assets, range/bins, principal, fees, locks and complete add/remove/claim/close lifecycle; advanced actions only when supported. Resolve positionKey to the exact manager/pool/owner/salt or NFT identity. | SDK model-specific position state and actions |
| Earn and distributions · `/earn` | Discover available staking, Vaults, presales and airdrops; visible capability/setup reasons, positions and links to each program. No invented returns. | Deployment-gated SDK modules |
| Program detail and exit · `/earn/[module]/[chainId]/[contract]` | Module terms, account position or allocation, eligibility/proof, pending requests, deposit/participate and all supported withdraw/cancel/refund/claim paths. Preserve position IDs in deep links when needed. | Deployment-gated SDK modules + proof/data service |
| Transaction receipt and recovery · `/transactions/[chainId]/[hash]` | Receipt, confirmations, parsed events, actual received quantities, explorer link and recovery action. Return to the originating token/claim/position; never infer a new send from an unknown outcome. | SDK reconciliation + app operation journal |
| My settings · `/settings` | Language/theme, trading defaults, slippage bounds, wallet/network controls and local-data reset. Explicitly distinguish local preferences, public profile edits and on-chain immutable policy. | App preferences/auth; wallet connector |
| Get started and connect · `/get-started` | Plain-language network/wallet guidance, connection and switch-network flow, quote-asset and gas requirements, verified testnet funding links when configured, and a return link to the intended task. | App guidance + connector/deployment reads |
| Help and support · `/help` | How to launch, trade, graduate, receive fees and claim releases; fee explanation, common errors, status/recovery help and real support/report entry points. Never invent a contact or ask for a secret. | App content + configured support channel |
| Service terms · `/terms` | Owner-approved terms for the actual service, revision and contact. Draft text is marked as draft and is not represented as approved; operational publication needs the owner-supplied policy. | Owner-provided content, not SDK legal advice |
| Privacy information · `/privacy` | Describe actual wallet/profile/storage/analytics practices, retention and contact using the owner-approved policy. Do not promise anonymity while collecting identifiable data. | Owner-provided content for actual app behavior |
| Operator workspace · `/operator` | Deep-linked Overview, Launches, Configs/fees, Capabilities, Data health, Reconciliation, Branding, Reports and Deployment tabs. Deployment shows readiness, target/mode, connections, costs, persisted job/progress, rollback and an explicit final Deploy action after local review. DEMO preview cannot invoke deployment; the real provider workflow requires an authenticated owner and server-side roles. Server-side role checks for mutations; distinguish off-chain visibility moderation from chain ownership or pause authority. Media and storage setup connects/reuses one provider, tests real upload/readback and reports secret-free readiness to creators. | SDK authorized configuration + authenticated application backend |
| Launch terminal · `/terminal` | Three navigable columns: New, Near graduation and Graduated; compact token cards, declared threshold, bounded refresh/pagination and pause. Columns share verified identities and data with discovery. | Same authorized launch feed as Explore; application layout |
| Points and rewards · `/rewards` | Reviewed program rules, eligibility, calculation window, own points history and any supported reward claim. Without an approved program show not configured; never invent points, airdrops or APR. | Operator-defined program and authenticated backend; optional on-chain claim adapter |

## Shared navigation

- desktop: Discover, Terminal, Creator workspace, Points / rewards, Portfolio, Create, Connect wallet, More: watchlist, revenue, releases, liquidity, earn, activity, help
- mobile: Discover, Terminal, Create, Portfolio, More: creator, watchlist, rewards, revenue, releases, liquidity, earn, activity, help
- walletMenu: Public profile, Activity, Settings, Network, Disconnect
- operator: Only visible for eligible roles; direct URL and API access still require authorization
- footer: Help, Fee explanation, Terms, Privacy, Real support channel

## Required states and interactions

loading, empty, recoverable error, offline/stale data, invalid chain/address/hash, not found, disconnected when account is required, wrong network, unauthorized, unsupported capability, setup required, pending/reverted/rejected/unknown transaction where applicable.

- Global token/address search with navigable results
- Wallet connection, account change, disconnect and network switch with return-to-task
- Trade settings and quote/review/approval/sign/receipt flow
- Image upload and metadata validation with retry
- Copy token/address and share canonical token URL
- Save/remove watchlist
- Report token/profile/content with configured handling
- Responsive navigation and keyboard-accessible dialogs
- Full-stack local readiness and persistence; clickable populated preview scenarios; authenticated final deployment review/action with progress, duplicate prevention, recovery and rollback. Local startup never provisions remote resources.

## Complete user journeys

### New visitor trades

Home discovery → search/filter → switch table/grid → exact token detail → Chart/Trades/Holders/About/Releases → connect/switch with return → quote/review → receipt → portfolio/activity; Back restores the feed state.

### Save and revisit

Save from a token/card → Watchlist → reload → open the same chain/token; remove and check empty state.

### Check a creator

Token creator link → public profile → another created token; verify that drafts and private owner data never appear.

### Create and resume

Creator list → Create → save draft/reload → resume/review → approval/create → pending/result → verified token → manager; refresh after broadcast must not create twice.

### Graduation and revenue

Manager → final-fill receipt → pending/failed migration recovery → same token URL with discovered pool → revenue claim → actual receipt/activity.

### Receive vested tokens

Portfolio/release list → lock detail → eligible claim → receipt → updated remaining/released; also test wrong recipient and zero claimable.

### Manage and exit a position

Liquidity list → exact position detail → add/remove/claim/close as supported → receipt → updated portfolio.

### Participate and exit

Earn → enabled program detail → eligibility/deposit → pending/cancel/withdraw/refund/claim path → receipt; unavailable modules explain the specific missing capability.

### Operate and recover

Authorized operator → config review/capabilities/data-health/reconciliation → affected launch/receipt → support/report status; unauthorized direct links and server mutations are denied.

### Preferences and help

Settings → change language/trading default → return to token with invalidated stale review; Help/terms/privacy remain reachable without connecting a wallet.

### Scan the launch lifecycle

Terminal → New/Near graduation/Graduated column → exact token → return to preserved terminal; change phase/refresh without duplicate tokens or invented migration status.

### Review configured rewards

Points/rewards → program rules → own eligibility/history or explicit not-configured state. No invented rewards or public exposure of private account data.

## Conditional features

- **Alerts and synchronized watchlists** (Activity/settings/watchlist): Authenticated storage and explicit notification delivery configuration. Local in-app status is not a promised email, price alert or push service.
- **Leaderboards, P&L and holder analytics** (Explore/profile/portfolio/token): Indexed data with coverage, time windows, ranking/cost-basis methodology and explicit exclusions. Hide or explain unsupported metrics, not fabricated zeros.
- **Limit orders, referrals, livestreams, fiat ramps and bridges** (Separate optional modules): Actual qualified execution or external-service integrations. These are not enabled by the core SDK or by another launchpad offering them.

## Reference review

These sources inform UX coverage only; they do not establish Ammora contract support or supply reusable policies.

- [Pump public navigation](https://pump.fun/) — Explore, watchlist, user search, support and public fee/policy links.
- [Clanker public API](https://clanker.gitbook.io/documentation/api-reference/public) — Token filters, OHLCV, trade marks, wallet-created launches, public creator profiles and earnings demonstrate the need for application data services.
- [Raydium user guide index](https://docs.raydium.io/llms.txt) — Separate discovery/buying, creation, creator-fee and wallet-onboarding user flows.
- [Baekho GIWA Sepolia — user-selected structural reference](https://baekho-giwa-sepolia.vercel.app/) — Reviewed discovery, token detail and lifecycle terminal on 31 October 2026. Reuse information organization and navigation only; user-specific visual design and supported Ammora behavior remain independent.
- [BONKfun public launchpad](https://www.bonk.fun/) — Reviewed search/sort/watchlist, graduation progress and detail areas for chart, Buy/Sell, activity and holders. UI observation does not verify transactions or confer Ammora support.
