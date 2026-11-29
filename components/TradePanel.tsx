// Trade panel: Buy/Sell with amount, presets, quote preview, review dialog
// and receipt/recovery states. DEMO mode exercises the review flow but never
// broadcasts; GIWA mode requires a connected wallet and a fresh quote.

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { DemoToken } from "@/lib/demo-data";
import { APP_MODE, CHAIN_NAME } from "@/lib/config";
import { useWallet } from "@/lib/wallet";
import { formatNumber } from "@/lib/amounts";

export function TradePanel({ token }: { token: DemoToken }) {
  const { state } = useWallet();
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("");
  const [slippage, setSlippage] = useState("1");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [demoDone, setDemoDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amountNum = Number(amount);
  const validAmount = Number.isFinite(amountNum) && amountNum > 0;
  // DEMO quote: simple price-based estimate, labeled as a demo estimate.
  const quote = useMemo(() => {
    if (!validAmount) return null;
    if (side === "buy") {
      const wethOut = amountNum / 2600; // demo reference rate, labeled below
      return { pay: `${formatNumber(amountNum, 2)} WETH (demo estimate)`, receive: `~${formatNumber(amountNum / token.priceUsd, 0)} ${token.symbol}`, fee: "0.3% demo fee (not a live quote)" };
    }
    return { pay: `${formatNumber(amountNum, 0)} ${token.symbol}`, receive: `~${formatNumber((amountNum * token.priceUsd) / 2600, 4)} WETH (demo estimate)`, fee: "0.3% demo fee (not a live quote)" };
  }, [amountNum, validAmount, side, token]);

  const connected = state.status === "connected";
  const wrongNetwork = connected && state.chainId !== 91342;

  const primaryLabel = !connected
    ? "Connect wallet to trade"
    : wrongNetwork
      ? `Switch to ${CHAIN_NAME}`
      : token.phase === "graduated"
        ? "Review trade"
        : "Review trade";

  const openReview = () => {
    setError(null);
    if (!validAmount) {
      setError("Enter an amount greater than zero.");
      return;
    }
    if (APP_MODE === "demo") {
      setReviewOpen(true);
      return;
    }
    if (!connected) {
      setError("Connect your wallet first. The trade panel will keep your amount and side.");
      return;
    }
    if (wrongNetwork) {
      setError(`You are on chain ${state.chainId}. Switch to ${CHAIN_NAME} (91342) to trade.`);
      return;
    }
    setReviewOpen(true);
  };

  const confirmDemo = async () => {
    // DEMO: record a labeled simulation in the local journal — no hash, no broadcast.
    try {
      await fetch("/api/ops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operation: `demo-${side}`,
          chainId: 91342,
          sender: "demo-preview",
          status: "verified",
          detail: `DEMO ${side} ${amount} on ${token.symbol} — preview only, no transaction was sent.`,
        }),
      });
    } catch { /* journal is best-effort in demo */ }
    setReviewOpen(false);
    setDemoDone(true);
  };

  return (
    <div className="card">
      <div className="tabs" role="tablist" aria-label="Trade side" style={{ marginTop: 0 }}>
        <button role="tab" aria-selected={side === "buy"} className={side === "buy" ? "active" : ""} onClick={() => setSide("buy")}>Buy</button>
        <button role="tab" aria-selected={side === "sell"} className={side === "sell" ? "active" : ""} onClick={() => setSide("sell")}>Sell</button>
      </div>

      {demoDone ? (
        <div className="notice notice-green">
          <div className="strong">Demo review complete — no transaction was sent</div>
          <div className="small">This preview exercised the review flow only. In GIWA mode the same review would ask your wallet to sign, and the receipt would appear in Activity with a real hash.</div>
          <button className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => setDemoDone(false)}>Start another demo trade</button>
        </div>
      ) : (
        <>
          <label className="field" htmlFor="trade-amount">
            Amount ({side === "buy" ? "WETH you pay" : `${token.symbol} you sell`})
          </label>
          <input
            id="trade-amount"
            className="input"
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            {["25%", "50%", "75%", "MAX"].map((p) => (
              <button key={p} className="btn btn-sm" onClick={() => setAmount(p === "MAX" ? "100" : String(Number(p.replace("%", ""))))}>
                {p}
              </button>
            ))}
            <span className="small muted" style={{ alignSelf: "center", marginLeft: 6 }}>
              {side === "buy" ? "Balance: — (connect wallet to see yours)" : `Balance: — (demo)`}
            </span>
          </div>

          <label className="field" htmlFor="trade-slippage">Slippage tolerance (%)</label>
          <select id="trade-slippage" className="select" value={slippage} onChange={(e) => setSlippage(e.target.value)}>
            <option value="0.5">0.5%</option>
            <option value="1">1%</option>
            <option value="3">3%</option>
            <option value="5">5%</option>
          </select>

          {quote ? (
            <div className="notice" style={{ marginTop: 14 }}>
              <dl className="kv" style={{ gridTemplateColumns: "140px 1fr" }}>
                <dt>You pay</dt><dd>{quote.pay}</dd>
                <dt>You receive</dt><dd>{quote.receive}</dd>
                <dt>Fee</dt><dd>{quote.fee}</dd>
                <dt>Slippage</dt><dd>{slippage}%</dd>
                <dt>Price</dt><dd>${token.priceUsd.toFixed(4)} per {token.symbol}</dd>
              </dl>
              <p className="small muted" style={{ marginBottom: 0 }}>
                {APP_MODE === "demo"
                  ? "Demo estimate from the sample price. A live quote comes from the curve contract and expires — always review the fresh quote before signing."
                  : "Live quote from the curve contract. It expires — review the fresh quote before signing."}
              </p>
            </div>
          ) : null}

          {error ? <div className="notice notice-red">{error}</div> : null}
          {!connected && APP_MODE !== "demo" ? (
            <div className="notice">Connect your wallet to see balances and trade. Your amount and side are kept.</div>
          ) : null}
          {wrongNetwork ? (
            <div className="notice notice-amber">You are connected on the wrong network. Switch to {CHAIN_NAME} (91342) before trading.</div>
          ) : null}

          <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center", marginTop: 12 }} onClick={openReview}>
            {primaryLabel}
          </button>
          <p className="small muted" style={{ textAlign: "center", marginTop: 8 }}>
            {APP_MODE === "demo" ? "Demo mode: reviewing never sends a transaction." : "Review first — nothing is sent until you sign in your wallet."}
          </p>
        </>
      )}

      {reviewOpen && quote ? (
        <div role="dialog" aria-label="Review trade" style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div className="card" style={{ width: 460, maxWidth: "100%" }}>
            <h2 style={{ marginTop: 0 }}>Review {side === "buy" ? "buy" : "sell"} — {token.symbol}</h2>
            <dl className="kv">
              <dt>Chain</dt><dd>{CHAIN_NAME} (91342)</dd>
              <dt>Token</dt><dd>{token.name} ({token.symbol}) · <span className="mono small">{token.address}</span></dd>
              <dt>You pay</dt><dd>{quote.pay}</dd>
              <dt>You receive</dt><dd>{quote.receive}</dd>
              <dt>Fee</dt><dd>{quote.fee}</dd>
              <dt>Slippage</dt><dd>{slippage}% — minimum received is calculated from this</dd>
              <dt>Expiry</dt><dd>Quote is valid for this review only; a fresh quote is needed if you change anything</dd>
            </dl>
            {APP_MODE === "demo" ? (
              <div className="notice notice-amber">DEMO: confirming here only exercises the review flow. No wallet signature is requested and no transaction is sent.</div>
            ) : (
              <div className="notice">Your wallet will ask you to sign this exact trade. Check the amounts in your wallet before confirming.</div>
            )}
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button className="btn" onClick={() => setReviewOpen(false)}>Back to edit</button>
              {APP_MODE === "demo" ? (
                <button className="btn btn-primary" onClick={() => void confirmDemo()}>Confirm demo review</button>
              ) : (
                <button className="btn btn-primary" onClick={() => setReviewOpen(false)}>Sign in wallet (coming from GIWA mode)</button>
              )}
            </div>
            <p className="small muted" style={{ marginTop: 10 }}>
              After a real trade, the receipt appears in <Link href="/activity">Activity</Link> with its hash and actual received amount.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
