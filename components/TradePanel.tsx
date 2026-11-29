// Trade panel: live buy/sell on a V4 curve.
// Flow: live quote from the curve contract → unsigned swap plan from
// /api/trade/plan (shows amounts, minimum output, fee and any approval) →
// wallet review + signature → real transaction hash. Nothing is sent until
// the user signs in their wallet. No invented prices, no simulated trades.

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { encodeFunctionData } from "viem";
import type { LiveToken } from "@/lib/live";
import { CHAIN_NAME, explorerTx } from "@/lib/config";
import { useWallet } from "@/lib/wallet";
import { formatNumber, formatUnits, parseUnits } from "@/lib/amounts";

const ERC20_APPROVE_ABI = [
  { name: "approve", type: "function", stateMutability: "nonpayable", inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bool" }] },
] as const;

interface Planned {
  to: string;
  data: string;
  value: string;
  minimumAmountOut: string;
  quote: { amountIn: string; amountOut: string; fee: string; baseForQuote: boolean; blockNumber: string };
  approval: { token: string; spender: string; amount: string } | null;
}

async function waitForReceipt(hash: string, tries = 40): Promise<boolean> {
  const provider = (window as unknown as { ethereum?: { request: (a: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
  if (!provider) return false;
  for (let i = 0; i < tries; i++) {
    const receipt = (await provider.request({ method: "eth_getTransactionReceipt", params: [hash] })) as { status?: string } | null;
    if (receipt) return receipt.status === "0x1";
    await new Promise((r) => setTimeout(r, 3000));
  }
  return false;
}

export function TradePanel({ token }: { token: LiveToken }) {
  const { state, sendTransaction, switchToGiwa } = useWallet();
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("");
  const [slippage, setSlippage] = useState("1");
  const [quote, setQuote] = useState<Planned["quote"] | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [planned, setPlanned] = useState<Planned | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [txConfirmed, setTxConfirmed] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [balance, setBalance] = useState<{ ethRaw: string; tokenRaw?: string } | null>(null);

  const connected = state.status === "connected";
  const address = connected ? state.address : null;
  const wrongNetwork = connected && state.chainId !== 91342;
  const inDecimals = side === "buy" ? 18 : token.decimals;
  const outDecimals = side === "buy" ? token.decimals : 18;
  const inSymbol = side === "buy" ? "WETH" : token.symbol;
  const outSymbol = side === "buy" ? token.symbol : "WETH";

  let amountRaw: bigint | null = null;
  try {
    if (amount.trim()) amountRaw = parseUnits(amount, inDecimals);
  } catch {
    amountRaw = null;
  }
  const validAmount = amountRaw !== null && amountRaw > 0n;

  useEffect(() => {
    if (!address) {
      setBalance(null);
      return;
    }
    fetch(`/api/balance?address=${address}&token=${token.address}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) setBalance({ ethRaw: j.ethRaw, tokenRaw: j.tokenRaw });
      })
      .catch(() => undefined);
  }, [address, token.address]);

  const fetchQuote = useCallback(async () => {
    if (!validAmount || !amountRaw) {
      setQuote(null);
      return;
    }
    setQuoteLoading(true);
    setQuoteError(null);
    try {
      const res = await fetch(`/api/curve/${token.curve}/quote?amountIn=${amountRaw.toString()}&baseForQuote=${side === "sell"}`);
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Quote failed.");
      setQuote(json.quote as Planned["quote"]);
    } catch (e) {
      setQuote(null);
      setQuoteError(e instanceof Error ? e.message : "Quote failed.");
    } finally {
      setQuoteLoading(false);
    }
  }, [validAmount, amountRaw, token.curve, side]);

  useEffect(() => {
    const t = setTimeout(() => void fetchQuote(), 400);
    return () => clearTimeout(t);
  }, [fetchQuote]);

  const openReview = async () => {
    setError(null);
    setPlanError(null);
    setPlanned(null);
    if (!validAmount || !amountRaw || !address) {
      setError(!address ? "Connect your wallet first. The trade panel will keep your amount and side." : "Enter an amount greater than zero.");
      return;
    }
    if (wrongNetwork) {
      setError(`You are on chain ${state.chainId}. Switch to ${CHAIN_NAME} (91342) to trade.`);
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/trade/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          curve: token.curve,
          amountIn: amountRaw.toString(),
          baseForQuote: side === "sell",
          slippageBps: Math.round(Number(slippage) * 100),
          recipient: address,
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Could not plan the swap.");
      setPlanned(json.planned as Planned);
      setReviewOpen(true);
    } catch (e) {
      setPlanError(e instanceof Error ? e.message : "Could not plan the swap.");
    } finally {
      setSending(false);
    }
  };

  const confirmTrade = async () => {
    if (!planned || !address) return;
    setSending(true);
    setError(null);
    try {
      if (planned.approval) {
        const approveData = encodeFunctionData({
          abi: ERC20_APPROVE_ABI,
          functionName: "approve",
          args: [planned.approval.spender as `0x${string}`, BigInt(planned.approval.amount)],
        });
        const approveHash = await sendTransaction({ to: planned.approval.token, data: approveData, value: "0x0" });
        const ok = await waitForReceipt(approveHash);
        if (!ok) throw new Error(`Approval transaction ${approveHash} did not confirm. The swap was not sent.`);
      }
      const hash = await sendTransaction({ to: planned.to, data: planned.data, value: planned.value === "0" ? "0x0" : `0x${BigInt(planned.value).toString(16)}` });
      setTxHash(hash);
      setReviewOpen(false);
      setTxConfirmed(null);
      void waitForReceipt(hash).then((ok) => setTxConfirmed(ok));
      try {
        await fetch("/api/ops", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            operation: side,
            chainId: 91342,
            sender: address,
            status: "submitted",
            detail: `${side === "buy" ? "Bought" : "Sold"} on ${token.symbol} (${token.address}) — tx ${hash}`,
          }),
        });
      } catch { /* journal is best-effort */ }
    } catch (e) {
      setError(e instanceof Error ? e.message : "The transaction failed.");
    } finally {
      setSending(false);
    }
  };

  const balanceText =
    side === "buy"
      ? balance ? `Balance: ${formatUnits(BigInt(balance.ethRaw), 18, 4)} ETH · WETH balance is read at trade time` : "Balance: — (connect wallet to see yours)"
      : balance?.tokenRaw !== undefined
        ? `Balance: ${formatUnits(BigInt(balance.tokenRaw), token.decimals, 2)} ${token.symbol}`
        : "Balance: — (connect wallet to see yours)";

  return (
    <div className="card">
      <div className="tabs" role="tablist" aria-label="Trade side" style={{ marginTop: 0 }}>
        <button role="tab" aria-selected={side === "buy"} className={side === "buy" ? "active" : ""} onClick={() => setSide("buy")}>Buy</button>
        <button role="tab" aria-selected={side === "sell"} className={side === "sell" ? "active" : ""} onClick={() => setSide("sell")}>Sell</button>
      </div>

      {txHash ? (
        <div className="notice notice-green">
          <div className="strong">Transaction sent — {txConfirmed === true ? "confirmed" : txConfirmed === false ? "failed or not confirmed yet" : "waiting for confirmation"}</div>
          <div className="small mono" style={{ wordBreak: "break-all" }}>
            <a href={explorerTx(txHash)} target="_blank" rel="noreferrer">{txHash}</a>
          </div>
          <div className="small" style={{ marginTop: 6 }}>
            The receipt appears in <Link href="/activity">Activity</Link> once the scan range covers it.
          </div>
          <button className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => { setTxHash(null); setTxConfirmed(null); setAmount(""); setQuote(null); }}>Start another trade</button>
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
          <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
            <span className="small muted" style={{ alignSelf: "center" }}>{balanceText}</span>
          </div>

          <label className="field" htmlFor="trade-slippage">Slippage tolerance (%)</label>
          <select id="trade-slippage" className="select" value={slippage} onChange={(e) => setSlippage(e.target.value)}>
            <option value="0.5">0.5%</option>
            <option value="1">1%</option>
            <option value="3">3%</option>
            <option value="5">5%</option>
          </select>

          {quoteLoading ? (
            <p className="small muted" style={{ marginTop: 14 }}>Getting a live quote from the curve…</p>
          ) : quote ? (
            <div className="notice" style={{ marginTop: 14 }}>
              <dl className="kv" style={{ gridTemplateColumns: "140px 1fr" }}>
                <dt>You pay</dt><dd>{formatUnits(BigInt(quote.amountIn), inDecimals, 6)} {inSymbol}</dd>
                <dt>You receive (est.)</dt><dd>~{formatUnits(BigInt(quote.amountOut), outDecimals, 6)} {outSymbol}</dd>
                <dt>Quote fee</dt><dd>{formatUnits(BigInt(quote.fee), inDecimals, 6)} {inSymbol}</dd>
                <dt>Slippage</dt><dd>{slippage}%</dd>
                <dt>Quote block</dt><dd className="mono small">{quote.blockNumber}</dd>
              </dl>
              <p className="small muted" style={{ marginBottom: 0 }}>
                Live quote from the curve contract. It expires — review the fresh quote before signing.
              </p>
            </div>
          ) : null}
          {quoteError ? <div className="notice notice-red" style={{ marginTop: 12 }}>{quoteError}</div> : null}

          {error ? <div className="notice notice-red">{error}</div> : null}
          {planError ? <div className="notice notice-red">{planError}</div> : null}
          {!connected ? (
            <div className="notice">Connect your wallet to see balances and trade. Your amount and side are kept.</div>
          ) : null}
          {wrongNetwork ? (
            <div className="notice notice-amber">
              You are connected on the wrong network. <button className="btn btn-sm" onClick={() => void switchToGiwa()}>Switch to {CHAIN_NAME} (91342)</button>
            </div>
          ) : null}

          <button
            className="btn btn-primary"
            style={{ width: "100%", justifyContent: "center", marginTop: 12 }}
            onClick={() => void openReview()}
            disabled={sending || !validAmount}
          >
            {sending ? "Planning…" : !connected ? "Connect wallet to trade" : wrongNetwork ? `Switch to ${CHAIN_NAME}` : "Review trade"}
          </button>
          <p className="small muted" style={{ textAlign: "center", marginTop: 8 }}>
            Review first — nothing is sent until you sign in your wallet.
          </p>
        </>
      )}

      {reviewOpen && planned ? (
        <div role="dialog" aria-label="Review trade" style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div className="card" style={{ width: 460, maxWidth: "100%" }}>
            <h2 style={{ marginTop: 0 }}>Review {side === "buy" ? "buy" : "sell"} — {token.symbol}</h2>
            <dl className="kv">
              <dt>Chain</dt><dd>{CHAIN_NAME} (91342)</dd>
              <dt>Token</dt><dd>{token.name} ({token.symbol}) · <span className="mono small">{token.address}</span></dd>
              <dt>Curve</dt><dd className="mono small">{token.curve}</dd>
              <dt>You pay</dt><dd>{formatUnits(BigInt(planned.quote.amountIn), inDecimals, 6)} {inSymbol}</dd>
              <dt>You receive (est.)</dt><dd>~{formatUnits(BigInt(planned.quote.amountOut), outDecimals, 6)} {outSymbol}</dd>
              <dt>Minimum received</dt><dd>{formatUnits(BigInt(planned.minimumAmountOut), outDecimals, 6)} {outSymbol} (at {slippage}% slippage)</dd>
              <dt>Quote fee</dt><dd>{formatUnits(BigInt(planned.quote.fee), inDecimals, 6)} {inSymbol}</dd>
              <dt>Value sent</dt><dd>{planned.value === "0" ? "0 (token approval flow)" : `${formatUnits(BigInt(planned.value), 18, 6)} ETH`}</dd>
              {planned.approval ? (
                <>
                  <dt>Approval needed</dt><dd>Approve {formatUnits(BigInt(planned.approval.amount), inDecimals, 6)} {inSymbol} for <span className="mono small">{planned.approval.spender}</span> — a separate wallet confirmation, sent first.</dd>
                </>
              ) : null}
              <dt>Expiry</dt><dd>Quote is valid for this review only; a fresh quote is needed if you change anything.</dd>
            </dl>
            <div className="notice">Your wallet will ask you to sign this exact trade. Check the amounts in your wallet before confirming.</div>
            {error ? <div className="notice notice-red">{error}</div> : null}
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button className="btn" onClick={() => setReviewOpen(false)} disabled={sending}>Back to edit</button>
              <button className="btn btn-primary" onClick={() => void confirmTrade()} disabled={sending}>
                {sending ? "Waiting for wallet…" : planned.approval ? "Approve & sign trade" : "Sign in wallet"}
              </button>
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
