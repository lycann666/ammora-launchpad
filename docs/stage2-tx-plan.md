# Stage 2 TX Plan — First real GIWA Sepolia test transactions (My Launchpad)

> Status: **PREPARED, NOT SENT. §0 config defect FIXED 2026-11-29 ~11:35 WIB — tx 1 now
> builds and simulates (gas 470,286); still unsent (test wallet unfunded, operator go
> required).**
> Prepared 2026-11-29 ~11:30 WIB. Nothing in this plan has been signed or sent.
> The fresh test wallet has 0 ETH. No transaction may be sent until the operator
> re-runs the validation + simulation steps below (done fresh post-fix, §6).

## §0 — The real gate (read this first)

**FIXED 2026-11-29 ~11:35 WIB — the Standard 6.5 WETH Config now PASSES SDK
validation.** The curve segment was redesigned (not a threshold tweak):
`lib/standard-config.ts` now uses a re-derived segment, `assertAmmoraV4Config`
passes on the exact constants, `POST /api/operator/config/build` returns
`ok:true`, and the §4 tx 1 simulation from the fresh test wallet succeeds
(`eth_call` returns `0x…0078` = 120, `estimateGas` **470,286** at block
42,581,605, gas price 1,000,304 wei). The budget check and the SDK check now
agree: `reconcileCurveBudget()` takes the segment input and
`lib/graduation.ts` measures the actual segments
(`reconcileSegmentBudget()` / `measureSegmentBudget()`), so a config that
passes one passes the other. Regression tests: `lib/standard-config.test.ts`
(5 tests) + `lib/graduation.test.ts` segment suite (4 tests); `npx tsc
--noEmit` 0 errors. All profile targets are unchanged (supply 1e9, sale
800M, migration reserve 150M, locked 50M, capacity 7 WETH, fee 0.1 WETH,
threshold exactly 6.5 WETH, migrationMode 0, WETH quote, cliffFeeBps 100,
creatorShareOfNonProtocolBps 3000). No Config was copied or substituted
(Config #10 untouched, Config #6 still blocked).

**Redesigned segment (measured with `@ammora-protocol/math`, sizing path
`buildSingleSegmentCurve` — `deriveConfigFromTemplate` does not exist in SDK
0.3.9):**

| Quantity | Value |
|---|---|
| `startSqrtPrice` | `34510698112661885445` (raw price 3.5, ~13.23× old — √175 as predicted) |
| Segment upper / liquidity | `86276745281654713614` / `46014264150215847259560282279749063211` |
| Segment max base sellable (`maxBaseOutput`) | `800000000000000000` raw = exactly 800,000,000 tokens (sale allocation) |
| Segment max quote absorbable (`maxQuoteInput`) | `7000000000000000000` raw = exactly **7 WETH** (quote capacity) |
| `migrationQuoteThreshold` | `6500000000000000000` raw = **6.5 WETH** (unchanged) |
| Post-migration range / liquidity | min `30183166127105871240`, max `129415117922482070421`, liquidity `38824535376744621126300000000000000000` |
| Derived migration amounts | gross base `150000000000000000` (150,000,000 tokens) + gross quote `6400000000000000000` (6.4 WETH), exactly |
| Safety-doc invariants (exact raw integers) | supply 1e9 = 800M sold + 150M migration + 50M locked ✓; collected 6.5 WETH − 6.4 WETH pool = 0.1 WETH surplus (= fee budget) ✓; base reserve at migration 200M = 150M + 50M ✓ |

**The original defect (history — what was wrong before the fix):**

```json
{"ok": false, "error": "Standard Config failed SDK validation: curve reserves, thresholds, and vesting exceed the configured supply or quote capacity"}
```

Reproduced independently with a direct SDK call (`assertAmmoraV4Config` on the exact
constants in `lib/standard-config.ts`): `RangeError: curve reserves, thresholds, and
vesting exceed the configured supply or quote capacity`.

**Root cause (measured with `@ammora-protocol/math` on the copied Config #6 segment):**

| Quantity | Value |
|---|---|
| Segment max base sellable (`maxBaseOutput`) | 1,000,000,000,000,000,000 raw = exactly 1,000,000,000 tokens = totalSupply (OK, equal not over) |
| Segment max quote absorbable (`maxQuoteInput`) | 50,000,000,000,000,000 raw = **0.05 WETH** |
| `migrationQuoteThreshold` (Standard target) | 6,500,000,000,000,000,000 raw = **6.5 WETH** |

The SDK check is `migrationQuoteThreshold > curveQuote → throw`. 6.5 WETH > 0.05 WETH,
so it throws. The segment was copied verbatim from Config #6 — a curve that can only
ever collect 0.05 WETH — and only the threshold was raised. This is exactly the
failure the graduation-safety doc and `lib/graduation.ts` warn about: *"A threshold-only
change to 6.5 WETH cannot repair inconsistent supply/curve/liquidity budgets."*
The budget-level check in `reconcileCurveBudget()` PASSED (it did not look at segment
math); the segment-level SDK check FAILED. The two checks disagreed — the SDK was
right. Fixed 2026-11-29: `reconcileCurveBudget()` now takes the segment input and
`reconcileSegmentBudget()` measures the actual segments, so the checks agree
(see the FIXED block at the top of this section).

**What the fix did (done 2026-11-29, see the FIXED block above):** redesigned the
curve segment(s) so that `maxQuoteInput` is exactly 7 WETH (budget capacity)
while `maxBaseOutput` is exactly 800,000,000 tokens (sale allocation).
Direction of travel, from the numbers: the old curve's average price was
0.05 WETH / 1e9 tokens = 5e-11 WETH/token; the target needs ≥ 7 WETH / 8e8
tokens = 8.75e-9 WETH/token — ~175× higher average price, i.e. `startSqrtPrice` up
~13× (√175) with liquidity re-derived (a pure 140× liquidity rescale would push
`maxBaseOutput` to 140e9 tokens and break the supply side). The sizing path used
was the math package's `buildSingleSegmentCurve` (`deriveConfigFromTemplate`
does not exist in SDK 0.3.9 — verified); `assertAmmoraV4Config` now passes,
including the previously untested post-migration checks (the old validation
threw at the first check; `postMigrationLiquidity` and the post-migration
range were rescaled as part of the redesign). The §4 simulations were re-run
verbatim after the fix before any send.

## §1 — Identities (all verified live, read-only)

| Item | Value |
|---|---|
| Chain | GIWA Sepolia, **91342** |
| RPC | https://sepolia-rpc.giwa.io |
| Explorer | https://sepolia-explorer.giwa.io |
| Registry | `0x6d043014972b87406C4757a5f2d655A24e0b0aF9` |
| Launch Factory | `0x35353a2Dab7426EcCAe6f5FB267702a542ab68fA` |
| WETH (quote token) | `0x4200000000000000000000000000000000000006` |
| Fresh TEST wallet (address only) | `0xf83216055c105F8983DD608E6601e3F39e319080` |
| Test wallet key file | `~/workspace/launchpad/.tmp/test-wallet.json` (mode `0600`, `{"address","privateKey"}` — private key NEVER printed/logged/reported) |
| Test wallet ETH balance | 0 (unfunded, as expected) |
| Test wallet WETH balance | 0 |

**NEVER USE for new launches:** Config #6 (chain 91342, Registry above, Config 6, hash
`0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667`) — blocked.
Never substitute Config #10 (historical graduation example only, not a replacement)
or tiny configs #4/#5. This plan uses only the NEW Standard config (expected id 120).

## Pre-flight snapshot (read-only, 2026-11-29 ~11:21–11:27 WIB)

| Check | Result |
|---|---|
| Block number | 42,581,075 → 42,581,151 during the session |
| Gas price (`eth_gasPrice`) | 1,000,301 wei ≈ **0.0010003 gwei** (base fee 301 wei — extremely cheap testnet) |
| `nextConfigId` | **120** (as expected; the new Standard config would be #120 if registered next) |
| Config #6 | hash matches blocked identity, **enabled = false**, threshold 0.05 WETH (`50000000000000000`), quoteToken WETH, owner `0x13cD27a6E337097dB858C9C4FA472FbAd2F2c637` |
| Most recent config #119 | **enabled = true**, owner `0xFD79f9DAC3A5E5B3BF596Aaa80144c6ECA5F2252` → configs are **enabled by default at registration** (no separate `setEnabled` tx expected after tx 1; verify live on the receipt) |
| Operator recorded config (`GET /api/operator/config/record`) | `null` — nothing recorded yet |
| Dev server | http://127.0.0.1:3000, mode `giwa`, health `ok` |

## §2 — Tx 1: Register Standard Config (READY — §0 fix landed 2026-11-29)

- **To:** Registry `0x6d043014972b87406C4757a5f2d655A24e0b0aF9`
- **Function:** `createConfig` (selector `0x99da4ed4`, measured on the valid-shape build)
- **Value:** 0 ETH. **Sender = config owner:** the sending wallet becomes the immutable
  Config owner; `partnerRecipient` is the fee claimer encoded in the config.
- **Builder (app path):** `POST /api/operator/config/build`
  `{partnerRecipient, leftoverReceiver}` → unsigned `{to, data, value: "0"}`.
  SDK: `buildCreateAmmoraV4Config(config, segments, configOwner)`.
- **For the TEST registration:** `partnerRecipient` = `leftoverReceiver` =
  `0xf83216055c105F8983DD608E6601e3F39e319080` (the test wallet itself). For the later
  PRODUCTION Standard registration the operator supplies the real recipients — the
  test config will be owned by the throwaway wallet and must not be confused with it.
- **Exact params as coded** (`lib/standard-config.ts`, `lib/graduation.ts`,
  `lib/config.ts`):

| Field | Value |
|---|---|
| quoteToken | WETH `0x4200…0006` |
| totalSupply | 1,000,000,000 tokens, 9 decimals = `1000000000000000000` raw |
| tokenDecimals | 9 |
| startSqrtPrice | `34510698112661885445` (redesigned 2026-11-29; was Config #6's `2608763565087129600`) |
| Segment (1×) | lower `34510698112661885445`, upper `86276745281654713614`, liquidity `46014264150215847259560282279749063211` |
| cliffFeeBps / creatorShareOfNonProtocolBps | 100 / 3000 |
| migrationQuoteThreshold | `6500000000000000000` (6.5 WETH) |
| migrationBaseThreshold | 0 |
| migrationQuoteFeeBps / creatorMigrationFeeShareBps | 0 / 0 |
| postMigrationSqrtMin/Max | `30183166127105871240` / `129415117922482070421` |
| postMigrationLiquidity | `38824535376744621126300000000000000000` |
| postMigrationFeeBps | 100; migrationMode 0 (Concentrated) |
| liquidityDistribution | partner = recipient, partnerUnlockedBps 0, partnerPermanentLockedBps 6250, creatorPermanentLockedBps 3750, vestings all 0 |
| lockedBaseVesting | all 0 |
| poolCreationFee | 0 |
| Budget reconciliation (`standardPolicyProposal` + segment measurement) | supply 1e9 = sale 800M + migration reserve 150M + locked 50M; quote capacity 7 WETH; migration needs 6.4 WETH; fee 0.1 WETH → net 6.9 ≥ 6.4 ✓. Segment level (measured, `lib/graduation.ts`): maxBaseOutput 800M ✓, maxQuoteInput 7 WETH ✓, derived migration 150M + 6.4 WETH ✓ — budget and SDK checks agree since the 2026-11-29 fix (see §0) |

- **Config hash:** NOT computable locally — no hash function is exported by SDK 0.3.9.
  The hash comes from the receipt only: `parseAmmoraV4ConfigCreatedReceipt(receipt,
  registry)` (event `ConfigRegisteredV4`), then re-read via `getAmmoraV4ConfigAtBlock`.
  Expected config id **120** (from `nextConfigId`), but the receipt is canonical —
  never assume the id if another config lands first.
- **Measured gas (fixed Standard config, §4, block 42,581,605):** **470,286 gas** → fee
  **0.0000004704 ETH** at 1,000,304 wei gas price (0.0000047 ETH at 10× gas price).
  (Valid-shape Config #6 reference was 470,093 gas; the redesigned config costs +193 gas.)
- **After confirmation:** record it — `POST /api/operator/config/record`
  `{configId, configHash}` (route re-reads the Registry live and refuses a blocked
  hash, a hash mismatch, or a non-6.5-WETH threshold). Only after this does the
  UI's Create path unlock (`/api/launch/build` reads the recorded config).

## §3 — Tx 2: Create test token (CONDITIONAL on tx 1 + record)

- **To:** Launch Factory `0x35353a2Dab7426EcCAe6f5FB267702a542ab68fA`
- **Function:** `createLaunch` via SDK `buildCreateAmmoraV4Launch(launch, configId,
  poolCreationFee)` — the exact path the UI uses (`app/api/launch/build`).
- **Value:** 0 ETH (`poolCreationFee` = 0 in the Standard config).
- **Params:**

| Field | Value |
|---|---|
| name / symbol | `Stage2 Test Token` / `ST2TEST` |
| tokenDecimals | 9 (must match the config's `tokenDecimals`; SDK/docs enforce 6–9) |
| configId | **120** (the id tx 1 is expected to receive — re-confirm from the tx 1 receipt before sending) |
| metadataURI | inline `data:application/json,<url-encoded JSON>` — the UI's local-first approach (`app/create/page.tsx`): `{"name":"Stage2 Test Token","symbol":"ST2TEST","description":"Stage 2 test launch on GIWA Sepolia — Standard 6.5 WETH config trial. Test only, no value."}` (no image/website/x/telegram for the test token). No upload, no external host. Note: upstream example sets `creatorMetadataURI` = metadataURI; the UI sends `""` — either is accepted by the builder; keep the UI's `""` for consistency with the app path. |
| creatorMetadataURI | `""` (UI default) |

- **Simulation today (§4):** REVERTS — `Execution reverted for an unknown reason`
  (config #120 does not exist yet). This is expected and conditional, not a
  permission failure. Re-simulate after tx 1 + record; it must return `callOk`
  before sending. Reference: the same calldata shape simulated against enabled
  Config #119 SUCCEEDS (returns token + curve addresses) — see gas below.
- **Measured gas (reference, enabled Config #119):** **1,516,466 gas** → fee
  **0.0000015169 ETH** at current gas price (0.0000152 ETH at 10×).
- **After confirmation:** take token + curve addresses from the receipt ONLY
  (`parseAmmoraV4LaunchCreatedReceipt`), never from an unconfirmed read. Verify
  `launch.configId === 120` and `launch.configHash` matches the recorded hash.

## §4 — Tx 3 (OPTIONAL): first buy

- **Amount (suggested):** **0.001 WETH** (≈ 0.001 ETH to wrap). Small enough to be
  meaningless, large enough to exercise the full buy path and leave a visible
  position. Any amount up to ~0.004 WETH still fits the faucet budget (see §5).
- **Sequence (quote token is WETH, so native ETH must be wrapped first):**
  1. Wrap 0.001 ETH → WETH (WETH `deposit`, ~30–50k gas — estimate live).
  2. Approve WETH → curve/factory spender (amount 0.001 WETH, ~50k gas — the
     SDK `planSwapExactInput` returns the `approvalRequirement`; the UI trade
     planner is `app/api/trade/plan`).
  3. Swap exact-input buy via `AmmoraV4LaunchCurveClient.planSwapExactInput`
     (`includedAmountIn` = 0.001 WETH raw, `baseForQuote` = false, slippage
     e.g. 100 bps, recipient = test wallet, deadline = now + ~10 min) — gas
     ~300–500k (re-measure live; no funded simulation was possible pre-launch).
- **Expected output:** CANNOT be computed pre-launch — there is no curve yet.
  Quote live after tx 2 with `quoteExactInput` (SDK `AmmoraV4LaunchCurveClient`,
  or the app's `/api/curve` quote) immediately before sending, and use the
  quoted `minimumAmountOut` as the slippage guard. Do not hardcode an output.
- **Alternative (not wired in the UI):** `launch:quick-create`
  (`buildRegisterConfigAndCreateAmmoraV4Launch`) does config + launch in ONE tx
  to the factory — permissionless, receipt-canonical. It is NOT the app's path
  (the app does register → record → create as separate steps, which is what the
  Operator tab supports). `launch:create-config-and-first-buy` is a different,
  portable-deployment flow needing a `firstBuyExecutor` helper and a reviewed
  manifest — also not the app's path. Both were read live; neither is used here.
  If the operator later wants the one-tx path, it needs UI work first.

## §5 — Totals: does 0.005 ETH cover it?

| Item | Gas | Fee @ 1,000,301 wei | Fee @ 10× gas price |
|---|---|---|---|
| Tx 1 register config (fixed Standard config, block 42,581,605) | 470,286 | 0.0000004704 ETH | 0.0000047 ETH |
| Tx 2 create launch (reference, #119) | 1,516,466 | 0.0000015169 ETH | 0.0000152 ETH |
| Tx 3 wrap + approve + swap (est.) | ~400–600k | ~0.0000005 ETH | ~0.000005 ETH |
| **Gas subtotal** | **~2.4–2.6M** | **~0.0000025 ETH** | **~0.000025 ETH** |
| First-buy principal (0.001 WETH) | — | 0.001 ETH | 0.001 ETH |
| **ALL-IN with 0.001 WETH buy** | | **≈ 0.0011 ETH** | **≈ 0.0011 ETH** |

**YES — 0.005 ETH covers everything ~4.5× over with the buy, and gas alone ~2,000×
over.** Even a 0.004 WETH first buy fits (0.004 + ~0.000003 gas ≈ 0.004003 ETH).
Gas price would have to rise ~2,000× before gas alone threatened the budget.
The binding constraint is the buy size, not gas. No top-up beyond one faucet claim
is needed for this test plan.

## §6 — Permission simulation results (evidence)

All simulations are `eth_call` / `estimateGas` from the fresh wallet as `from` —
unsigned, unsent, read-only. Scripts: `.tmp/sim-stage2.mjs`,
`.tmp/sim-stage2b.mjs`, `.tmp/sim-stage2c.mjs`, `.tmp/repro-standard-config.mjs`.

| Simulation | Result |
|---|---|
| **Create-config, valid shape, fresh wallet** (Config #6 shape, recipients → test wallet) | **SUCCESS — permission proven.** `eth_call` returned `0x…0078` = **120** (the would-be config id). `estimateGas` 470,093. No access-control revert. Docs confirm: *"No governance approval or registrar role is required. The caller becomes the immutable Config owner"* (`launch:create-config`). The Registry is permissionless for a fresh wallet. |
| **Create-config, Standard 6.5 WETH as coded (FIXED 2026-11-29)** | **SUCCESS — the §0 defect is fixed.** `assertAmmoraV4Config` passes on the redesigned constants (`.tmp/repro-standard-config.mjs` → `ASSERT_OK`), `POST /api/operator/config/build` returns `ok:true`, and the §4 simulation from the fresh wallet succeeds: `eth_call` returns `0x…0078` = 120, `estimateGas` **470,286** at block 42,581,605. |
| **Create-launch on config #120 (not yet existing)** | REVERTS (`Execution reverted for an unknown reason`) — expected; config doesn't exist. Conditional on tx 1. |
| **Create-launch on blocked Config #6** (reference only, never to be sent) | REVERTS — consistent with disabled + blocked. |
| **Create-launch on enabled Config #119** (gas reference only) | SUCCESS — `eth_call` returned token + curve addresses; `estimateGas` 1,516,466. |

**Verdict on the permission question: YES, the fresh wallet CAN register a config
(once the config passes SDK validation).** No allowlist, no registrar role, no
owner-only gate on `createConfig`. The only on-chain gate is the config's own
validity. `setEnabled` is owner-only (`launch:config-enabled`), but irrelevant
here — configs register enabled (proven by #119).

## §7 — Faucet mechanics (funding step)

- **Faucet:** https://faucet.giwa.io (official GIWA faucet, per `SETUP_REQUIRED.md`,
  `OWNER_GUIDE.md`, `app/get-started/page.tsx`).
- **Live page fetch:** `browser.open` on https://faucet.giwa.io returned **HTTP 403**
  (access denied to the fetcher) — the live page text could NOT be read this session.
  Mechanics below are from the project's own verified docs, which describe the same
  faucet; re-verify visually in a real browser at claim time.
- **How a claim works (per project docs):** open faucet.giwa.io in a browser →
  enter/paste the wallet **address only** → complete a small **proof-of-work in the
  browser** (takes a while; be patient) → 0.005 ETH is sent to that address.
  **No wallet connection, no signature, no captcha mentioned, no seed/private key
  — never paste a seed or private key into the faucet or any website.**
- **Limits:** 0.005 ETH per 24 hours per address; rate-limited — if it says already
  claimed, wait 24h.
- **What the funding step needs:** just the test-wallet address
  `0xf83216055c105F8983DD608E6601e3F39e319080` + a human in a browser to run the
  proof-of-work. **Do NOT automate a claim** — GIWA testnet terms forbid
  automated/bulk faucet claims, and no faucet-mining/automation code was written.
- **After funding:** verify on-chain (`getBalance` = 0.005 ETH) and in the explorer
  before proceeding; then re-run §0-fix validation + §4 simulations fresh.

## §8 — Execution order (when the operator says go)

1. **Fix the Standard curve** (§0) — ✅ DONE 2026-11-29: segment redesigned,
   `assertAmmoraV4Config` passes, budget + segment reconciliation agree.
   (Operator approval of the new economics still required before sending.)
2. **Fund** the test wallet: one manual faucet claim (§7) → verify 0.005 ETH.
3. **Re-simulate tx 1** with the fixed config from the test wallet (`eth_call` +
   `estimateGas`) — ✅ DONE fresh post-fix 2026-11-29: success, gas **470,286**
   at block 42,581,605 (see §6). Re-run once more right before sending.
4. **Send tx 1** (operator reviews the unsigned tx from `/api/operator/config/build`
   in the wallet; test wallet signs). Record `configId` + `configHash` from the
   receipt → `POST /api/operator/config/record`. Verify the recorded config
   qualifies as Standard (threshold exactly `6500000000000000000`, quote WETH,
   not Config #6).
5. **Re-simulate tx 2** against the recorded config id; confirm success.
6. **Send tx 2** via the UI Create flow (same params as §3). Take token/curve
   from the receipt; verify `configId`/`configHash` match.
7. **Optional tx 3:** live quote → wrap → approve → swap (§4). Report the
   executed quote, tokens received, and remaining balances.
8. **Report** tx hashes + explorer links + post-tx balances; revoke nothing
   (no allowances left behind except the WETH approval for the swap — check it
   and revoke to 0 if the buy is done and no further buys are planned).

## Docs read for this plan

Local first: `lib/standard-config.ts`, `lib/config.ts`, `lib/graduation.ts`,
`lib/sdk-adapters.ts`, `app/api/operator/config/build/route.ts`,
`app/api/operator/config/record/route.ts`, `app/api/launch/build/route.ts`,
`app/create/page.tsx` (metadata URI), `docs/sources/launchpad-graduation.json`,
`docs/graduation-policy-coverage.json`, `SETUP_REQUIRED.md`, `OWNER_GUIDE.md`,
`app/get-started/page.tsx`, SDK 0.3.9 `index.d.ts` + `index.js` validation code,
`@ammora-protocol/math` segment math. Live (corrected URLs — the
`docs.ammora.org/ai/examples/<name>.md` pattern 404s; real paths are
`docs.ammora.org/examples/source/src/launch/<file>.ts.txt`):
`launch:create-config`, `launch:get-config`, `launch:preview-config`,
`launch:funding`, `launch:create-launch`, `launch:quick-create`,
`launch:quote-curve`, `launch:config-enabled`, `launch:create-config-and-first-buy`,
and the `ai/launchpad-graduation-safety.md` guide. Faucet live page: 403, not read
(see §7).
