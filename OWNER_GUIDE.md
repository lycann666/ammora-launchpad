# My Launchpad — Owner Guide

Plain-language guide for the owner of My Launchpad. No coding needed. All
button names below are the exact names you will see on screen.

> **Demo vs live:** The site opens in **DEMO** mode with a yellow banner
> that says "DEMO PREVIEW — sample data only". Everything in DEMO is
> pretend data for reviewing screens — no real money moves. The live
> test-network mode (GIWA Sepolia) is a separate switch that needs a wallet
> and an approved launch policy. Nothing here spends real money.

## Open the website

1. On the computer that runs the app, open a terminal in the project folder
   (`/home/hatch/workspace/launchpad`) and run:
   `npm run start:local`
2. Wait for the line `READY — all services healthy`, then open the printed
   address (usually http://127.0.0.1:3000/).
3. To stop, press Ctrl+C in that terminal. Your drafts, settings and uploads
   are kept in the project's `data` folder and come back when you start again.

## Change how the site looks

1. Go to **Operator** in the footer (or open `/operator`).
2. Open the **Branding** tab.
3. If asked, sign in as the operator (see "Operator sign-in" below).
4. Change **App name**, **Tagline**, **Accent color** or **Social links**,
   then press **Save settings**.
5. The new name and color apply everywhere. Branding only changes the
   appearance — it never changes token economics, fees or anything on-chain.

## Try the different views (no wallet needed)

At the top of every page, under the yellow DEMO banner, there is a
**Preview as** dropdown. Pick:

- **Visitor (disconnected)** — what a stranger sees.
- **Holder** — a fictional token holder with holdings and a pending trade.
- **Creator** — a fictional creator with launches, drafts and earnings.
- **Release recipient** — a fictional person with token releases to claim.
- **Operator (fictional preview)** — the operator screens for review only.

This is only for looking at screens. It is not a wallet login and it cannot
sign, send or deploy anything.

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
  SETUP_REQUIRED.md).

## Switch to the test network

1. Connect your wallet (above).
2. If the header says **Wrong network**, press your address, then press
   **Switch to GIWA Sepolia**.
3. Approve the switch in your wallet. If your wallet does not know the
   network yet, it will offer to add it — approve that too.

The test network is called **GIWA Sepolia** (chain 91342). It is a test
network, not real money and not mainnet.

## Recover a rejected connection

- If you pressed **Reject** in your wallet by mistake, nothing was
  connected. Press **Connect wallet** again and approve this time.
- If your wallet says a request is already waiting, open your wallet app
  and answer the pending request first, then try again.
- If the site says **No wallet was found**, install a wallet extension or
  open the site inside a wallet app.

## Create a token

1. Press **Create** in the top menu.
2. **Step 1 — Details:** type the token name and symbol, write a short
   description, and add artwork with **Choose file** or by dragging an
   image into the upload box. You can **Replace** or **Remove** it. The
   draft saves itself as you type ("Draft saved …").
3. **Step 2 — Policy:** check the launch policy. The recommended policy is
   **Standard target — 6.5 WETH** (the graduation target is 6.5 WETH of
   net quote reserve on the curve). This is a proposal until the operator
   registers it.
4. **Step 3 — Allocations:** set who receives what. The amounts must add
   up to the total supply — the page shows the remainder and will not let
   you continue until it is zero.
5. **Step 4 — First buy (optional):** enter an amount or press **Skip**.
6. **Step 5 — Review:** read the full summary. Press **Edit** next to any
   section to go back and change it.
7. Press **Create token** (in DEMO this only previews the flow). In live
   mode your wallet will ask you to sign, and the result page shows the
   real token address and links to its page.

Your draft is kept in the browser. If you leave and come back, press
**Resume draft** on the Create page or in the Creator workspace.

## Check your earnings

1. Open **Revenue** (top menu → More, or `/revenue`).
2. The page separates money by source: Creator FeeVault, Partner fee, LP
   fees. **Claimable** is what you can claim now; **Claimed** is what you
   already received. They are never mixed into one number.
3. Press **Review claim** on a row to see the exact source, recipient,
   asset and amount before anything happens.

## Claim eligible fees

1. On the **Revenue** page, press **Review claim** next to a claimable row.
2. Read the review carefully (source, sender, recipient, asset, amount,
   costs).
3. In live mode, confirm in your wallet. In DEMO, confirming only previews
   the flow — no transaction is sent.
4. The claim then appears in **Activity** with its receipt and the actual
   amount received.

## View scheduled releases

1. Open **Releases** (`/vesting`).
2. **My receivable allocations** shows locks where you are the recipient.
   Each row shows total, vested, claimed, claimable and the next release
   date.
3. Press a lock to open its detail page: the timeline (start → cliff →
   end), what is claimable now, and the **Claim** button when you are the
   recipient and something is claimable.
4. If the button is missing, the page tells you why (before the cliff,
   nothing claimable yet, already complete, or you are viewing as a
   different account).

## Create a release schedule (for your team)

1. On **Releases**, press **Create a release**.
2. Choose the token, the recipient's address, the amount, and the start,
   cliff and end dates. The timeline preview shows what unlocks when.
3. Review the funding and allowance requirements, then confirm. The lock
   is non-revocable: the recipient and schedule cannot be changed later.

## Recover a pending transaction

1. Open **Activity** (`/activity`).
2. Pending operations stay visible at the top. Press one to open its
   receipt drawer.
3. Press **Refresh status** to re-check it. The app reconciles the receipt
   instead of sending again.
4. If the result is **Unknown**, do not resend the transaction. The drawer
   explains the next step (usually: wait for confirmations, then refresh
   again). If it is **Reverted**, the money did not move and you can try
   the action again with a fresh review.

## Keep your data when restarting

- Drafts, settings, watchlist and uploads live in the project's `data`
  folder. Restarting with `npm run start:local` keeps them.
- To erase local data on purpose, go to **Settings → Local data** and
  press **Reset local data**. This only clears this browser/app data — it
  never touches anything on-chain.

## Use the Deployment screen

1. Open **Operator → Deployment** tab.
2. The screen shows: local readiness checks, operating mode, target,
   missing connections, expected resources/costs, and rollback target.
3. Press **Run dry run** to test the checks without publishing anything.
4. **Deploy** stays unavailable in DEMO preview. To deploy for real, sign
   in as the operator on a local owner session, connect a hosting provider,
   and select **Deploy** as the final step. The job then provisions the
   remote database/storage/workers, applies migrations, publishes, checks
   health and shows the public URL.
5. If a deployment fails, the screen keeps the logs and offers a recovery
   or rollback action. Never re-run a deployment that may already have
   published something — reconcile the existing job first.

## Operator sign-in

- The operator passphrase is set on the server (environment variable
  `OPERATOR_PASSPHRASE`, or a locally generated secret in
  `data/operator-secret.json`). It is never shown in the browser.
- On the **Operator → Branding** tab (or any operator mutation), enter the
  passphrase when asked. The session lasts 8 hours.
- The DEMO **Preview as → Operator** persona is only a visual preview and
  cannot sign in or change anything.

## Where to get help

- **Help** in the footer (`/help`) explains launching, trading,
  graduation, fees and common errors.
- **Get started** (`/get-started`) explains wallets, networks and funding.
- If something looks wrong, check the yellow DEMO banner: in DEMO mode all
  numbers are samples. In live mode, the banner says GIWA TESTNET.
