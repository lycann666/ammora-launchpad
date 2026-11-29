# Stage 1 browser walkthrough — summary

**When:** 2026-11-29 ~03:20–03:40 WIB · **Server:** http://127.0.0.1:3000 (already running, mode demo) · **Tool:** Playwright + chromium headless shell 1255 · **Routes:** 28 pages (27 routes; token detail covered twice: AURA near-graduation + NORTH graduated) × desktop 1440×900 and phone 390×844 = **56 screenshots** in `docs/screenshots/`.

## Re-verification after fixes — all 7 issues FIXED (2026-11-29 ~03:55 WIB)

All 7 issues were fixed and re-verified with a fresh full run (56 screenshots overwritten in place, fresh Playwright page per route per viewport — script `.tmp/walkthrough/verify.mjs`, results `.tmp/walkthrough/reverify-results.json`):

| Check | Before | After fix |
|---|---|---|
| Phone horizontal overflow | 28 of 28 (537px) | **0 of 28 — scrollWidth exactly 390 on every phone page** |
| Desktop horizontal overflow | 0 of 28 | 0 of 28 |
| Pages with console errors | 1 (vesting lock) | **0** |
| Failed requests / load errors | 0 | 0 |
| Portfolio / Activity gutter | h1 at x=0 | **h1 at x=100 desktop / x=20 phone** (true container gutter) |
| Create stepper `aria-current` | missing | **`aria-current="step"` on "1. Details"** |
| Discovery table wrapper label | missing | **`role="region"`, aria-label set** |
| OHARB badge at 100.0% | "On curve" | **"Target reached" (amber badge), stays in Near-graduation column** |

Fixes, per issue: UX-01 — header collapses at ≤600px (search + mode chip hidden, tighter gaps, connected-wallet network suffix hidden on phones). UX-02/UX-03 — Portfolio/Activity root divs now `container page`. UX-04 — vesting "today" marker computed from a post-mount `nowMs` state instead of `Date.now()` during render (no hydration mismatch). UX-05 — `aria-current="step"` on the active step. UX-06 — `role="region"` + aria-label on the discovery table wrapper. UX-07 — `phaseLabel()` returns "Target reached" for non-graduated tokens at ≥100% progress.

Round-2 follow-ups found during re-verification and fixed in the same pass: (a) `.page`'s padding shorthand was zeroing `.container`'s 20px horizontal gutter on every page (phone content flush to the edge) — `.page` now sets only vertical padding; (b) `.mono` now breaks long hashes/addresses (`overflow-wrap:anywhere; word-break:break-all`), fixing create-result (414px) and the transaction page's 1px overflow; (c) the same missing-container defect as UX-02/UX-03 existed on `/profile`, `/creator`, `/creator/[token]` — all given the container too (their desktop h1 is now also at x=100).

Process note: running `npx next build` while the dev server was running corrupted the dev server's `.next` cache (CSS/JS 404s, pages unstyled) and invalidated the first re-verification run; the server was restarted with `npm run start:local` and the build was re-run with the server stopped. Do not run `next build` while the dev server is up.

`npx tsc --noEmit`: **0 errors** · `npx next build`: **compiled successfully, 27 routes** · Dev server left running at http://127.0.0.1:3000 (`/api/health` ok, mode demo, chain GIWA Sepolia 91342, SDK 0.3.9).

## Counts (original walkthrough)

| Check | Result |
|---|---|
| Pages screenshotted | 56 (28 routes × 2 viewports) |
| Load errors | 0 |
| Failed requests (HTTP ≥ 400 / request failed) | 0 |
| Pages with console errors | **1** — vesting lock detail, both viewports (see UX-04) |
| Desktop horizontal overflow | 0 of 28 |
| Phone horizontal overflow | **28 of 28** — one shared cause (see UX-01) |
| Issues filed | 7 (1 blocker, 3 major, 3 minor) |

## Console errors

Exactly one genuine console error in the whole walkthrough: a **React hydration mismatch on `/vesting/91342/0x10cK…001`** (AURA release lock). The vesting timeline marker's `left` style is computed non-deterministically per render (e.g. `24.42361087645865%`), so the server HTML never matches the hydrated client. No other page logs anything. (Note: per-page counts in `.tmp/walkthrough/results.json` are inflated by Playwright listener accumulation across reused pages; the `walk.log` per-page lines are authoritative.)

## Top issues

1. **UX-01 (blocker) — Phone header overflows: Connect wallet + Menu off-screen.** On all 28 phone pages the document is 537px wide against a 390px viewport. The "Connect wallet" button sits at x=391–465 and "☰ Menu" at x=481–537 — unreachable without horizontal page scroll, and body text is clipped at the viewport edge. The header row never collapses at 390px. → `docs/screenshots/home-phone.png`
2. **UX-02 (major) — `/portfolio` has no page container gutter.** Heading and cards touch the viewport edges (h1 at x=0) while the other 25 routes use the x=80 container. → `docs/screenshots/portfolio-desktop.png`
3. **UX-03 (major) — `/activity` has the same missing gutter.** → `docs/screenshots/activity-desktop.png`
4. **UX-04 (major) — Hydration mismatch on the vesting lock page** (see console errors above). → `docs/screenshots/vesting-lock-aura-desktop.png`
5. **UX-05 (minor) — Create wizard stepper has no `aria-current`** on the active step (visual class only). → `docs/screenshots/interaction-create-step1-desktop.png`
6. **UX-06 (minor) — Discovery table scroll wrapper (`.table-wrap`) is unlabeled** (no aria-label) even though the table itself is correctly contained. → `docs/screenshots/home-phone.png`
7. **UX-07 (minor) — Old Harbor shows an "On curve" badge at 100.0% graduation progress** in the Terminal Near-graduation column. Keeping it out of Graduated is correct (migration unverified); the badge just reads oddly next to a full bar. → `docs/screenshots/terminal-desktop.png`

Full detail (route, viewport, observed, expected, screenshot) is in `docs/ux-review.json`.

## Verified working (not issues)

- All 28 routes load with content; 0 load errors, 0 failed requests.
- Discovery: search "Aurora" works; phase tabs switch and re-filter (Near graduation → Kite/Vela/Quill/Aurora); Table/Grid toggle, sort, Back-to-discovery all work.
- Token detail: identity strip, metrics, graduation progress 5.90/6.50 WETH ("Standard target — 6.5 WETH"), TradingView Lightweight Charts canvas renders with "Preview engine" label, interval (1m–1D), Candles/Line and Price/Market-cap selects all change value, OHLC readout present, trade sidebar with Buy/Sell, presets, slippage, "Connect wallet to trade".
- Phone trade panel is inline on the detail page (Buy/Sell, presets, slippage visible; no sheet to open/close).
- Preview scenario selector switches Visitor/Holder/Creator/Recipient/Operator.
- Create wizard: 5 steps advance with valid input; empty submit shows inline errors; draft autosaves to localStorage; review step shows the full summary incl. the 6.5 WETH policy and the Config #6 blocked note; the DEMO submit recorded only a preview result (ops journal stayed at 0 entries, no fixture pollution).
- Settings: density and slippage persist across reload (localStorage `mylaunchpad.settings.v1`); Language/Theme are intentionally disabled with explanatory hints.
- Operator workspace renders all 10 tabs with a health summary and an honest DEMO read-only notice; Rewards honestly reports "No rewards program is configured"; Portfolio (visitor) honestly reports no invented holdings.

## Non-issues noted during the walk

- The circular "N" button at bottom-left in screenshots is the Next.js dev-mode indicator, not part of the app (absent in production builds).
- Phase tabs and Buy/Sell use `role="tab"`, so `getByRole("button")` does not match them — a probe artifact, not an app defect.
