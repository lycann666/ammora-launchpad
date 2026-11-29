import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="container page">
      <h1>Privacy Policy</h1>
      <p className="muted">My Launchpad — revision date 2026-11-29.</p>

      <div className="notice notice-amber">
        <strong>DRAFT — not approved.</strong> This privacy policy is a draft prepared for the
        owner to review. It is not approved, not final, and not legal advice.
      </div>

      <h2>1. What this policy covers</h2>
      <div className="card">
        <p>
          This policy describes what data My Launchpad (&ldquo;the Service&rdquo;) collects, stores
          and shares when you use the web application on the GIWA Sepolia test network.
        </p>
      </div>

      <h2>2. Wallet addresses are public on-chain identifiers</h2>
      <div className="card">
        <p>
          When you connect a wallet, your wallet address is visible to the application so it can
          show your balances, trades and launches. Wallet addresses are public identifiers on the
          blockchain: anyone can look up the transactions and balances of an address on the block
          explorer. Connecting a wallet does not make your address private, and this Service does
          not promise anonymity.
        </p>
      </div>

      <h2>3. Data stored locally in your browser</h2>
      <div className="card">
        <p>
          The following data is stored locally in your browser only, and is not sent to a server
          by this app:
        </p>
        <ul>
          <li>Watchlist — tokens you follow.</li>
          <li>Drafts — unfinished token creation drafts.</li>
          <li>Settings — display, slippage and default trade amount preferences.</li>
        </ul>
        <p>
          Profile data is stored locally unless the operator enables an account backend. No
          account backend is enabled in the current build, so there is no server-side profile to
          edit or delete — clearing local data in Settings removes it from this browser.
        </p>
      </div>

      <h2>4. Token images and metadata</h2>
      <div className="card">
        <p>
          Token images and metadata you upload go to the configured storage provider. In this
          build that provider is local file storage on the application server. If the operator
          connects a cloud provider (for example Cloudinary, Supabase Storage or Pinata), uploads
          will go to that provider instead, and its own privacy terms will apply to the uploaded
          files. Note that local file storage does not persist on serverless hosting.
        </p>
      </div>

      <h2>5. Analytics</h2>
      <div className="card">
        <p>
          No analytics service is configured. This app does not run third-party analytics tracking.
        </p>
      </div>

      <h2>6. Notifications</h2>
      <div className="card">
        <p>
          No email or push notification service is configured. The app does not collect email
          addresses and does not send email or push notifications.
        </p>
      </div>

      <h2>7. Retention</h2>
      <div className="card">
        <p>
          Local data stays in your browser until you reset it (Settings → Local data → Reset local
          data). On-chain data — transactions, token launches and balances — is public and
          permanent on the GIWA Sepolia blockchain and cannot be deleted by this app.
        </p>
      </div>

      <h2>8. Contact</h2>
      <div className="card">
        <p>Contact: to be supplied by the owner.</p>
        <p>
          See also the <Link href="/terms">Terms of Service</Link> and the{" "}
          <Link href="/help">Help</Link> page.
        </p>
      </div>
    </div>
  );
}
