# Launchpad screen implementation contract

### Structure is shared; visual design belongs to the owner

Use Baekho information architecture and task flow only. Design is chosen separately by each owner: colors, typography, borders, radii, spacing, icons, artwork and theme. Never copy Baekho branding, tiger art, lime/black palette or typography as a mandatory default. English remains the default language.

- This is a screen implementation contract, not a list of SDK methods. All required pages and visible controls must be rendered and exercised.
- Use one shared AppShell, TokenCard/TokenRow, TokenIdentity, Metric, PhaseProgress, ChartPanel, TradePanel, ResearchTabs, WalletDialog, ReviewDialog, ReceiptState and CapabilityState; owner design tokens style them consistently.
- Build the complete UI in clearly labeled DEMO mode first. Use deterministic fixtures for missing backend data; real mode must never silently fall back to them. Backend setup may disable an actual write, but it must not erase its required screen or leave an unexplained blank panel.
- Keep live/demo identities and data separate. Every visible control has a working local behavior or a clear supported/setup state. Screenshot every page at desktop and phone sizes with source route, mode and test result.
- The initial preview must show populated discovery and two distinct, linked token detail examples, including a curve and graduated asset; it is incomplete if only a homepage, generic cards or disabled navigation is delivered.
- Implement a connected product: the same selected token, account, draft and operation must carry through list, detail, review, receipt and account views. Component galleries and repeated generic dashboards do not satisfy a page blueprint.
- Implement one complete screen group at a time in the buildOrder below, with its interactions and states, before expanding the next group. Maintain all 27 route requirements in the coverage ledger; a six-view reference demo is not a complete app.
- In DEMO mode provide a clearly named Preview scenario selector for fictional visitor, holder, creator and vesting-recipient states. It must not connect a real wallet, impersonate an authenticated session, create live receipts or be available as a role bypass in live mode. Keep real Connect wallet separate.
- Start and verify the complete local API/database/storage/worker stack automatically. Provide populated clickable page links and preserve drafts/settings across reload/restart. Remote provisioning/publication happens only from the final authenticated Deploy action after local review; no Community or discussion feature is included.

### Discover / Explore

**Entry and header.** Make discovery the default / screen; /launches opens the same feed. Compact header: user brand, Discover, Terminal, Creator, Points/rewards, Portfolio, token search, watchlist, Create and Connect wallet. Put secondary destinations in More on narrow screens. Keep a visible network/mode label. No oversized marketing hero above the token feed.

**Featured strip and market summary.** A short, horizontally scrollable set of token cards with visible previous/next controls and a named selection rule. Follow with token count, 24h volume, largest market cap and near-graduation count, each scoped to its indexed universe and timestamp. Label featured/sponsored slots; never pass off loaded-page totals as the entire market.

**Discovery toolbar.** New (default), Trending (only with a stated ranking), Near graduation (declared progress threshold) and Graduated tabs; debounced name/symbol/address search with clear control; Filter panel with phase/quote asset and supported metric ranges; Reset filters; Table/Grid view. A quick-amount preference only pre-fills a review; it cannot submit a trade.

**Token table.** Default desktop view: rank, image/name/symbol, supported external links, history sparkline, market cap, price, selected-window change, volume, holders, unique buyers when indexed, age, graduation and watchlist. Align numeric columns, explain metric definitions, use sortable headers only for supported server/query sorts and an explicit cursor/load-more state. Missing or insufficient history is unavailable, not a flat invented chart.

**Token grid.** Same dataset and selected filters as the table. Cards show a prominent square artwork/fallback, name/symbol, phase, market cap, selected-window movement/volume, creator, age, graduation progress and watchlist. Clamp descriptions and keep card heights coherent. Use 3–5 columns on desktop as width allows and readable 1–2 column cards on phones; do not squeeze a desktop table into a phone.

**Navigation and feed behavior.** Every card/name/row links to that specific chain and token. Watchlist buttons and external links do not also activate the row. Preserve q, phase, sort, view and cursor/return position across detail navigation, refresh and back/forward. Deduplicate by chain+token, cancel stale searches, cap polling, expose last-updated/stale state and pause reordering while the user interacts.

**First preview and edge states.** Render at least 12 coherent fictional tokens in explicitly labeled DEMO mode, spanning curve, near graduation and graduated states; two distinct tokens must have distinct working detail screens. Include skeleton, empty feed, no search matches with reset, API error/retry, stale feed, unsupported metric and broken artwork fallback. Live mode never falls back to these fixtures.


### Token detail and trading

**Desktop composition.** Use a compact token identity/stat strip, then a wide main research column and a 320–400px trade sidebar at suitable desktop widths. The main column contains a substantial chart and data tabs; the sidebar contains Buy/Sell, quote/review, graduation and relevant ownership information. Use the user-selected visual system, not the reference site branding. Keep the full amount and confirmation controls readable.

**Identity and metric strip.** Back to preserved discovery, token artwork, name/symbol, chain/address, copy, canonical share, watchlist, creator/profile, configured social links and report. Show price/market cap with supply definition, time-window change/volume, holders and graduation phase with current/target amounts and denomination. Clearly distinguish market cap, FDV and deposited liquidity; do not copy a dollar threshold from another platform.

**Chart workspace.** Use TradingView Advanced Charts with this launchpad’s own datafeed, following launchpad-charts.json. If authorized Advanced assets/access are missing, render an explicitly labeled official TradingView Lightweight Charts preview and keep Advanced readiness setup-required. Provide actual candlestick/volume, supported intervals, crosshair OHLC, zoom/fit/fullscreen and chart/research controls. Preserve source/units/venue/timezone and honest no-history/error states. Generic hosted widgets, arbitrary line-art placeholders and an unrelated listed symbol do not satisfy the chart contract.

**Research tabs below chart.** Deep-linked Activity/Trades, Holders, About/allocation and Releases tabs. Trades: time, side, amounts/assets, price when supported, account and canonical transaction link, pagination. Holders: address, raw/formatted balance, supply share, snapshot block, disclosed exclusions and pagination. About: description, creator, links, contract/Config identity, supply, fees, allocations and LP/vesting terms. Releases: actual lock list/schedule and link to recipient claim. Do not add a Community or discussion tab. Configured external social links remain metadata.

**Trade panel and states.** Real Buy/Sell toggle; payment/receive asset identity; raw-safe amount field, allowed presets and percentage/MAX with gas reserve; wallet balance; quote/minimum/fee/slippage/price-impact/expiry details; Settings; primary action changes through Connect, Switch network, Approve, Review, Sign and receipt reconciliation. Sell uses the selected token balance. Connect returns to the same token/side/amount with a refreshed quote. Show insufficient funds/gas, rejection, stale quote, pending/replaced/reverted/unknown and capability-disabled states. No decorative Buy/Sell tabs or hidden one-click execution.

**Graduation and pool context.** Display actual curve progress and remaining amount, ReadyToMigrate/recovery or Migrated status. Link the real post-graduation pool/positions, fees and creator management when eligible. Preserve the same token URL, history provenance and receipt journal across migration; a completed curve is not evidence migration succeeded.

**Mobile layout.** Token identity → compact metrics → chart → research tabs; an obvious Buy/Sell control opens the same accessible trade panel as an inline section or bottom sheet. It must not hide the chart/navigation, cover inputs with a sticky footer or force horizontal page scrolling. Preserve draft amount/side across opening and closing, trap/restore focus correctly and test keyboard/phone layout.

**Truthful optional research.** Only show ATH, P&L, top-trader labels, bubble maps, audits, boosts, burns or reward totals when an identified data source and reviewed feature actually supports them. Do not invent safety/verification badges or reuse the reference platform economics. Unknown means unavailable, not safe or zero.


### Lifecycle terminal

**Board.** A separate /terminal destination reusing the same discovery data and token identity. Three independently scrollable or paginated sections: New, Near graduation and Graduated. Show threshold definitions, scoped counts, data age and compact cards with image, identity, market cap, volume, age, progress and detail link.

**Live updates and mobile.** A recent activity tape is conditional on a real event feed; otherwise show an explicit unavailable state. Provide pause/resume and bounded refresh. On phones use accessible column tabs or a stacked layout with preserved scroll. Empty columns remain visible with a reason; do not move a token into Graduated merely because its progress reached 100%.


### Create and review a launch

**Wizard and live preview.** Show an explicit stepper and forward/back/save status. Desktop: metadata/policy/allocation form beside a live token-card preview and launch summary. Mobile: stepper, form, collapsible summary and reachable review action. Update preview as fields change. The owner can inspect and edit a demo draft while disconnected; signing remains gated.

**Metadata and storage.** Name/symbol/description counters derive from reviewed constraints, with artwork chooser/preview/remove/replace and optional website/social fields. Show required versus optional inputs, inline validation, upload progress/failure/retry and storage availability. Do not copy a competitor’s limits or invent a stored URI. Use a real file picker/drop zone and the launchpad-storage.json provider adapter; image-URL entry alone is insufficient. The operator connects storage once; creators never need its credentials. Verify persistent/public image plus JSON before live creation.

**Economics and allocations.** Read the selected reviewed Config/preset. Show supply/decimals, quote asset, curve parameters, graduation condition, creation/trade fees and fee basis, LP/vesting terms and recipient breakdown. Distinguish fixed fields from editable choices. Display allocation totals, rounding/remainder recipient, valid recipient identity and a schedule timeline. Templates are choices to review; do not silently supply third-party beneficiaries or reuse Baekho percentages. Live presets require an operator-reviewed Config identity; discovered test examples are not default policy. Show actual quote asset/target and distinguish target reached from migration completed. Prefill the recommended 6.5 WETH net-reserve policy proposal from launchpad-graduation.json; match or create a fully reconciled reviewed Config, never just increase a displayed threshold.

**First buy and final review.** Optional first buy has explicit amount/asset, fee/gas/allowance estimates and minimum/expiry. A final read-only summary includes artwork/metadata, Config identity, recipients, schedules, fixed policy and all costs, with Edit links returning to the right step. Disable only the affected action with a precise missing setup reason. Changing an input invalidates approval/review assumptions.

**Result and resume.** Progress is draft → validating/uploading → review → approval if needed → creation signature → broadcast → canonical receipt → verified token/result. Show the actual created identity and detail/manager/share links only after reconciliation. Reopen a saved draft without losing values; refresh a submitted result by hash without another create. Include rejected upload/signature, reverted and unknown-result states.


### Creator workspace and launch management

**My launches.** Account/network header, Create and resume-draft entry, searchable/filterable launch table/cards, lifecycle badges and data age. Separate private drafts, created launches and managed-by-role launches. Include a real first-launch empty state and a populated fictional creator scenario in DEMO mode.

**Per-launch manager.** Identity and live phase above Overview, Economics/recipients, Graduation, Revenue and Releases tabs. Each tab has concrete records and actions rather than a repeated generic summary. Preserve direct links and selection across reload. Show actual role/authority and disable unauthorized mutations with a reason.

**Graduation recovery.** Display current/target/remaining curve amounts and distinct ready, migration pending/failed and migrated states. Link the existing operation/receipt and discovered destination pool. Explain who can perform a supported recovery and why it is available. A 100% bar alone must not show a completed pool migration.

**Owner actions.** Revenue links select this launch/source; release rows open actual locks and eligible claims; pool/position links preserve chain/model/key. Editing off-chain metadata, where allowed, is clearly separate from immutable on-chain economics. Changes to roles/recipients require the existing applicable authority and review.


### Portfolio, public profile and account activity

**Account overview.** Account and network/mode header, valuation with denomination/coverage/as-of, pending operations, and tabs for Holdings, Positions, Releases, Created and Activity. Unavailable USD conversion must not appear as a zero portfolio. Keep a signed-out view and an explicit first-time empty state.

**Holdings and positions.** Holdings rows show token identity, balance, supported price/value, phase and Open/Trade actions; positions show model/pool/position key, owned/delegated role, principal and claimable fees separately. Sorting/search/hide-dust, if exposed, work on the declared coverage. Do not sum locked allocations, pool principal and spendable wallet balance as the same assets.

**Releases and activity.** Releases show token, lock, recipient, next release, vested/claimed/claimable and Claim/View action. Activity has type/status filters and a durable receipt drawer; pending/unknown operations stay visible across reload. Distinguish local journal entries from indexed history. Show cost-basis/P&L only with reconciled provenance.

**Public profile.** Public creator identity/socials and created tokens are distinct from private account tabs. Use chain/address identity even for duplicate display names. Editing requires authenticated ownership; private drafts, settings and operator data never leak into the public route.


### Revenue and fee claims

**Revenue summary.** Provide source/role/asset filters and earned, claimable, claimed and pending values separately. Keep different assets in separate totals unless a sourced conversion with coverage/as-of is available. Creator allocation, operator entitlement and protocol fee are separate lines; gross trading volume is not earnings.

**Entitlement table.** Each row identifies launch/pool/source contract, chain, asset, entitlement authority, payout recipient, fee/split basis and current claimable raw-safe amount. Open source detail or claim review. Show why a row is zero, not yet indexed, wrong-role or unavailable. Never reuse a competitor’s fee rates.

**Claim and reconciliation.** Review exact source, sender authority, recipient, asset/amount and costs. Claim updates receipt history and actual received amount after canonical reconciliation. Batch controls only exist for qualified supported batching; expose per-item success/failure and already-claimed state. Delegate/revoke controls require the actual supported permission model.


### Vesting setup and recipient claim

**Release list and role.** Separate My receivable allocations from locks I created/manage. Filters show active/cliff/claimable/completed, token and recipient. Rows expose total/vested/claimed/claimable, next release and exact lock link. Wrong recipient can inspect public terms without being offered an authorized claim.

**Create release wizard.** Choose verified token/chain and available funding balance, recipient, raw-safe amount, start/cliff/end and supported cadence. Show an editable visual timeline, UTC plus local interpretation, total/remainder and exact funding/allowance requirements. Reject unsupported schedule types, impossible times and over-allocation. Back/edit preserves inputs. Use exact approval then create with a durable result.

**Lock detail and claim.** Lock identity/token/recipient above funded schedule chart/timeline, current block/time and total/vested/claimed/claimable/remaining. Show next unlock and supported claim action, receipt list and actual receiver. Refresh from chain after claim; zero claimable, before-cliff, completed, wrong-recipient and stale-read states have specific explanations. Do not expose transfer/revoke/cancel controls unsupported by the contract.


### Liquidity and program positions

**Browse and select.** Separate wallet holdings from pool/position records. Show chain/model/pool/assets, supported range/bin/position identity, owner and capabilities. Add liquidity opens a concrete asset/amount/range form with the model’s actual requirements. Explain empty/no-liquidity and unavailable deployment states with a return path.

**Manage and exit.** Position/program detail shows principal, pending requests, fees/rewards and actual permission separately, with supported add/remove/collect/withdraw/refund/close actions. Review minima, deadlines, eligibility/queues and recipient. Exits and rejected/reverted operations retain an actionable recovery route; never implement only the deposit/join half.

**Conditional modules.** Each configured module gets its own rule/eligibility/position/action screen using the same account and transaction patterns. Unavailable modules retain a specific setup/unsupported explanation. Do not display speculative APY, staking rewards, referrals, leverage, orders or claims just because a reference site offers them.


### Layout and responsive quality

**composition.** At 1280–1440px use a compact shared header, consistent page gutters and one alignment grid. Discovery shows its toolbar and several populated token rows/cards in the first viewport. Detail uses an approximately 2:1 research/trade split, with a 320–400px sidebar when space permits. Creation uses a wider form and narrower live preview/summary. Account pages use task tabs and real lists instead of identical KPI-card walls. These are composition constraints; the owner chooses the theme, density, artwork and component styling.

**hierarchy.** Define owner-editable design tokens for interface font, optional display font, monospace addresses/numbers, type scale, spacing, color, borders and focus. Apply them across every route/dialog. Use a restrained heading hierarchy and tabular numeric alignment; keep labels/units beside values, long addresses copyable, names truncated with a way to inspect the full text, and descriptions bounded. Do not mix unrelated font sizes or repeat giant marketing headings on working screens.

**responsive.** Specify layouts at 360/390px, 768px and 1280/1440px. Collapse navigation before it wraps over the search/wallet actions. Stack summaries/forms on phones; give lists a readable card alternative. Dense table overflow may live inside a clearly labeled table container; the document must not overflow. Give chart research roughly 360px height on desktop and 240px on phones when space permits, with readable controls. No clipped dialog, nested scroll trap, header overlap or sticky panel covering content.

**input-access.** Use visible labels, consistent form widths, keyboard focus and error summaries linked to the first invalid field. Aim for 44px touch targets and at least 16px mobile amount inputs. Accessible tabs, menus and dialogs support keyboard navigation, Escape, focus trap/restore and screen-reader status. Do not encode profit/loss, phase or errors using color alone. Check phone keyboard/safe-area insets and 200% browser zoom.

**quality-states.** Design loading skeletons that match final geometry. Empty, filtered-empty, stale/offline, partial coverage, unsupported capability, setup-required and forbidden are distinct panels with a task-specific next action. Keep usable cached content visible with its age. Retry targets the failed read; it must not resend a write. Avoid all-disabled placeholder screens when a local demo interaction can be implemented.


### Shared interfaces and small flows

**global-search.**  · Shared header / mobile search dialog — Open from any page, with a keyboard shortcut that does not capture typing in inputs. Debounce and cancel stale requests. Show token image/name/symbol, chain, address and phase; identical tickers remain distinguishable. Exact supported-chain contract lookup has an explicit resolved/unresolved state. Arrow keys/Enter/Escape, recent searches stored with disclosed local scope, clear query, loading/no-results/error and return-to-origin all work. Selecting a result opens its canonical chain/token route, not a generic market page.

**wallet-menu.**  · Header account menu and /get-started — Disconnected chooser, connecting, rejected, authorized account, wrong network and disconnected-session states have distinct text. The account menu shows chain/address, copy, balances with coverage, public profile, activity, settings, funding help and disconnect. Wallet connection and server sign-in are separate actions. Returning from connect/switch preserves the task and refreshes its review. Support mobile menu/bottom-sheet focus, long account names and no-extension recovery.

**review-and-receipt.**  · Every create/trade/claim/position action — Use one review pattern with exact chain, sender, assets/amounts, spender/contract, recipient, fees, minimum/expiry and immutable choices relevant to that operation. Show approval and action as separate steps. Back edits the existing draft; Reject returns without fake success. Once a hash exists show durable pending/replaced/reverted/unknown/reconciled states, an actual explorer link and return-to-task. Closing a dialog does not erase or resend a submitted operation. Completion updates the affected balances/list and actual received amount.

**activity-notices.**  · Header activity indicator / persistent activity page — Use non-blocking notices for copy/save/read errors and operation progress. Submitted operations remain available in an account+chain-scoped activity center after toast dismissal/reload; a toast is not the transaction journal. Show unread in-app updates only when stored. Price alerts, email and push need their own configured service; do not imply that an icon supplies delivery.

**funding-help.**  · Wallet menu, insufficient-gas state and /get-started — Explain the native gas token separately from the selected quote asset. Offer only verified configured faucet/explorer/funding links and copy address. Show the current chain and a return link to the original action. A Deposit label must not imply custodial balances, fiat purchase or bridging unless that separate integration exists.

**metadata-draft.**  · Create wizard / profile editing where supported — A real file chooser shows local preview, constraints, remove/replace, upload progress, cancel/retry and failure states. Verify file size/type/content server-side as applicable and distinguish local preview from persistent metadata URI. Validate name/symbol and configured links inline; preserve valid fields after an error. Autosaved drafts disclose local/account scope and update time; changed account/network/policy requires revalidation. Draft metadata is not proof of moderation approval. Implement launchpad-storage.json: operator connects one service, creators choose files, local persistence works without credentials, and final image plus token JSON must be verified before live Create.

**share-and-report.**  · Token/profile menus — Copy token address and canonical share link are different actions with success/failure feedback. Preserve exact chain/token identity and provide truthful social-preview metadata. Report opens a category/reason form with an actual configured destination/status; unconfigured submission explains setup instead of reporting success. External links are identified and never execute metadata as HTML.

**preferences.**  · Settings and trade settings — Theme/language/density choices use the same tokens across routes; changing them does not lose the selected token or draft. Slippage/amount defaults validate units and ranges and invalidate a prior unsigned review. Disclose browser-local preferences and watchlist scope; account synchronization requires authentication/storage. Reset asks only when it would discard user data.

**deployment.**  · Authenticated operator Deployment tab — Review local checks, target/mode, missing connections, resource/cost plan, artifact and rollback. Only the real authenticated owner can select final Deploy to invoke the prepared server-side provider workflow. DEMO preview cannot deploy. Persist operation/job/resource identity, prevent duplicate clicks, reconcile reload/timeouts, show redacted progress and actual health/smoke outcome before opening the public URL.


### Coherent preview scenarios

**visitor.** Disconnected visitor:12 distinct tokens across phases, long/duplicate symbols, one missing image; search/filter/view/watchlist and exact detail/back work without wallet access.

**holder.** Fictional holder:multiple holdings, zero native gas, supported and unavailable valuations, pending operation; trade draft and portfolio/activity agree on token/account identity.

**creator.** Fictional creator:editable saved draft, active launch, ready-to-migrate launch and migrated launch; manager economics/recipients and revenue sources are coherent.

**recipient.** Fictional release recipient:before-cliff, partly claimed, currently claimable and complete locks; timeline/list/detail totals agree, with a separate wrong-recipient scenario.

**operator.** Fictional operator capability scenario plus unauthorized deep link:role tabs, reports/data health and reconciliation have records; preview switching never grants live authority.

**recovery.** Persisted fictional pending, rejected, reverted and unknown operations; reopen review/result and refresh without duplicate actions. Fixture receipts are labeled and never use an invented live explorer hash.

**data-failure.** No results, empty account, partial/stale/offline feed, API failure and unsupported analytics show distinct messages/retry/reset; real mode never swaps in fixtures.

### Build in connected screen groups

1. Create the route/control/state ledger and owner design tokens; scaffold the shared shell, search, wallet/menu, review, receipt and notice components.
2. Complete discovery, terminal and two distinct detail screens with coherent demo fixtures and all local controls. Open the running browser and fix layout before expanding.
3. Complete create/edit/review/result and creator management; test save/resume and submitted-operation recovery.
4. Complete portfolio/profile/activity, revenue and vesting list/detail/setup/claim; inspect populated account scenarios as well as disconnected states.
5. Complete liquidity/program position and exit flows, configured rewards, settings/help/policies and operator workspace; reconcile every one of the 27 route IDs.
6. Connect verified live reads and qualified writes through the same components; preserve fixture/live boundaries. Execute the visual/interaction gates and report remaining external dependencies precisely.

### TradingView charts and application datafeed

Use TradingView Advanced Charts as the requested full token-detail chart. If the owner has not supplied authorized access/assets, keep that integration SETUP_REQUIRED_ADVANCED_CHARTS_ACCESS and render an explicitly labeled TradingView Lightweight Charts preview using the same application data adapter. Lightweight Charts is a separate TradingView product with a smaller feature set; it is not evidence Advanced Charts passed.

**Choose the actual TradingView product.** Implement a client-only TradingViewChart boundary with an explicit engine/capability state. Advanced Charts uses the owner-authorized official distribution, version and types. Do not fetch leaked libraries, scrape a competitor iframe, install an unverified lookalike package or commit restricted library files to the public project/examples. Record the approved asset provisioning/build recipe without credentials. For the immediate preview, pin the official lightweight-charts package and preserve its NOTICE, required attribution and TradingView link. Keep required attribution visible; owner-selected theme tokens style the surrounding app.

**Connect this launchpad’s own data.** Use a custom datafeed for GIWA tokens. TradingView hosted widgets cannot accept this app’s custom OHLCV; a tv.js widget showing an unrelated listed asset is not a solution. Chart libraries do not provide Ammora token history. Implement a typed application adapter over the configured indexed data service or bounded reviewed-factory discovery/history, keeping DEMO fixtures separate. A TradingView subscription is not token-data provisioning. Never fund unbounded external crawlers to populate charts.

**Build the complete chart workspace.** Default to candlesticks plus volume in token detail, with supported 1m/5m/15m/1h/4h/1D resolutions, crosshair OHLC/time/volume readout, zoom/pan, fit/reset and fullscreen. Show price/market-cap and quote/USD choices only when sourced. For Advanced Charts, wire its real chart-type, indicator/study and drawing controls; preserve supported layout preferences. Pine Script execution, premium TradingView account features and broker/order execution are not implied. Lightweight preview gets actual candle/line, volume, interval and navigation controls; unsupported studies/drawing tools explain the selected engine instead of pretending to work.

**Keep each chart tied to the exact asset.** A dataset key includes chainId, token address, quote asset, venue/pool or curve, metric, denomination and resolution. Resolve duplicate names/tickers by contract identity. Label source, units, timezone, freshness and coverage. Historical market-cap conversion needs the relevant supply definition; USD conversion needs a sourced historical rate. Show unavailable conversion explicitly. After graduation retain the token URL, disclose curve/pool provenance and missing history; do not silently splice incompatible venues, prices or units.

**Implement the Advanced Charts Datafeed API.** Implement onReady, searchSymbols, resolveSymbol, getBars, subscribeBars and unsubscribeBars against the approved library version. Advertise only supported resolutions/capabilities and correct 24x7-session, timezone and price-format metadata. History respects the requested range/countBack, returns ordered unique bars and signals noData when exhausted. Callbacks and error handling follow the official version’s requirements. Isolate each subscriberUID/dataset, remove obsolete listeners and reject stale responses after token/interval changes; changing one chart must not push bars into another.

**Normalize history and realtime safely.** Aggregate verified trades with explicit time-bucket, ordering, price and volume definitions, deduplication and historical pagination. Validate OHLC bounds, finite display values and nonnegative volume. Keep raw financial arithmetic exact; convert only validated chart-display values. Advanced Charts bar.time uses UTC milliseconds; Lightweight Charts intraday timestamps use UTC seconds, with conversion at the adapter boundary. Advanced Datafeed period ranges use seconds; daily bars align to 00:00 UTC. Update only the current bar or append a later one; historical corrections/reorgs reset/refetch the affected range. Reconnect backfills missed events. Empty history, no trades, unavailable data and feed errors are distinct; no invented candles, silent fixture fallback or endless getBars retry.

**Handle React, phones and chart lifecycle.** Create chart/widget only after the client container is mounted; no browser APIs at server/module scope. Use the pinned version’s actual APIs, a ResizeObserver and complete widget/subscription/observer cleanup, including React strict-mode remount. Keep owner theme and chart attribution consistent. At 360/390px controls remain reachable, gestures do not trap page scrolling and fullscreen restores focus. Provide a textual OHLC summary/table and keyboard-accessible surrounding controls. Do not rebuild the whole widget on each tick or let a sticky trade panel cover it.

**Report the engine and real readiness honestly.** Provide loading, insufficient/no history, stale/offline, invalid symbol, data-service failure/retry and missing Advanced assets/access states. Do not leave a blank iframe. In clearly labeled DEMO, use deterministic candles for two distinct tokens through the same adapter as live mode. Record docs/chart-coverage.json with engine/version, access/attribution status, source and symbol identity, interval/mode, expected/observed behavior, browser screenshot and console outcome. Actual Advanced assets/rendering and live data are separate gates; screenshots of a line mockup or Lightweight preview do not pass them.

**Chart acceptance checks**

1. Load two distinct tokens, including a graduated asset, and verify candle/OHLC/volume identity, data provenance and source units. A generic BTC/ETH widget cannot pass.
2. Switch 1m/5m/1h/1D, candle/line and supported metric/denomination; validate aggregation, UTC units, supported capabilities and historical pagination/noData.
3. Switch token A→B while A history/realtime callbacks are pending; B must receive only B data. Unsubscribe/remount and verify no leaked subscriptions or duplicate widgets.
4. Apply same-bucket updates, next-bucket trades, duplicate logs, out-of-order history and a historical correction/reorg; verify ordering, reset/backfill and absence of time-violation errors.
5. Inspect crosshair readout, volume, zoom/pan/fit, fullscreen and actual Advanced indicator/drawing actions where authorized. Test loading/empty/stale/error and missing-access recovery without fabricated data.
6. Check desktop and 360/390px phone layout, resize, theme switch, accessibility summary, focus restore and visible attribution; no blank chart, clipped toolbar or obstructed trade action.
7. Publish separate results for Lightweight demo, authorized Advanced rendering and live indexed history. Keep access/assets or live-service gaps BLOCKED; they cannot be waived by a screenshot or package install.

**Official implementation sources**

- [TradingView Advanced Charts quick start and official access](https://www.tradingview.com/charting-library-docs/latest/quick-start/)
- [TradingView custom datafeed overview](https://www.tradingview.com/charting-library-docs/latest/connecting_data/)
- [Advanced Charts required Datafeed methods](https://www.tradingview.com/charting-library-docs/latest/connecting_data/datafeed-api/required-methods/)
- [Advanced Charts realtime subscription isolation](https://www.tradingview.com/charting-library-docs/latest/connecting_data/datafeed-api/datafeed-subscriptions/)
- [Advanced Charts datafeed issues and ordering](https://www.tradingview.com/charting-library-docs/latest/connecting_data/Datafeed-Issues/)
- [Lightweight Charts installation and attribution](https://tradingview.github.io/lightweight-charts/docs)
- [TradingView hosted-widget custom-data limits](https://www.tradingview.com/widget-docs/faq/data/)

### Every required page has a concrete screen blueprint

| Screen / route | Layout | Required controls and outcome |
| --- | --- | --- |
| Home · `/` | Discovery shell → featured strip → scoped market summary → full feed | Search, filter, table/grid, watchlist, exact detail, Create, wallet chooser |
| Explore launches · `/launches` | Same feed as Home; URL-driven toolbar and table/grid | Filter/reset, sort, pagination, back-state preservation |
| Watchlist · `/watchlist` | Saved token table/cards → empty explanation → discover link | Save/remove, chain-aware persistence, open exact token |
| Token detail and trading · `/launch/[chainId]/[token]` | Identity/stats → chart and research tabs beside trade sidebar → graduation/context | Search/back, share/watchlist, chart/tab controls, buy/sell review and supported claims |
| Create a token · `/create` | Step wizard: metadata → reviewed policy → allocations/vesting → optional buy → review | Draft/save/resume, upload validation, back/edit, separate approval/create |
| Creation result and recovery · `/create/result/[chainId]/[hash]` | Pending/reverted/verified result → actual token identity → next steps | Resume reconciliation, copy/share, detail/manager/receipt links; no duplicate create |
| Public creator / wallet profile · `/profile/[chainId]/[address]` | Public identity/socials → created launches → public activity | Open token, pagination, report; no private drafts or operator data |
| My portfolio · `/portfolio` | Account/network header → holdings/positions/releases → pending activity | Connect, change account, open trade/position/claim; coverage-labelled valuation |
| Activity and updates · `/activity` | Status/type filters → account transaction timeline → receipt drawer | Resume unknown/pending, filter, export; do not resend by default |
| My launches · `/creator` | My launches summary → searchable launch list → draft list | Create/resume draft, open per-launch manager, clear empty/connect states |
| Manage one launch · `/creator/[chainId]/[token]` | Identity/lifecycle → policy/allocations → migration → revenue/releases tabs | Supported final-fill/migrate recovery, fee destinations, link locks and receipts |
| Revenue and claims · `/revenue` | Totals by source/asset → source ownership table → history | Inspect authority/payout, authorized claim/delegate/revoke; per-item batch result |
| Token releases · `/vesting` | Recipient allocations → lock list → create-lock entry | Filter token/status, inspect lock, exact approval/create wizard, eligible claim |
| Release schedule detail · `/vesting/[chainId]/[lock]` | Token/recipient identity → funded schedule timeline → claimed/claimable → receipt list | Refresh current state, recipient claim, remaining allocation; no unsupported revoke |
| Liquidity overview · `/liquidity` | Model/asset filters → position list → add-liquidity entry | Select supported pool/model, inspect ownership and exact position |
| Manage a liquidity position · `/liquidity/[chainId]/[model]/[positionKey]` | Position identity/owner → range/bin/allocation → fee/reward summary → history | Supported add/remove/claim/close/delegate and advanced actions with review |
| Earn and distributions · `/earn` | Capability-aware program cards → eligibility/status → positions/requests | Discover configured vault/staking/presale/Merkle programs; show unavailable reasons |
| Program detail and exit · `/earn/[module]/[chainId]/[contract]` | Rules/asset/authority → account position → pending queue → actions | Join/deposit, claim and supported withdraw/cancel/refund/exit; include deadlines |
| Transaction receipt and recovery · `/transactions/[chainId]/[hash]` | Hash/network/sender → approval/action steps → canonical receipt → actual received assets | Explorer link, replacement/unknown recovery, return to origin action |
| My settings · `/settings` | Profile/display/language → trading defaults → wallet/network → local data | Persist appropriate settings, invalidate old review, disconnect; separate immutable policy |
| Get started and connect · `/get-started` | Mode/network explanation → wallet options → gas/quote setup → return action | Connect/switch/recover rejection, configured funding links; never ask for a key |
| Help and support · `/help` | Searchable task help → error recovery → actual support/report route | Explain fees, pending transactions and unsupported setup without dead links |
| Service terms · `/terms` | Reviewed service identity/date → readable terms → support | Real operator-approved content and navigation; preview draft visibly unapproved |
| Privacy information · `/privacy` | Actual data collection/storage/retention → contact → controls | Match implemented wallet/profile/analytics behavior; draft visibly unapproved |
| Operator workspace · `/operator` | Role-gated overview → Config/capabilities/data/reconciliation/deployment tabs | Validate settings, supported operator actions, health diagnostics, audited access control; Deployment readiness/target/cost review, real final Deploy job, redacted progress, recovery and rollback; DEMO cannot deploy; Media and storage connect/test/readiness with server-side provider secrets and public image/JSON readback |
| Launch terminal · `/terminal` | Scoped market pulse → New/Near graduation/Graduated board | Column tabs/pagination, pause updates, exact token detail |
| Points and rewards · `/rewards` | Program status/rules → eligibility → own points ledger → supported reward details | Explain earned basis/window/expiry; claim only if approved and implemented; no program means no invented points |

### Screen acceptance checks

1. Desktop 1440px: the initial view shows discovery navigation, featured/summary/feed controls and real token rows; no full-screen marketing hero displaces the product.
2. Search a known fixture, change phase/filter/sort, toggle table/grid, open a specific token and go Back; dataset and view state remain coherent. Clear search and exercise no-results/error/stale states.
3. Open two different tokens, including a graduated fixture; identity, chart/data tabs, phase, sidebar and deep link must all match the selected token. Refresh the deep link and navigate through research tabs.
4. On the detail screen change chart interval/mode, open Holders/About/Releases, change Buy/Sell and amount, then use Connect/unsupported review state without faking a transaction.
5. Phone 390px: discover and inspect a token, open/close trade UI and navigation, and ensure no whole-page horizontal overflow or obstructed primary action.
6. Terminal columns link to the correct tokens and expose empty states, declared thresholds and pagination. Rewards expose configured flows or explicit missing setup.
7. Audit every pageBlueprint ID against actual route files and screenshots, every visible control against an implemented handler or justified state, and all 12 journeys against browser evidence. A route HTTP 200 is insufficient.
8. Keep live wallet/transaction checks separate from fixture UI checks. Real payment success requires the receipt and actual received amount.
9. From any route open global search, resolve duplicate tickers by chain/address, select a result and return; keyboard/mobile dismissal restores focus. Account menu and funding help preserve the active task.
10. Create a demo draft, edit the artwork and an allocation, move back from final review, reload/resume and inspect the result recovery scenario. Summary and preview must match the current form, with no duplicate create after a submitted hash.
11. Use populated DEMO holder/creator/recipient scenarios to open portfolio rows, per-launch manager, revenue source and exact lock. Verify each view agrees on identity, units, entitlement and totals; disconnected-only screenshots do not qualify these pages.
12. For each claim or exit, inspect eligible, zero, wrong-role, pending, rejected and reconciled states. Fixture simulation is explicitly labeled and cannot create a live transaction or a fake successful receipt.
13. Compare desktop/tablet/phone screenshots with the declared composition and owner tokens: no clipped headings/amounts, inconsistent fonts, overflowing page, obscured CTA, broken artwork, empty chart box or mismatched density. Repeat with long names, keyboard focus and 200% zoom.
14. Record actual source route/control, expected outcome, observed result and evidence for each scenario. File docs/ux-review.json with finding severity, before/after screenshots and fixes; any open broken primary journey, unsafe identity/review state or obstructed primary control prevents a frontend-complete claim.
15. Complete every launchpad-charts.json acceptance case and docs/chart-coverage.json. Report actual engine/version, licensed asset readiness, datafeed identity and live history separately; the existing illustrative Docs preview is not proof of TradingView integration.
16. Verify full-stack first start, unchanged repeat start, persistence after reload/restart, occupied ports, service failure and owned shutdown; record docs/local-stack-coverage.json. Check deployment dry run, unauthorized/DEMO denial, no remote work during startup, duplicate-click/reload recovery and failed-gate blocking. Real remote smoke checks run only after the owner chooses final Deploy.
17. Exercise the image-provider onboarding and all launchpad-storage.json cases; local thumbnails and URL-only input do not qualify storage.
18. Verify owner-approved Config selection, quote-reserve versus price-target progress, units and pending migration. No tiny example preset is silently selected; ready-to-migrate entries are excluded from Graduated counts.
19. Apply every launchpad-graduation.json case: default 6.5 WETH proposal, exact 6500000000000000000 raw units, full curve/migration reconciliation, mismatch rejection and separate target-ready/migrated states. Existing launches retain their actual targets.
