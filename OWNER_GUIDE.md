# My Launchpad — Owner Guide

Plain-language guide for the owner of My Launchpad. No coding needed. All
button names below are the exact names you will see on screen.

> **Live mode:** The site runs **LIVE** on the GIWA Sepolia test network
> (chain 91342). The banner at the top of every page says "LIVE · GIWA
> TESTNET". Every number on screen is read live from the chain — there is
> no invented figures and no demo mode. Everything here is a test-network
> transaction: test tokens have no real-world value, but transactions are
> real and your wallet will ask you to sign each one.

## Open the website

1. On the computer that runs the app, open a terminal in the project folder
   (`/home/hatch/workspace/launchpad`) and run:
   `npm run start:local`
2. Wait for the line `READY — all services healthy`, then open the printed
   address (usually http://127.0.0.1:3000/).
3. To stop, press Ctrl+C in that terminal. Your drafts, settings and uploads
   are kept in the project's `data` folder and come back when you start again.
   (Note: local file storage does not persist on serverless hosting — see
   SETUP_REQUIRED.md §2.)

## Connect a wallet (computer)

1. Press **Connect wallet** (top right).
2. Pick your wallet from the list (for example MetaMask). If no wallet is
   listed, install a wallet extension first, or open the site inside a
   wallet app.
3. Approve the connection request in your wallet.
4. Your address appears in the header. Press it to see your address, copy
   it, open **My portfolio**, **Activity**, **Settings**, or **Disconnect**.

## Connect a wallet (phone)

- Open the site inside your wallet app's built-in browser, then press
  **Connect wallet** and choose the wallet.
- WalletConnect (QR code) is not set up yet — the chooser will say so. The
  operator needs to add a WalletConnect project ID first (see
  SETUP_REQUIRED.md §3).

## Switch to the test network

1. Connect your wallet (above).
2. If the header says **Wrong network**, press your address, then press
   **Switch to GIWA Sepolia**.
3. Approve the switch in your wallet. If your wallet does not know the
   network yet, it will offer to add it — approve that too.

The test network is called **GIWA Sepolia** (chain 91342). It is a test
network, not real money and not mainnet.

## Get testnet funds

1. Open **Get started** (`/get-started`).
2. Under **3. Funding**, open the official faucet link **faucet.giwa.io**.
   It gives 0.005 ETH per 24 hours and asks you to complete a small
   proof-of-work in the browser.
3. Enter your wallet address (press **Copy my address** on the Get started
   page to copy it) and complete the faucet steps.

Never paste a seed phrase or private key into the faucet or any website.
The faucet is rate-limited — if it says you already claimed, wait 24 hours.

## Recover a rejected connection

- If you pressed **Reject** in your wallet by mistake, nothing was
  connected. Press **Connect wallet** again and approve this time.
- If your wallet says a request is already waiting, open your wallet app
  and answer the pending request first, then try again.
- If the site says **No wallet was found**, install a wallet extension or
  open the site inside a wallet app.

## Discover launches

- Open **Discover** (home page) or **Launches** (`/launches`). The feed is
  a live scan of recent blocks on GIWA Sepolia — it lists launches the
  factory actually created, with their live curve state.
- Use the phase filter (On curve / Near graduation / Graduated), the search
  box, or the window selector (10k / 25k / 50k blocks) to narrow the list.
- If the scan finds nothing, the page says so honestly ("No launches found
  on GIWA Sepolia yet") and offers a **Create** link. It never invents
  tokens.
- To open a token that is not in the scanned window, paste its address
  into the search box on Discover — the app reads it directly from the
  chain.
- Press the star on a token row to add it to your **Watchlist** (`/watchlist`).

## Trade a token

1. Open a token page (from Discover, Launches, or your Watchlist).
2. In the trade panel, choose **Buy** or **Sell**, enter an amount in WETH,
   and wait for the live quote.
3. Check the quote, the minimum amount you will receive, the fee and the
   slippage before you confirm. Prices move with every trade on the
   bonding curve, so check the quote again if you waited a while.
4. Confirm in your wallet. If you are buying with WETH, your wallet first
   asks you to approve the WETH spend, then to confirm the swap — two
   separate approvals.
5. The trade appears in **Activity** (`/activity`) with its receipt.

## Create a token

Before anyone can create, the operator must register and record a Standard
Config (see "Register the Standard Config" below). Until then the Create
page says Create is unavailable and the **Create on GIWA Sepolia** button
stays disabled.

1. Press **Create** in the top menu.
2. **Step 1 — Details:** type the token name and symbol, write a short
   description, and add artwork with **choose a file** or by dragging an
   image into the upload box. You can **Replace** or **Remove** it. The
   draft saves itself as you type ("Draft saved …").
3. **Step 2 — Policy:** check the launch policy. The recommended policy is
   **Standard target — 6.5 WETH** (the graduation target is 6.5 WETH of
   net quote reserve on the curve). This is a proposal until the operator
   registers it.
4. **Step 3 — Allocations:** set who receives what. The amounts must add
   up to the total supply — the page shows the remainder and will not let
   you continue until it is zero.
5. **Step 4 — First buy (optional):** enter an amount or press **Skip the
   first buy**. A first buy is a separate trade you make after the token
   is created — it is not part of the creation transaction.
6. **Step 5 — Review:** read the full summary. Press **Edit** next to any
   section to go back and change it. Use **Back** to step back, or
   **Cancel** to abandon the draft.
7. Press **Create on GIWA Sepolia**. Your wallet will ask you to sign the
   real creation transaction — check the Config, token name and symbol in
   the wallet prompt before you sign.
8. The result page shows the real transaction hash and a link to the token
   page. If the transaction fails, the page says so — nothing is created.

Your draft is kept in the browser. If you leave and come back, press
**Resume draft** on the Create page or in the Creator workspace.

## Graduate a token

1. Open the token page. When the curve reaches its target, the page shows
   the token as ready to migrate.
2. Press the graduation button on the token page (or on the **Manage**
   page in Creator). Graduation is a separate transaction your wallet must
   sign — reaching the target does not migrate the token automatically.
3. After it confirms, the token's liquidity lives in its canonical pool
   and the curve stops.

## Check your earnings

1. Open **Revenue** (`/revenue`) and connect your wallet.
2. The page lists launches you created, with the live claimable partner
   fee for each (in WETH). A zero means nothing is claimable yet — fees
   become claimable when a launch graduates.
3. Press **Claim** next to a claimable launch. Your wallet asks you to
   sign the claim transaction. The transaction hash appears in the row
   after you sign.
4. Protocol fees are not shown: the SDK's V4 curve client has no
   protocol-fee claim builder, so a protocol-fee claim cannot be built
   here.

## View scheduled releases

1. Open **Vesting** (`/vesting`).
2. **My receivable locks** shows locks where your connected wallet is the
   recipient. **All locks found** shows every lock in the scanned range.
3. To open a lock by address, paste it into the address box and press
   **Open lock**.
4. Press a lock to open its detail page: the timeline (start → cliff →
   end), what is claimable now, and the **Claim** button when you are the
   recipient and something is claimable.
5. If the button is disabled, the page tells you why (before the cliff,
   nothing claimable yet, already complete, or you are viewing as a
   different account).

## Register the Standard Config (operator)

This is the one-time setup that unlocks Create. Only the operator does it.

1. Open **Operator** (`/operator`) → **Configs** tab.
2. Read the Standard 6.5 WETH proposal: supply 1,000,000,000, sale
   800,000,000, migration reserve 150,000,000, locked 50,000,000, quote
   capacity 7 WETH, migration fee 0.1 WETH. Graduation prefill is exactly
   6.5 WETH (6,500,000,000,000,000,000 raw units).
3. Under **Register the Standard Config**, type the **Partner recipient**
   and **Leftover receiver** addresses. These are supplied by you — they
   are never prefilled, and never with Config #6's owner.
4. Press **Connect operator wallet** if your wallet is not connected, then
   press **Register Standard Config (wallet review)**. Review and sign in
   your wallet. You become the Config owner.
5. After the transaction confirms, find the new Config ID from the
   ConfigRegisteredV4 event in the transaction receipt.
6. Under **Record a registered Config**, enter the **Config ID** and
   **Config hash**, then press **Record Config**. The server re-reads the
   Config live first: a blocked Config, a hash mismatch, or a non-Standard
   target is refused.
7. Once recorded, Create becomes available for everyone.

**Config #6 is blocked forever.** Chain 91342, Registry
`0x6d043014972b87406C4757a5f2d655A24e0b0aF9`, Config 6, hash
`0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667`.
It reached its 0.05 WETH target but cannot graduate, because its
graduation pool is missing the base inventory it needs. Never re-enable
it, never record it as Standard, and never substitute another Config
(such as #10 or a tiny #4/#5) in its place.

## Recover a pending transaction

1. Open **Activity** (`/activity`).
2. Pending operations stay visible at the top. Press one to open its
   receipt.
3. On a receipt page, press **Check again** to re-read the live receipt
   from the chain. The app reconciles the receipt instead of sending again.
4. If the result is **Unknown**, do not resend the transaction. Wait for
   confirmations, then press **Check again**. If it is **Reverted**, the
   money did not move and you can try the action again with a fresh review.
   This page never offers to resend an unknown transaction.

## Keep your data when restarting

- Drafts, settings, watchlist and uploads live in the project's `data`
  folder. Restarting with `npm run start:local` keeps them.
- To erase local data on purpose, go to **Settings → Local data** and
  press **Reset local data**. This only clears this browser/app data — it
  never touches anything on-chain.

## Use the Operator workspace

1. Open **Operator** (`/operator`). The tabs are **Overview**, **Launches**,
   **Configs**, **Capabilities**, **Data**, **Reconciliation**, **Branding**,
   **Reports**, **Deployment**, **Storage**.
2. **Overview** shows live counts (tokens, launches, locks, registered
   Config) and the health summary. Press **Refresh health** to re-check.
3. **Launches** lists live launches from the discovery scan. Press
   **Re-scan** to run the scan again.
4. **Capabilities** lists every feature family and whether it is available
   or gated. ARL, ALMM, vaults, staking and presale/Merkle have no verified
   GIWA Sepolia deployment — they are shown as unavailable, not faked.
5. **Reconciliation** shows the operations journal (newest first). Press
   **Refresh journal** to reload it.
6. **Reports** — press **Download JSON report** to save a JSON file with
   the live counts, the Standard target, the blocked Config identity, the
   recorded Config and the health snapshot.
7. **Deployment** — press **Run dry run** to test the readiness checks
   without publishing anything. There is no Deploy button in this app:
   deployment is done by the owner from the hosting provider (for example
   Vercel) using the repository.
8. **Storage** — **Test connection** on **Local preview** posts a tiny
   test JSON and reads it back to prove the round trip works.

## Operator sign-in

- The operator passphrase is set on the server (environment variable
  `OPERATOR_PASSPHRASE`, or a locally generated secret in
  `data/operator-secret.json`). It is never shown in the browser.
- On the **Operator → Branding** tab, enter the passphrase when asked and
  press **Sign in as operator**. The session lasts 8 hours.
- After signing in, change **App name**, **Tagline**, **Accent color** or
  **Social links**, then press **Save branding**. Branding only changes
  the appearance — it never changes token economics, fees or anything
  on-chain.

## Where to get help

- **Help** in the footer (`/help`) explains launching, trading,
  graduation, fees and common errors.
- **Get started** (`/get-started`) explains wallets, networks and funding,
  including the official faucet link.
- **Terms** and **Privacy** in the footer are marked **DRAFT — not
  approved**. They are drafts for the owner to review, not final text.
- If something looks wrong, check the banner: it says "LIVE · GIWA
  TESTNET" and every number is a live chain read. If a page shows an
  error instead of numbers, the live read failed — the page says so
  rather than showing invented figures.
