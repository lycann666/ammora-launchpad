# Launchpad feature and example coverage

SDK 0.3.9 · GIWA Sepolia 91342 · 203 source-backed example commands. This is an implementation inventory, not a claim that every module is active on this deployment.

[Full build prompt](https://docs.ammora.org/ai/launchpad.txt) · [Machine-readable inventory](https://docs.ammora.org/ai/launchpad-capabilities.json)

## Connection and launch lifecycle

Deployment verification, Config discovery, token creation and curve/pool trading.

Routes: `/create, /launch/[chainId]/[token]`. Role: Anyone for reads; connected creator/trader for writes.

Availability: Core flow; verify the selected deployment and Config before signing.

- [quickstart:verify](https://docs.ammora.org/ai/examples/quickstart-verify.md) — [browse source](https://docs.ammora.org/examples?command=quickstart%3Averify)
- [quickstart:aggregation](https://docs.ammora.org/ai/examples/quickstart-aggregation.md) — [browse source](https://docs.ammora.org/examples?command=quickstart%3Aaggregation)
- [quickstart:configs](https://docs.ammora.org/ai/examples/quickstart-configs.md) — [browse source](https://docs.ammora.org/examples?command=quickstart%3Aconfigs)
- [quickstart:create-launch](https://docs.ammora.org/ai/examples/quickstart-create-launch.md) — [browse source](https://docs.ammora.org/examples?command=quickstart%3Acreate-launch)
- [quickstart:swap](https://docs.ammora.org/ai/examples/quickstart-swap.md) — [browse source](https://docs.ammora.org/examples?command=quickstart%3Aswap)

## Launch policy, creation and graduation

Full Config authoring, recipients and revenue policy, token creation/first buy, quotes, graduation recovery, fees, surplus, metadata and creator authority.

Routes: `/operator, /create, /creator`. Role: Config owner, creator, partner or permitted migration caller, per operation.

Availability: Core flow; economic policy and role-specific actions require explicit review.

- [launch:get-config](https://docs.ammora.org/ai/examples/launch-get-config.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Aget-config)
- [launch:create-config](https://docs.ammora.org/ai/examples/launch-create-config.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Acreate-config)
- [launch:quick-create](https://docs.ammora.org/ai/examples/launch-quick-create.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Aquick-create)
- [launch:create-launch](https://docs.ammora.org/ai/examples/launch-create-launch.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Acreate-launch)
- [launch:claim-fees](https://docs.ammora.org/ai/examples/launch-claim-fees.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Aclaim-fees)
- [launch:graduate](https://docs.ammora.org/ai/examples/launch-graduate.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Agraduate)
- [launch:preview-config](https://docs.ammora.org/ai/examples/launch-preview-config.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Apreview-config)
- [launch:quote](https://docs.ammora.org/ai/examples/launch-quote.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Aquote)
- [launch:fee-sharing](https://docs.ammora.org/ai/examples/launch-fee-sharing.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Afee-sharing)
- [launch:migration-positions](https://docs.ammora.org/ai/examples/launch-migration-positions.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Amigration-positions)
- [launch:team-config](https://docs.ammora.org/ai/examples/launch-team-config.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Ateam-config)
- [launch:funding](https://docs.ammora.org/ai/examples/launch-funding.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Afunding)
- [launch:claim-surplus](https://docs.ammora.org/ai/examples/launch-claim-surplus.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Aclaim-surplus)
- [launch:withdraw-leftover](https://docs.ammora.org/ai/examples/launch-withdraw-leftover.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Awithdraw-leftover)
- [launch:claim-partner-creation-fee](https://docs.ammora.org/ai/examples/launch-claim-partner-creation-fee.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Aclaim-partner-creation-fee)
- [launch:config-json](https://docs.ammora.org/ai/examples/launch-config-json.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Aconfig-json)
- [launch:migrate](https://docs.ammora.org/ai/examples/launch-migrate.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Amigrate)
- [launch:author-config](https://docs.ammora.org/ai/examples/launch-author-config.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Aauthor-config)
- [launch:config-enabled](https://docs.ammora.org/ai/examples/launch-config-enabled.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Aconfig-enabled)
- [launch:creator-metadata](https://docs.ammora.org/ai/examples/launch-creator-metadata.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Acreator-metadata)
- [launch:transfer-creator](https://docs.ammora.org/ai/examples/launch-transfer-creator.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Atransfer-creator)
- [launch:create-config-and-first-buy](https://docs.ammora.org/ai/examples/launch-create-config-and-first-buy.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Acreate-config-and-first-buy)
- [launch:create-config-and-pool-with-first-buy](https://docs.ammora.org/ai/examples/launch-create-config-and-pool-with-first-buy.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Acreate-config-and-pool-with-first-buy)
- [launch:fee-config](https://docs.ammora.org/ai/examples/launch-fee-config.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Afee-config)

## Verified launch and standalone vesting

Launch allocation planning, graduation lock discovery, standalone approval/create, inspection and verified claim.

Routes: `/vesting, /create`. Role: Funding wallet for create; actual recipient for claim.

Availability: Core flow; supported token policy and actual lock profile required.

- [launch:vesting-config](https://docs.ammora.org/ai/examples/launch-vesting-config.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Avesting-config)
- [launch:vesting-from-graduation](https://docs.ammora.org/ai/examples/launch-vesting-from-graduation.md) — [browse source](https://docs.ammora.org/examples?command=launch%3Avesting-from-graduation)
- [token-lock:inspect](https://docs.ammora.org/ai/examples/token-lock-inspect.md) — [browse source](https://docs.ammora.org/examples?command=token-lock%3Ainspect)
- [token-lock:create](https://docs.ammora.org/ai/examples/token-lock-create.md) — [browse source](https://docs.ammora.org/examples?command=token-lock%3Acreate)
- [token-lock:claim-verified](https://docs.ammora.org/ai/examples/token-lock-claim-verified.md) — [browse source](https://docs.ammora.org/examples?command=token-lock%3Aclaim-verified)

## Legacy token-lock claim reference

Low-level legacy claim reference.

Routes: `/vesting`. Role: Lock-authorized caller.

Availability: Prefer token-lock:claim-verified for new integration; legacy path requires its own runtime pin.

- [token-lock:claim](https://docs.ammora.org/ai/examples/token-lock-claim.md) — [browse source](https://docs.ammora.org/examples?command=token-lock%3Aclaim)

## FeeVault delegation and batch claims

Verify claims, grant/revoke delegation, delegated claims and batches.

Routes: `/revenue, /operator`. Role: Fee owner or explicitly authorized delegate/operator.

Availability: Verify each source, claimant and payout; delegation is not principal ownership.

- [fees:verify-claim](https://docs.ammora.org/ai/examples/fees-verify-claim.md) — [browse source](https://docs.ammora.org/examples?command=fees%3Averify-claim)
- [fees:delegate](https://docs.ammora.org/ai/examples/fees-delegate.md) — [browse source](https://docs.ammora.org/examples?command=fees%3Adelegate)
- [fees:claim-delegated](https://docs.ammora.org/ai/examples/fees-claim-delegated.md) — [browse source](https://docs.ammora.org/examples?command=fees%3Aclaim-delegated)
- [fees:batch-claim](https://docs.ammora.org/ai/examples/fees-batch-claim.md) — [browse source](https://docs.ammora.org/examples?command=fees%3Abatch-claim)
- [fees:operator-batch-claim](https://docs.ammora.org/ai/examples/fees-operator-batch-claim.md) — [browse source](https://docs.ammora.org/examples?command=fees%3Aoperator-batch-claim)

## Team revenue distribution

Create distribution policy, register sources/tokens, check permissions, fund and claim.

Routes: `/revenue, /operator`. Role: Distribution owner/source authority and beneficiaries.

Availability: Optional; verified deployment, funded source and source-specific authority required.

- [dfs:state](https://docs.ammora.org/ai/examples/dfs-state.md) — [browse source](https://docs.ammora.org/examples?command=dfs%3Astate)
- [dfs:fund](https://docs.ammora.org/ai/examples/dfs-fund.md) — [browse source](https://docs.ammora.org/examples?command=dfs%3Afund)
- [dfs:claim](https://docs.ammora.org/ai/examples/dfs-claim.md) — [browse source](https://docs.ammora.org/examples?command=dfs%3Aclaim)
- [dfs:fund-fee-vault](https://docs.ammora.org/ai/examples/dfs-fund-fee-vault.md) — [browse source](https://docs.ammora.org/examples?command=dfs%3Afund-fee-vault)
- [dfs:delegated-funding-preflight](https://docs.ammora.org/ai/examples/dfs-delegated-funding-preflight.md) — [browse source](https://docs.ammora.org/examples?command=dfs%3Adelegated-funding-preflight)
- [dfs:create](https://docs.ammora.org/ai/examples/dfs-create.md) — [browse source](https://docs.ammora.org/examples?command=dfs%3Acreate)
- [dfs:create-json](https://docs.ammora.org/ai/examples/dfs-create-json.md) — [browse source](https://docs.ammora.org/examples?command=dfs%3Acreate-json)
- [dfs:source](https://docs.ammora.org/ai/examples/dfs-source.md) — [browse source](https://docs.ammora.org/examples?command=dfs%3Asource)
- [dfs:fund-source](https://docs.ammora.org/ai/examples/dfs-fund-source.md) — [browse source](https://docs.ammora.org/examples?command=dfs%3Afund-source)
- [dfs:position-permission](https://docs.ammora.org/ai/examples/dfs-position-permission.md) — [browse source](https://docs.ammora.org/examples?command=dfs%3Aposition-permission)
- [dfs:register-source-token](https://docs.ammora.org/ai/examples/dfs-register-source-token.md) — [browse source](https://docs.ammora.org/examples?command=dfs%3Aregister-source-token)

## Referral and LP revenue inspection

ALMM referral and ARL revenue workflows.

Routes: `/revenue`. Role: Source-specific fee/referral beneficiary.

Availability: Optional; source and accrual must exist; no guaranteed income.

- [revenue:almm-referral](https://docs.ammora.org/ai/examples/revenue-almm-referral.md) — [browse source](https://docs.ammora.org/examples?command=revenue%3Aalmm-referral)
- [revenue:arl-revenue](https://docs.ammora.org/ai/examples/revenue-arl-revenue.md) — [browse source](https://docs.ammora.org/examples?command=revenue%3Aarl-revenue)

## ARL trading and liquidity

Managed/direct/compounding positions, swaps, zaps, add/remove, fees/rewards, delegation, splits/merges, locks, wrapping and closure.

Routes: `/liquidity, /portfolio, /launch/[chainId]/[token]`. Role: Trader, position owner or permitted fee delegate.

Availability: Select the exact graduated pool and manager model; advanced actions are capability-gated.

- [arl:claim-position-fee](https://docs.ammora.org/ai/examples/arl-claim-position-fee.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aclaim-position-fee)
- [arl:fee-delegate](https://docs.ammora.org/ai/examples/arl-fee-delegate.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Afee-delegate)
- [arl:swap-native](https://docs.ammora.org/ai/examples/arl-swap-native.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aswap-native)
- [arl:swap-with-permit](https://docs.ammora.org/ai/examples/arl-swap-with-permit.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aswap-with-permit)
- [swap:safe](https://docs.ammora.org/ai/examples/swap-safe.md) — [browse source](https://docs.ammora.org/examples?command=swap%3Asafe)
- [arl:plan-seed](https://docs.ammora.org/ai/examples/arl-plan-seed.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aplan-seed)
- [arl:create-pool](https://docs.ammora.org/ai/examples/arl-create-pool.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Acreate-pool)
- [arl:create-compounding-pool](https://docs.ammora.org/ai/examples/arl-create-compounding-pool.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Acreate-compounding-pool)
- [arl:get-user-positions](https://docs.ammora.org/ai/examples/arl-get-user-positions.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aget-user-positions)
- [arl:lock-position](https://docs.ammora.org/ai/examples/arl-lock-position.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Alock-position)
- [arl:add-liquidity-and-lock](https://docs.ammora.org/ai/examples/arl-add-liquidity-and-lock.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aadd-liquidity-and-lock)
- [arl:split-position](https://docs.ammora.org/ai/examples/arl-split-position.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Asplit-position)
- [arl:add-compounding-liquidity](https://docs.ammora.org/ai/examples/arl-add-compounding-liquidity.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aadd-compounding-liquidity)
- [arl:remove-compounding-liquidity](https://docs.ammora.org/ai/examples/arl-remove-compounding-liquidity.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aremove-compounding-liquidity)
- [arl:claim-compounding-fees](https://docs.ammora.org/ai/examples/arl-claim-compounding-fees.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aclaim-compounding-fees)
- [arl:merge-positions](https://docs.ammora.org/ai/examples/arl-merge-positions.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Amerge-positions)
- [arl:refresh-vesting](https://docs.ammora.org/ai/examples/arl-refresh-vesting.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Arefresh-vesting)
- [arl:claim-position-reward](https://docs.ammora.org/ai/examples/arl-claim-position-reward.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aclaim-position-reward)
- [arl:add-to-position](https://docs.ammora.org/ai/examples/arl-add-to-position.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aadd-to-position)
- [arl:remove-position-liquidity](https://docs.ammora.org/ai/examples/arl-remove-position-liquidity.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aremove-position-liquidity)
- [arl:remove-all-position-liquidity](https://docs.ammora.org/ai/examples/arl-remove-all-position-liquidity.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aremove-all-position-liquidity)
- [arl:swap-exact-output](https://docs.ammora.org/ai/examples/arl-swap-exact-output.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aswap-exact-output)
- [arl:vest-position](https://docs.ammora.org/ai/examples/arl-vest-position.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Avest-position)
- [arl:create-position](https://docs.ammora.org/ai/examples/arl-create-position.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Acreate-position)
- [arl:partial-swap](https://docs.ammora.org/ai/examples/arl-partial-swap.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Apartial-swap)
- [arl:zap-in](https://docs.ammora.org/ai/examples/arl-zap-in.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Azap-in)
- [arl:resolve-added-position](https://docs.ammora.org/ai/examples/arl-resolve-added-position.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aresolve-added-position)
- [arl:add-to-direct-position](https://docs.ammora.org/ai/examples/arl-add-to-direct-position.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aadd-to-direct-position)
- [arl:claim-compounding-reward](https://docs.ammora.org/ai/examples/arl-claim-compounding-reward.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aclaim-compounding-reward)
- [arl:split-direct-position](https://docs.ammora.org/ai/examples/arl-split-direct-position.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Asplit-direct-position)
- [arl:close-direct-position](https://docs.ammora.org/ai/examples/arl-close-direct-position.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aclose-direct-position)
- [arl:merge-compounding-positions](https://docs.ammora.org/ai/examples/arl-merge-compounding-positions.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Amerge-compounding-positions)
- [arl:lock-compounding-position](https://docs.ammora.org/ai/examples/arl-lock-compounding-position.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Alock-compounding-position)
- [arl:wrap-direct-position](https://docs.ammora.org/ai/examples/arl-wrap-direct-position.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Awrap-direct-position)
- [arl:prepare-single-side-pool](https://docs.ammora.org/ai/examples/arl-prepare-single-side-pool.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aprepare-single-side-pool)
- [arl:add-direct-liquidity](https://docs.ammora.org/ai/examples/arl-add-direct-liquidity.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aadd-direct-liquidity)
- [arl:remove-direct-liquidity](https://docs.ammora.org/ai/examples/arl-remove-direct-liquidity.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aremove-direct-liquidity)
- [arl:claim-all-position-fees](https://docs.ammora.org/ai/examples/arl-claim-all-position-fees.md) — [browse source](https://docs.ammora.org/examples?command=arl%3Aclaim-all-position-fees)

## ALMM bins, positions and rewards

Bins and pool creation, position strategies, liquidity, swaps, zaps, limits, rewards, referral, delegation and rebalance.

Routes: `/liquidity, /portfolio`. Role: Trader, LP, reward authority or permitted delegate.

Availability: Optional; verify factory/preset/manager and per-operation readiness.

- [almm:active-bin](https://docs.ammora.org/ai/examples/almm-active-bin.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aactive-bin)
- [almm:quote-swap](https://docs.ammora.org/ai/examples/almm-quote-swap.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aquote-swap)
- [almm:swap](https://docs.ammora.org/ai/examples/almm-swap.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aswap)
- [almm:create-pool](https://docs.ammora.org/ai/examples/almm-create-pool.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Acreate-pool)
- [almm:get-positions](https://docs.ammora.org/ai/examples/almm-get-positions.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aget-positions)
- [almm:zap-in](https://docs.ammora.org/ai/examples/almm-zap-in.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Azap-in)
- [almm:zap-out](https://docs.ammora.org/ai/examples/almm-zap-out.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Azap-out)
- [almm:create-limit-order](https://docs.ammora.org/ai/examples/almm-create-limit-order.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Acreate-limit-order)
- [almm:close-limit-order](https://docs.ammora.org/ai/examples/almm-close-limit-order.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aclose-limit-order)
- [almm:create-reward](https://docs.ammora.org/ai/examples/almm-create-reward.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Acreate-reward)
- [almm:claim-reward](https://docs.ammora.org/ai/examples/almm-claim-reward.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aclaim-reward)
- [almm:create-position:balanced](https://docs.ammora.org/ai/examples/almm-create-position-balanced.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Acreate-position%3Abalanced)
- [almm:create-position:imbalanced](https://docs.ammora.org/ai/examples/almm-create-position-imbalanced.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Acreate-position%3Aimbalanced)
- [almm:create-position:one-sided](https://docs.ammora.org/ai/examples/almm-create-position-one-sided.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Acreate-position%3Aone-sided)
- [almm:add-liquidity](https://docs.ammora.org/ai/examples/almm-add-liquidity.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aadd-liquidity)
- [almm:seed-liquidity](https://docs.ammora.org/ai/examples/almm-seed-liquidity.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aseed-liquidity)
- [almm:create-extended-positions](https://docs.ammora.org/ai/examples/almm-create-extended-positions.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Acreate-extended-positions)
- [almm:remove-liquidity](https://docs.ammora.org/ai/examples/almm-remove-liquidity.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aremove-liquidity)
- [almm:close-empty-position](https://docs.ammora.org/ai/examples/almm-close-empty-position.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aclose-empty-position)
- [almm:claim-position-fees](https://docs.ammora.org/ai/examples/almm-claim-position-fees.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aclaim-position-fees)
- [almm:position-delegate](https://docs.ammora.org/ai/examples/almm-position-delegate.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aposition-delegate)
- [almm:swap-exact-output](https://docs.ammora.org/ai/examples/almm-swap-exact-output.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aswap-exact-output)
- [almm:claim-referral](https://docs.ammora.org/ai/examples/almm-claim-referral.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aclaim-referral)
- [almm:claim-all-position-fees](https://docs.ammora.org/ai/examples/almm-claim-all-position-fees.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Aclaim-all-position-fees)
- [almm:rebalance](https://docs.ammora.org/ai/examples/almm-rebalance.md) — [browse source](https://docs.ammora.org/examples?command=almm%3Arebalance)

## ARL v5 position inspection

Inspect the supported ARL v5 deployment/position state.

Routes: `/liquidity, /operator`. Role: Read-only viewer.

Availability: Inspection example only; does not qualify a new write path.

- [arl-v5:inspect](https://docs.ammora.org/ai/examples/arl-v5-inspect.md) — [browse source](https://docs.ammora.org/examples?command=arl-v5%3Ainspect)

## Vault and Genesis lifecycle

Create/deposit/redeem, async withdrawal management, Genesis funding, base claims, refunds and escrow close.

Routes: `/earn/vaults`. Role: Depositor, escrow owner or permitted withdrawal processor.

Availability: Optional; distinguish immediate redemption from asynchronous withdrawal and role-gated processing.

- [vault:create](https://docs.ammora.org/ai/examples/vault-create.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Acreate)
- [vault:deposit](https://docs.ammora.org/ai/examples/vault-deposit.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Adeposit)
- [vault:genesis](https://docs.ammora.org/ai/examples/vault-genesis.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Agenesis)
- [vault:genesis-deposit](https://docs.ammora.org/ai/examples/vault-genesis-deposit.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Agenesis-deposit)
- [vault:redeem](https://docs.ammora.org/ai/examples/vault-redeem.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Aredeem)
- [vault:request-redeem](https://docs.ammora.org/ai/examples/vault-request-redeem.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Arequest-redeem)
- [vault:cancel-withdrawal](https://docs.ammora.org/ai/examples/vault-cancel-withdrawal.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Acancel-withdrawal)
- [vault:process-withdrawal](https://docs.ammora.org/ai/examples/vault-process-withdrawal.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Aprocess-withdrawal)
- [vault:lower-withdrawal-minimum](https://docs.ammora.org/ai/examples/vault-lower-withdrawal-minimum.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Alower-withdrawal-minimum)
- [vault:genesis-withdraw](https://docs.ammora.org/ai/examples/vault-genesis-withdraw.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Agenesis-withdraw)
- [vault:genesis-claim-base](https://docs.ammora.org/ai/examples/vault-genesis-claim-base.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Agenesis-claim-base)
- [vault:genesis-refund](https://docs.ammora.org/ai/examples/vault-genesis-refund.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Agenesis-refund)
- [vault:genesis-early-refund](https://docs.ammora.org/ai/examples/vault-genesis-early-refund.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Agenesis-early-refund)
- [vault:genesis-close-escrow](https://docs.ammora.org/ai/examples/vault-genesis-close-escrow.md) — [browse source](https://docs.ammora.org/examples?command=vault%3Agenesis-close-escrow)

## Staking and cooldown withdrawals

v1/v2 stake, claim, request/cancel/withdraw unstake.

Routes: `/earn/staking`. Role: Staker or applicable candidate/authority.

Availability: Optional; verify version, candidate requirements, reward asset and cooldown.

- [staking:stake](https://docs.ammora.org/ai/examples/staking-stake.md) — [browse source](https://docs.ammora.org/examples?command=staking%3Astake)
- [staking:claim](https://docs.ammora.org/ai/examples/staking-claim.md) — [browse source](https://docs.ammora.org/examples?command=staking%3Aclaim)
- [staking:request-unstake](https://docs.ammora.org/ai/examples/staking-request-unstake.md) — [browse source](https://docs.ammora.org/examples?command=staking%3Arequest-unstake)
- [staking:cancel-unstake](https://docs.ammora.org/ai/examples/staking-cancel-unstake.md) — [browse source](https://docs.ammora.org/examples?command=staking%3Acancel-unstake)
- [staking:withdraw-unstake](https://docs.ammora.org/ai/examples/staking-withdraw-unstake.md) — [browse source](https://docs.ammora.org/examples?command=staking%3Awithdraw-unstake)
- [staking:stake-v2](https://docs.ammora.org/ai/examples/staking-stake-v2.md) — [browse source](https://docs.ammora.org/examples?command=staking%3Astake-v2)
- [staking:claim-v2](https://docs.ammora.org/ai/examples/staking-claim-v2.md) — [browse source](https://docs.ammora.org/examples?command=staking%3Aclaim-v2)
- [staking:request-unstake-v2](https://docs.ammora.org/ai/examples/staking-request-unstake-v2.md) — [browse source](https://docs.ammora.org/examples?command=staking%3Arequest-unstake-v2)
- [staking:cancel-unstake-v2](https://docs.ammora.org/ai/examples/staking-cancel-unstake-v2.md) — [browse source](https://docs.ammora.org/examples?command=staking%3Acancel-unstake-v2)
- [staking:withdraw-unstake-v2](https://docs.ammora.org/ai/examples/staking-withdraw-unstake-v2.md) — [browse source](https://docs.ammora.org/examples?command=staking%3Awithdraw-unstake-v2)

## Presale participation

Escrow creation, deposit, withdrawal and claim.

Routes: `/earn/presales`. Role: Participant and escrow owner.

Availability: Optional; existing supported presale, phase and allocation required.

- [presale:create-escrow](https://docs.ammora.org/ai/examples/presale-create-escrow.md) — [browse source](https://docs.ammora.org/examples?command=presale%3Acreate-escrow)
- [presale:deposit](https://docs.ammora.org/ai/examples/presale-deposit.md) — [browse source](https://docs.ammora.org/examples?command=presale%3Adeposit)
- [presale:withdraw](https://docs.ammora.org/ai/examples/presale-withdraw.md) — [browse source](https://docs.ammora.org/examples?command=presale%3Awithdraw)
- [presale:claim](https://docs.ammora.org/ai/examples/presale-claim.md) — [browse source](https://docs.ammora.org/examples?command=presale%3Aclaim)

## Merkle distribution claims

Proof-based and locked allocation claims.

Routes: `/earn/airdrop`. Role: Eligible allocation recipient.

Availability: Optional; valid distribution, proof, vesting and claim eligibility required.

- [merkle:claim-locked](https://docs.ammora.org/ai/examples/merkle-claim-locked.md) — [browse source](https://docs.ammora.org/examples?command=merkle%3Aclaim-locked)
- [merkle:claim](https://docs.ammora.org/ai/examples/merkle-claim.md) — [browse source](https://docs.ammora.org/examples?command=merkle%3Aclaim)

## Portable launch integrations

Curve reads/exact output, atomic first buy, existing-Config launch, gas budgeting, discovery and source claim.

Routes: `/operator, /create`. Role: Deployment-specific creator, payer or source claimant.

Availability: Optional; explicit supported profile/adapter, no automatic takeover of existing fork assets.

- [portable:curve](https://docs.ammora.org/ai/examples/portable-curve.md) — [browse source](https://docs.ammora.org/examples?command=portable%3Acurve)
- [portable:discover-pool](https://docs.ammora.org/ai/examples/portable-discover-pool.md) — [browse source](https://docs.ammora.org/examples?command=portable%3Adiscover-pool)
- [portable:gas-budget](https://docs.ammora.org/ai/examples/portable-gas-budget.md) — [browse source](https://docs.ammora.org/examples?command=portable%3Agas-budget)
- [portable:claim-source](https://docs.ammora.org/ai/examples/portable-claim-source.md) — [browse source](https://docs.ammora.org/examples?command=portable%3Aclaim-source)
- [portable:curve-exact-output](https://docs.ammora.org/ai/examples/portable-curve-exact-output.md) — [browse source](https://docs.ammora.org/examples?command=portable%3Acurve-exact-output)
- [portable:atomic-first-buy](https://docs.ammora.org/ai/examples/portable-atomic-first-buy.md) — [browse source](https://docs.ammora.org/examples?command=portable%3Aatomic-first-buy)
- [portable:existing-config-first-buy](https://docs.ammora.org/ai/examples/portable-existing-config-first-buy.md) — [browse source](https://docs.ammora.org/examples?command=portable%3Aexisting-config-first-buy)

## External partner integration

Catalog, source-state reads, quotes, claims, reconciliation and enabled-standard self-service registration.

Routes: `/operator, /revenue`. Role: Actual source controller, beneficiary or explicitly authorized holder.

Availability: Explicit reviewed profile required. Conforming instances of an enabled standard register with holder consent and the real delay, without per-partner platform approval. New implementations, legacy deployment approvals, rights changes and recovery retain their specified review and authority..

- [partner:catalog](https://docs.ammora.org/ai/examples/partner-catalog.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Acatalog)
- [partner:onboarding](https://docs.ammora.org/ai/examples/partner-onboarding.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Aonboarding)
- [partner:quote](https://docs.ammora.org/ai/examples/partner-quote.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Aquote)
- [partner:claims](https://docs.ammora.org/ai/examples/partner-claims.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Aclaims)
- [partner:reconcile](https://docs.ammora.org/ai/examples/partner-reconcile.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Areconcile)
- [partner:graduation-state](https://docs.ammora.org/ai/examples/partner-graduation-state.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Agraduation-state)
- [partner:pool-state](https://docs.ammora.org/ai/examples/partner-pool-state.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Apool-state)
- [partner:standards](https://docs.ammora.org/ai/examples/partner-standards.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Astandards)
- [partner:diagnose-standard](https://docs.ammora.org/ai/examples/partner-diagnose-standard.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Adiagnose-standard)
- [partner:deploy-module](https://docs.ammora.org/ai/examples/partner-deploy-module.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Adeploy-module)
- [partner:register](https://docs.ammora.org/ai/examples/partner-register.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Aregister)
- [partner:activate](https://docs.ammora.org/ai/examples/partner-activate.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Aactivate)
- [partner:cancel-registration](https://docs.ammora.org/ai/examples/partner-cancel-registration.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Acancel-registration)
- [partner:reconcile-registration](https://docs.ammora.org/ai/examples/partner-reconcile-registration.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Areconcile-registration)
- [partner:create-test-source](https://docs.ammora.org/ai/examples/partner-create-test-source.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Acreate-test-source)
- [partner:configure-test-source](https://docs.ammora.org/ai/examples/partner-configure-test-source.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Aconfigure-test-source)
- [partner:create-test-assets](https://docs.ammora.org/ai/examples/partner-create-test-assets.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Acreate-test-assets)
- [partner:quote-module](https://docs.ammora.org/ai/examples/partner-quote-module.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Aquote-module)
- [partner:prepare-module-claim](https://docs.ammora.org/ai/examples/partner-prepare-module-claim.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Aprepare-module-claim)
- [partner:verify-module-deployment](https://docs.ammora.org/ai/examples/partner-verify-module-deployment.md) — [browse source](https://docs.ammora.org/examples?command=partner%3Averify-module-deployment)

## Stablecoin liquidity operations

Asset/policy/readiness, pools/presets, seed/add/remove, swaps, positions, delegation, fees, close, risk and reconciliation.

Routes: `/liquidity, /operator`. Role: LP, asset-policy authority or fee delegate per operation.

Availability: Optional; issuer assets and the opt-in unified extension require a reviewed manifest/profile.

- [stablecoin:inspect](https://docs.ammora.org/ai/examples/stablecoin-inspect.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Ainspect)
- [stablecoin:policy](https://docs.ammora.org/ai/examples/stablecoin-policy.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Apolicy)
- [stablecoin:plan-liquidity](https://docs.ammora.org/ai/examples/stablecoin-plan-liquidity.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Aplan-liquidity)
- [stablecoin:probe](https://docs.ammora.org/ai/examples/stablecoin-probe.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Aprobe)
- [stablecoin:arl:create](https://docs.ammora.org/ai/examples/stablecoin-arl-create.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Aarl%3Acreate)
- [stablecoin:almm:create](https://docs.ammora.org/ai/examples/stablecoin-almm-create.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Aalmm%3Acreate)
- [stablecoin:almm:seed](https://docs.ammora.org/ai/examples/stablecoin-almm-seed.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Aalmm%3Aseed)
- [stablecoin:lp:add](https://docs.ammora.org/ai/examples/stablecoin-lp-add.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Alp%3Aadd)
- [stablecoin:lp:remove](https://docs.ammora.org/ai/examples/stablecoin-lp-remove.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Alp%3Aremove)
- [stablecoin:quote](https://docs.ammora.org/ai/examples/stablecoin-quote.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Aquote)
- [stablecoin:swap](https://docs.ammora.org/ai/examples/stablecoin-swap.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Aswap)
- [stablecoin:position](https://docs.ammora.org/ai/examples/stablecoin-position.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Aposition)
- [stablecoin:fee-delegate](https://docs.ammora.org/ai/examples/stablecoin-fee-delegate.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Afee-delegate)
- [stablecoin:claim-lp-fees](https://docs.ammora.org/ai/examples/stablecoin-claim-lp-fees.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Aclaim-lp-fees)
- [stablecoin:almm:close](https://docs.ammora.org/ai/examples/stablecoin-almm-close.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Aalmm%3Aclose)
- [stablecoin:risk](https://docs.ammora.org/ai/examples/stablecoin-risk.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Arisk)
- [stablecoin:execute](https://docs.ammora.org/ai/examples/stablecoin-execute.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Aexecute)
- [stablecoin:reconcile](https://docs.ammora.org/ai/examples/stablecoin-reconcile.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Areconcile)
- [stablecoin:check-almm-preset](https://docs.ammora.org/ai/examples/stablecoin-check-almm-preset.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Acheck-almm-preset)
- [stablecoin:create-almm-preset](https://docs.ammora.org/ai/examples/stablecoin-create-almm-preset.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Acreate-almm-preset)
- [stablecoin:check-almm-position](https://docs.ammora.org/ai/examples/stablecoin-check-almm-position.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Acheck-almm-position)
- [stablecoin:almm:discover](https://docs.ammora.org/ai/examples/stablecoin-almm-discover.md) — [browse source](https://docs.ammora.org/examples?command=stablecoin%3Aalmm%3Adiscover)

## Routing policy and quotes

Route quotes, auto-route availability and policy inspection.

Routes: `/launch/[chainId]/[token], /operator`. Role: Read-only viewer; execution requires separate verified path.

Availability: Read support does not establish aggregation/native execution readiness.

- [routing:quote](https://docs.ammora.org/ai/examples/routing-quote.md) — [browse source](https://docs.ammora.org/examples?command=routing%3Aquote)
- [routing:auto-route-status](https://docs.ammora.org/ai/examples/routing-auto-route-status.md) — [browse source](https://docs.ammora.org/examples?command=routing%3Aauto-route-status)
- [routing:policy](https://docs.ammora.org/ai/examples/routing-policy.md) — [browse source](https://docs.ammora.org/examples?command=routing%3Apolicy)

## External quote integration

Lightweight external quote workflow.

Routes: `/launch/[chainId]/[token]`. Role: Read-only integration client.

Availability: Optional; qualify its quote source and execution adapter separately.

- [integration:quote](https://docs.ammora.org/ai/examples/integration-quote.md) — [browse source](https://docs.ammora.org/examples?command=integration%3Aquote)

## Venue quote mathematics

Venue quote-math reference.

Routes: `/operator`. Role: Read-only developer/operator.

Availability: Reference utility; math output is not an executable route or pool deployment proof.

- [venues:quote-math](https://docs.ammora.org/ai/examples/venues-quote-math.md) — [browse source](https://docs.ammora.org/examples?command=venues%3Aquote-math)

## Contract agent integration

Typed lifecycle tools, Config planning, direct trading, claims and durable recovery.

Routes: `Partner-owned agent backend`. Role: Read-only without signer; wallet owner authorizes execution.

Availability: GIWA auto-route/concentrated profile; local wallet policy is not Ammora admission; new quote/callback policy still applies.

- [agent:tool](https://docs.ammora.org/ai/examples/agent-tool.md) — [browse source](https://docs.ammora.org/examples?command=agent%3Atool)
- [agent:tools](https://docs.ammora.org/ai/examples/agent-tools.md) — [browse source](https://docs.ammora.org/examples?command=agent%3Atools)

