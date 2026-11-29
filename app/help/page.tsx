"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

interface Article {
  id: string;
  title: string;
  body: string;
}

const ARTICLES: Article[] = [
  {
    id: "launch",
    title: "How to launch a token",
    body: "Open Create, fill in your token name, symbol, description and image, and review the launch summary — supply, quote asset (WETH) and the Standard 6.5 WETH graduation target. Nothing is created until you confirm the review in your wallet. In DEMO mode the launch is a preview and no transaction is sent.",
  },
  {
    id: "trade",
    title: "How to trade",
    body: "Open a token page, choose Buy or Sell, enter an amount in WETH and check the quote, slippage and estimated output. Confirm the trade in your wallet. Prices move with every trade on the bonding curve, so check the quote again if you waited a while before signing.",
  },
  {
    id: "graduation",
    title: "How graduation works",
    body: "A token trades on its bonding curve until its net WETH reserve reaches the graduation target (Standard: 6.5 WETH). At that point the token can graduate: its liquidity migrates into an AMM pool and the curve stops. Graduation is a separate step — reaching the target does not migrate the token automatically.",
  },
  {
    id: "fees",
    title: "How to receive fees",
    body: "If you created a token, trading fees that belong to you accrue in your creator FeeVault. Open the Revenue page, check the claimable amount for each launch, and claim it — claiming is a transaction your wallet must approve. Fees are paid in WETH, not in the token itself.",
  },
  {
    id: "claim-release",
    title: "How to claim a release",
    body: "If tokens were locked for you, open the Releases page and find your lock. Once the cliff date has passed and an amount is vested and claimable, use the claim action and approve it in your wallet. Amounts that are still locked or before the cliff cannot be claimed yet.",
  },
  {
    id: "target",
    title: "What the 6.5 WETH target means",
    body: "The Standard graduation target is 6.5 WETH of net quote reserve collected on the bonding curve (6,500,000,000,000,000,000 raw units of 18-decimal WETH). It is the amount the curve must collect before the token can graduate into a pool. Older tokens may keep a different target they were created with — those are never relabeled.",
  },
  {
    id: "pending",
    title: "Pending transaction recovery",
    body: "If a transaction stays pending, do not resend it. First check the operation journal (Activity) and the block explorer for its hash. If it is confirmed, you are done. If it is still pending after a long time, you can speed it up or cancel it from inside your wallet. If the app shows an unknown outcome, treat it as unresolved and check the explorer before trying again.",
  },
  {
    id: "wrong-network",
    title: "Wrong network",
    body: "This app works on GIWA Sepolia (chain 91342). If your wallet is on another network, the app shows a warning and trading is blocked. Use the “Switch to GIWA Sepolia” button, or change the network manually in your wallet. Switching networks does not move any funds.",
  },
  {
    id: "rejected-signature",
    title: "Rejected signature",
    body: "If you reject a signature or transaction in your wallet, nothing happened on-chain and nothing was charged except nothing at all — a rejected request costs no gas. You can simply try again. If the app still shows the old review, refresh it and re-check the amounts before signing.",
  },
  {
    id: "unsupported",
    title: "Unsupported feature",
    body: "Some features are listed as setup-required or blocked-by-deployment on the Operator → Capabilities tab (for example ARL, ALMM, vaults, staking and presales). Those features are not available on GIWA Sepolia in this build, and the app will say so rather than pretend to run them. Ask the operator if you need one of them.",
  },
];

const ERRORS: { error: string; whatItMeans: string; recovery: string }[] = [
  {
    error: "Wrong network",
    whatItMeans: "Your wallet is on a different chain than GIWA Sepolia.",
    recovery: "Switch to GIWA Sepolia (chain 91342) in your wallet or with the in-app button.",
  },
  {
    error: "Connection rejected",
    whatItMeans: "You declined the wallet connection request.",
    recovery: "Nothing was connected. Connect again when ready.",
  },
  {
    error: "Transaction rejected",
    whatItMeans: "You declined to sign in your wallet.",
    recovery: "Nothing was sent and no gas was charged. Review and try again if you want.",
  },
  {
    error: "Insufficient funds for gas",
    whatItMeans: "Your wallet does not hold enough native ETH to pay the network fee.",
    recovery: "Get testnet ETH from a faucet (see Get started) and try again.",
  },
  {
    error: "Slippage / price moved",
    whatItMeans: "The price moved past your slippage limit before the trade executed.",
    recovery: "Refresh the quote, consider a slightly higher slippage, and review again.",
  },
  {
    error: "Pending transaction",
    whatItMeans: "Your transaction was submitted but is not confirmed yet.",
    recovery: "Wait, then check the explorer by hash. Do not resend the same action.",
  },
  {
    error: "Feature unavailable",
    whatItMeans: "The feature is blocked-by-deployment or setup-required.",
    recovery: "See the Operator → Capabilities tab for the reason. Contact the operator.",
  },
];

export default function HelpPage() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("General question");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ARTICLES;
    return ARTICLES.filter(
      (a) => a.title.toLowerCase().includes(q) || a.body.toLowerCase().includes(q),
    );
  }, [query]);

  function handleSupportSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="container page">
      <h1>Help</h1>
      <p className="muted">Answers to common questions, fee explanations, and error recovery.</p>

      <input
        className="input"
        type="search"
        placeholder="Search help articles…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search help articles"
      />

      <div className="grid grid-2" style={{ marginTop: 16 }}>
        {results.map((a) => (
          <article key={a.id} className="card">
            <h3 style={{ marginTop: 0 }}>{a.title}</h3>
            <p className="muted">{a.body}</p>
          </article>
        ))}
      </div>
      {results.length === 0 ? (
        <div className="notice" style={{ marginTop: 16 }}>
          No help article matches “{query}”. Try a different word, or use the support form below.
        </div>
      ) : null}

      <h2 id="fees">Fee explanation</h2>
      <div className="card">
        <p>
          When you trade on a bonding curve, a small fee is taken on the trade. Part of that fee
          goes to the protocol, and part goes to the token creator — the creator share is a share
          of the non-protocol fees collected on that token&apos;s trades.
        </p>
        <p>
          The creator share is <strong>not</strong> a share of trading volume. A token with large
          volume but tiny fees earns its creator little, and a token with no trades earns nothing.
          Creator fees accrue in WETH in the creator&apos;s FeeVault and must be claimed; they are
          not paid out automatically.
        </p>
        <p className="muted small">
          Exact fee rates are set by the operator&apos;s launch configuration. Check the token page
          and the launch review for the rates that apply to a specific token.
        </p>
      </div>

      <h2>Common errors</h2>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Error</th>
              <th>What it means</th>
              <th>How to recover</th>
            </tr>
          </thead>
          <tbody>
            {ERRORS.map((row) => (
              <tr key={row.error}>
                <td className="strong">{row.error}</td>
                <td style={{ whiteSpace: "normal" }}>{row.whatItMeans}</td>
                <td style={{ whiteSpace: "normal" }}>{row.recovery}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Contact support / report a problem</h2>
      <div className="card">
        {submitted ? (
          <div className="notice notice-amber">
            Support delivery is not configured yet — your message was not sent. Contact the
            operator directly.
          </div>
        ) : (
          <form onSubmit={handleSupportSubmit}>
            <label className="field" htmlFor="support-topic">Topic</label>
            <select
              id="support-topic"
              className="select"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            >
              <option>General question</option>
              <option>Trading problem</option>
              <option>Launch problem</option>
              <option>Fees or claim problem</option>
              <option>Bug report</option>
            </select>
            <label className="field" htmlFor="support-message">Message</label>
            <textarea
              id="support-message"
              className="textarea"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe what happened, what you expected, and the steps you took."
              required
            />
            <div style={{ marginTop: 12 }}>
              <button type="submit" className="btn btn-primary">
                Send message
              </button>
            </div>
            <p className="field-hint">
              No email or notification service is configured yet, so this form cannot deliver
              anything. Your message stays in this browser until delivery is set up.
            </p>
          </form>
        )}
        <p className="muted small" style={{ marginTop: 12 }}>
          You can also read the <Link href="/terms">Terms</Link> and{" "}
          <Link href="/privacy">Privacy</Link> pages.
        </p>
      </div>
    </div>
  );
}
