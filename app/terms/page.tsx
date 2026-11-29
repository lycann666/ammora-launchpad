import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="container page">
      <h1>Terms of Service</h1>
      <p className="muted">My Launchpad — revision date 2026-11-29.</p>

      <div className="notice notice-amber">
        <strong>DRAFT — not approved.</strong> These terms are a draft prepared for the owner to
        review. They are not approved, not final, and not legal advice.
      </div>

      <h2>1. What the service is</h2>
      <div className="card">
        <p>
          My Launchpad (&ldquo;the Service&rdquo;) is a web application for discovering, trading
          and launching tokens, and for managing creator fee revenue and token releases. The
          Service provides an interface to smart contracts; it does not hold user funds and does
          not execute transactions on a user&apos;s behalf.
        </p>
      </div>

      <h2>2. Testnet-only nature</h2>
      <div className="card">
        <p>
          The Service operates on the GIWA Sepolia test network (chain 91342) only. All tokens,
          balances and transactions on this network are test artifacts with no real-world monetary
          value. Nothing on this network should be treated as an investment, and testnet activity
          creates no claim to any real asset.
        </p>
        <p>
          The application currently runs in DEMO mode. Sample tokens shown in the interface are
          labeled demo data and are not live chain data.
        </p>
      </div>

      <h2>3. No financial advice</h2>
      <div className="card">
        <p>
          Nothing in the Service — including token listings, prices, rankings, graduation progress
          or fee figures — is financial advice, an offer, or a recommendation to buy, sell or hold
          any token. Users make their own decisions and bear their own risks.
        </p>
      </div>

      <h2>4. User responsibilities</h2>
      <div className="card">
        <ul>
          <li>Keep your wallet, seed phrase and private keys safe. Never share them with anyone, including the operator.</li>
          <li>Check every transaction review in your wallet before signing — token, amounts, fees and destination.</li>
          <li>Make sure you are on the correct network (GIWA Sepolia, chain 91342) before transacting.</li>
          <li>Only launch tokens you have the right to launch, and do not use the Service to mislead others.</li>
          <li>Comply with the laws that apply to you.</li>
        </ul>
      </div>

      <h2>5. Fees</h2>
      <div className="card">
        <p>
          Trading and launch fees, including any creator fee share, are set by the
          operator-configured launch policy. The exact rates that apply to a token are shown in
          its launch review and on its token page. Network (gas) fees are charged by the GIWA
          Sepolia network in native ETH and are separate from any app or protocol fee.
        </p>
      </div>

      <h2>6. Availability and liability</h2>
      <div className="card">
        <p>
          The Service is provided as-is, without warranties of any kind. The operator is not liable
          for testnet losses, failed or pending transactions, incorrect demo data, or downtime. The
          operator may change, suspend or discontinue the Service at any time.
        </p>
      </div>

      <h2>7. Contact</h2>
      <div className="card">
        <p>Contact: to be supplied by the owner.</p>
        <p>
          See also the <Link href="/privacy">Privacy</Link> page and the{" "}
          <Link href="/help">Help</Link> page.
        </p>
      </div>
    </div>
  );
}
