# Graduation readiness and the Config #6 incident

New token creators should select an operator-published, graduation-qualified policy and review its plain-language summary. The app checks readiness before requesting a creation signature. Creators should not need to discover Config IDs, repair curve math or repeatedly try a failing migration.

## Do not use the affected Config for new launches

The affected immutable identity is GIWA Sepolia chain **91342**, Registry **0x6d043014972b87406C4757a5f2d655A24e0b0aF9**, Config **6**, hash **0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667**. Treat it as blocked for new launches even if the Registry reports enabled. Config numbers on another registry/chain are different identities. This Docs notice does not disable anything on-chain.

The investigation at canonical block **41665456** confirmed that the affected policy can sell all **1,000,000,000** base tokens but requires another **333,333,333.342095747** tokens for its concentrated graduation pool. The reported KILN curve had only **2 raw base units** left (9 decimals), **0.050000000000000001 WETH**, status **2**, and no canonical pool. A read-only migrate call reverted with MigrationNotReady. Its 0.05 WETH target had been reached; the missing graduation inventory was the failure. This is a historical pinned observation, not a fresh status check on every page load.

[Reported curve](https://sepolia-explorer.giwa.io/address/0x5DBf2731BF5F62Db48fF01f71c1cec87A6D49384) · [Final fill](https://sepolia-explorer.giwa.io/tx/0x89834d067c6ed761ad0520349c04a83cfec1f1591a587f3da0bc924a7fba2c70) · [Registry](https://sepolia-explorer.giwa.io/address/0x6d043014972b87406C4757a5f2d655A24e0b0aF9)

The Registry supply check adds migrationBaseThreshold; zero means zero in that check, while migrate derives a nonzero destination base requirement in zero-threshold mode. The existing quote/equality checks do not close that remaining-base gap. An enabled Config, successful registration or creation, SDK structural validation or ReadyToMigrate alone therefore does not qualify graduation.

## Qualify the full policy before allowing creation

Read one canonical chain/factory/registry snapshot and bind the actual Config ID/hash, quote identity/decimals, supply, curve segments, fees, vesting and supported destination. Reject the affected identity above in the generated app's server/planner and live Create path, not only its picker. Revalidate saved drafts and imported Config IDs; retain old records and explain a blocked selection without silently changing it.

Compute destination amounts using the actual supported Concentrated or Compounding math, migration price/range and liquidity, including its rounding. Do not invent an SDK readiness method; use verified installed exports or a reviewed application adapter with recorded source/math evidence. Some policy fields are private on the curve: read its actual ABI/launchContext and Registry Config instead of assuming getters exist.

Required invariants, in exact raw integers:

```text
totalSupply >= worstCaseCurveBaseSold + grossMigrationBaseRequired + lockedBaseTotal
quoteReserveAfterSurplusAndMigrationFees >= grossMigrationQuoteRequired
at migration: baseReserve >= grossMigrationBaseRequired + lockedBaseTotal
```

For migrationBaseThreshold = 0, grossMigrationBaseRequired is the derived destination amount, never zero. For a nonzero threshold, reconcile it to that same amount. Include maximum/partial/final fills, multiple-fill rounding, quote fees/surplus, locked allocations and the actual stopping condition. Verify both internal reserves and real ERC-20 balances. Do not count sold tokens, a donation, a market-cap estimate or future deposits as reserved graduation inventory. A threshold-only change to 6.5 WETH cannot repair inconsistent supply/curve/liquidity budgets.

Publish a policy as ready only after its budget reconciliation and applicable last-fill/migration validation. Record source, target, policy identity, block/evidence and any unexecuted live checks in docs/graduation-policy-coverage.json. Test the affected Config rejection, zero-threshold missing-base rejection, a valid reserved-base case, both offered destinations and just-below/at/above-target behavior. A blocked or unqualified policy keeps real Create unavailable with a guided operator setup action; the local DEMO remains usable. Wallet confirmation, owner-selected economics and paid services retain their existing approval boundaries.

Config #10 has a successful historical testnet graduation example. It is not an automatic replacement, a universally approved policy or the recommended 6.5 WETH profile. Select a reviewed qualified identity or author/register a fully reconciled new policy through the authorized owner flow. Preserve separately approved recipients, fees, LP allocations and locks.

## Make the migration step clear and recoverable

Show distinct states for target reached, checking migration, awaiting wallet signature, submitted/confirming, reconciled migrated pool and an actionable setup/incident state. For the qualified V4 flow, status 2 means ready to attempt migration; status 3 means migrated. Before enabling Graduate, re-read canonical reserves, required amounts, destination support and existing transaction state, then perform the supported unsigned call/simulation. If inventory is insufficient, explain the operator action and disable the failing signature request. Avoid repeated wallet prompts or automatic retry loops.

After an authorized migration, reconcile the successful canonical receipt, actual pool address and destination positions before enabling pool trading or displaying Graduated. A successful final buy must never be resent because migration failed. Preserve drafts/history and recover pending or replaced transaction receipts before considering another send.

## Existing affected curves need separate recovery assessment

Do not rewrite their thresholds, relabel them as graduated, promise refunds, or tell holders to send additional tokens/ETH to repair them. The verified affected curve has no ordinary public reserve-sync/top-up or admin-refund function; a plain token transfer does not update baseReserve, and withdrawLeftover requires completed migration. No normal recovery path was identified in the investigation; this is not a proof that every possible external recovery is impossible.

Keep the affected token page and history readable, explain that curve trading/pool migration is unavailable, and provide the curve/Config identity, transaction hashes and error for operator support without collecting secrets. Disabling Config #6 for future creation, changing Docs, upgrading the frontend or selecting a new preset does not repair an already-created immutable curve. Do not announce recovery until a specific authorized path has been independently validated.
