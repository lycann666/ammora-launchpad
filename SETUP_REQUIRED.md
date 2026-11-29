# SETUP_REQUIRED — unresolved values and owner actions

Everything below is a specific missing piece. The app is LIVE on GIWA
Sepolia — each item only gates the feature named next to it.

## 1. Launch policy (gates live token creation)

- **Status:** No Config matching the Standard 6.5 WETH profile is registered.
  Live Create is unavailable until the operator registers and records one.
  **The proposal itself is now validated:** the curve was redesigned
  2026-11-29 (segment re-derived for 7 WETH / 800M-token sale;
  `assertAmmoraV4Config` passes, `POST /api/operator/config/build` returns
  `ok:true`, tx 1 simulation from the fresh test wallet succeeds with
  `estimateGas` 470,286 at block 42,581,605). What remains is the operator's
  review + signature + recording — no further config-math work.
- **Owner action:** In the operator workspace (Configs tab), review the
  Standard 6.5 WETH proposal — supply 1,000,000,000, sale 800,000,000,
  migration reserve 150,000,000, locked 50,000,000, quote capacity 7 WETH,
  migration fee 0.1 WETH — then register it with the operator wallet
  (signature required) and record the new Config ID + hash on the same tab.
  Until then, live Create stays unavailable. There is no fallback Config
  and no substitute is ever used silently.
- **Blocked identity (never usable):** chain 91342, Registry
  `0x6d043014972b87406C4757a5f2d655A24e0b0aF9`, Config 6, hash
  `0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667`.

## 2. Storage provider (gates live token images/metadata)

- **Status:** Local preview storage is active. No external provider connected.
  Local file storage does NOT persist on serverless hosting — uploads made
  on a serverless deployment are lost when the instance is replaced.
- **Owner action:** Connect one provider once in the operator workspace
  (Media and storage tab). Recommended: Cloudinary (official console at
  https://cloudinary.com/console). Alternatives: Supabase Storage or Pinata
  public IPFS. Credentials go through the authenticated server-side setup,
  never chat. Then run **Test connection** and verify a real upload/readback.
- **Cost/retention:** Cloudinary has a free tier with usage limits; Pinata
  pinning depends on the owner's plan. Confirm the plan before publishing
  live assets.

## 3. WalletConnect project ID (gates QR/mobile wallet connect)

- **Status:** Injected wallets (EIP-6963/EIP-1193) work. WalletConnect is
  unavailable.
- **Owner action:** Create a project at https://cloud.walletconnect.com and
  set `WALLET_CONNECT_PROJECT_ID` in the server environment. Until then the
  wallet chooser explains this and injected wallets remain usable.

## 4. TradingView Advanced Charts (gates the full chart)

- **Status:** Token pages show live curve state (reserves, graduation
  progress) read from the chain. There is no price-history chart: no
  price-history indexer exists, so no candles are shown rather than
  invented ones. A TradingView Lightweight Charts preview is not used for
  live prices.
- **Owner action:** Supply authorized official Advanced Charts
  (charting-library) assets/access from TradingView for this deployment.
  The datafeed is already implemented; only the licensed library assets are
  missing. The Lightweight preview is not evidence that Advanced Charts
  passed.

## 5. Discovery (live — bounded RPC scans)

- **Status:** DONE in live mode. Discovery runs bounded `eth_getLogs` scans
  against the launch factory (start block from the SDK's
  `giwaSepoliaAutoRouteDeployment` catalog), in chunks of up to 2,000 blocks
  and a window of up to 50,000 blocks per scan, then enriches each launch
  with a live V4 curve read. Direct-address reads (paste a token/curve
  address) work without any scan. No Ammora Data API is configured and none
  is needed for the current feed.
- **Limitation:** a launch created before the scanned window is not listed
  until the window covers it — open it directly by token address instead.
  No crawler runs continuously; scans run on demand when a page needs them.

## 6. Deployment target (gates publication)

- **Status:** No hosting provider is connected; no remote resources exist.
  This app does not deploy itself — there is no Deploy button in the app.
- **Owner action:** Deploy from the hosting provider (for example Vercel)
  using the repository, after choosing a provider/plan. Until a target is
  selected there is nothing to roll back. Note: local file storage does
  not persist on serverless hosting (see §2) — connect a cloud storage
  provider before publishing live assets.

## 7. Faucet link (done — official GIWA faucet)

- **Status:** DONE. The official GIWA faucet is https://faucet.giwa.io
  (0.005 ETH per 24 hours, browser proof-of-work). It is linked from the
  Get started page (§3 Funding) with the rate and the proof-of-work step
  explained. GIWA testnet terms forbid automated/bulk faucet claims — the
  app never automates faucet claims.

## 8. Terms, privacy and support channel (gates operational publication)

- **Status:** Terms and Privacy pages are marked DRAFT (not approved).
- **Owner action:** Supply the approved service terms, privacy policy and a
  real support/report channel. Until then the pages say so plainly.

## 9. Fee recipients (gates live revenue policy)

- **Status:** No operator/partner/LP recipient addresses are configured.
  Recipients are supplied per Config by the operator at registration time
  (Operator → Configs → Register the Standard Config) and per launch at
  creation time — never prefilled.
- **Owner action:** Supply reviewed recipient addresses when registering
  the Standard Config. Example beneficiaries are never prefilled as policy.
