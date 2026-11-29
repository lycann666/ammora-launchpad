# SETUP_REQUIRED — unresolved values and owner actions

Everything below is a specific missing piece. Nothing here blocks local DEMO
review; each item only gates the feature named next to it.

## 1. Launch policy (gates live token creation)

- **Status:** No Config matching the Standard 6.5 WETH profile is registered.
- **Owner action:** In the operator workspace (Configs tab), review the
  Standard 6.5 WETH proposal — supply 1,000,000,000, sale 800,000,000,
  migration reserve 150,000,000, locked 50,000,000, quote capacity 7 WETH,
  migration fee 0.1 WETH — then register it with the operator wallet
  (signature required). Until then, live Create stays unavailable and DEMO
  creation remains usable.
- **Blocked identity (never usable):** chain 91342, Registry
  `0x6d043014972b87406C4757a5f2d655A24e0b0aF9`, Config 6, hash
  `0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667`.

## 2. Storage provider (gates live token images/metadata)

- **Status:** Local preview storage is active. No external provider connected.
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

- **Status:** The token pages show an explicitly labeled TradingView
  Lightweight Charts preview using the app's own data adapter.
- **Owner action:** Supply authorized official Advanced Charts
  (charting-library) assets/access from TradingView for this deployment.
  The datafeed is already implemented; only the licensed library assets are
  missing. The Lightweight preview is not evidence that Advanced Charts
  passed.

## 5. Discovery indexer (gates the live token feed)

- **Status:** No authorized Ammora Data API is configured; bounded RPC
  discovery is not set up yet. GIWA mode shows setup-required for the feed,
  while direct-address token reads stay available.
- **Owner action:** Provide an authorized Ammora Data API client/credentials
  (server-side) or approve bounded RPC event discovery from the reviewed
  factory start blocks.

## 6. Deployment target (gates publication)

- **Status:** No hosting provider is connected; no remote resources exist.
- **Owner action:** After local review, choose a provider/plan in the
  operator Deployment tab and select the final **Deploy** action. The
  workflow provisions remote database/storage/workers, applies migrations,
  publishes, checks health and shows the public URL.

## 7. Faucet link (gates one-click testnet funding help)

- **Status:** No GIWA Sepolia faucet link is configured.
- **Owner action:** Supply the official faucet URL to the operator; it will
  appear on the Get started page and in funding help.

## 8. Terms, privacy and support channel (gates operational publication)

- **Status:** Terms and Privacy pages are marked DRAFT (not approved).
- **Owner action:** Supply the approved service terms, privacy policy and a
  real support/report channel. Until then the pages say so plainly.

## 9. Fee recipients (gates live revenue policy)

- **Status:** No operator/partner/LP recipient addresses are configured.
- **Owner action:** Supply reviewed recipient addresses and the fee policy
  through the operator Configs tab. Example beneficiaries are never
  prefilled as policy.
