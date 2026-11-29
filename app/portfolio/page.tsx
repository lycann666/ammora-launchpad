"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useWallet } from "@/lib/wallet";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { formatNumber, formatUnits, shortAddress } from "@/lib/amounts";
import { EmptyState, Metric, PhaseBadge } from "@/components/ui";
import { TokenArt, tokenUrl } from "@/components/tokens";
import type { LiveToken } from "@/lib/live";

const TABS = ["holdings", "created", "activity"] as const;
type Tab = (typeof TABS)[number];

function tabLabel(tab: Tab): string {
  return tab === "holdings" ? "Holdings" : tab === "created" ? "Created" : "Activity";
}

interface HoldingRow {
  token: LiveToken;
  balanceRaw: string;
}

interface ActivityRow {
  kind: string;
  blockNumber: string;
  txHash: string;
  token?: string;
  detail: string;
}

function PortfolioInner() {
  const { state: walletState, connect } = useWallet();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab") ?? "holdings";
  const tab: Tab = (TABS as readonly string[]).includes(rawTab) ? (rawTab as Tab) : "holdings";

  const walletAddress = walletState.status === "connected" ? walletState.address : null;
  const [holdings, setHoldings] = useState<HoldingRow[]>([]);
  const [created, setCreated] = useState<LiveToken[]>([]);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [scanNote, setScanNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!walletAddress) {
      setHoldings([]);
      setCreated([]);
      setActivity([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const [tokensRes, actRes] = await Promise.all([
          fetch("/api/tokens?window=50000"),
          fetch(`/api/activity?address=${walletAddress}&window=50000`),
        ]);
        const tokensJson = await tokensRes.json();
        const actJson = await actRes.json();
        if (cancelled) return;
        if (tokensJson.ok === false) throw new Error(tokensJson.error || "Discovery scan failed.");
        const tokens = (tokensJson.tokens ?? []) as LiveToken[];
        setCreated(tokens.filter((t) => t.creator.toLowerCase() === walletAddress.toLowerCase()));
        if (actJson.ok) {
          setActivity(actJson.rows as ActivityRow[]);
          setScanNote(`Scanned blocks ${actJson.fromBlock}–${actJson.toBlock}.`);
        }
        const rows: HoldingRow[] = [];
        for (const t of tokens) {
          try {
            const b = await fetch(`/api/balance?address=${walletAddress}&token=${t.address}`);
            const bj = await b.json();
            if (bj.ok && bj.tokenRaw && BigInt(bj.tokenRaw) > 0n) rows.push({ token: t, balanceRaw: bj.tokenRaw });
          } catch { /* skip unreadable balance */ }
          if (cancelled) return;
        }
        if (!cancelled) setHoldings(rows);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Portfolio load failed.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [walletAddress]);

  return (
    <div className="container page">
      <h1>Portfolio</h1>
      <p className="muted">
        Your account on {CHAIN_NAME} (chain {CHAIN_ID}) · Live chain data. No USD valuation is shown — there is no
        authorized price feed for these tokens.
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <dl className="kv">
          <dt>Account</dt>
          <dd className="mono">{walletAddress ?? "Not connected"}</dd>
          <dt>Network</dt>
          <dd>
            {CHAIN_NAME} · chain {CHAIN_ID}
            {walletState.status === "connected" && walletState.chainId !== CHAIN_ID ? (
              <span className="badge badge-amber" style={{ marginLeft: 8 }}>
                Wallet is on chain {walletState.chainId}, not {CHAIN_NAME}
              </span>
            ) : null}
          </dd>
        </dl>
      </div>

      {!walletAddress ? (
        <>
          <div className="notice notice-blue">
            <div className="strong">Connect your wallet to see your portfolio</div>
            <p className="small" style={{ margin: "6px 0 10px" }}>
              Nothing is shown until you connect — this page does not invent holdings for a disconnected visitor.
            </p>
            <button className="btn btn-primary" onClick={() => void connect()}>
              Connect wallet
            </button>
            {walletState.status === "error" ? (
              <p className="field-error">{walletState.message}</p>
            ) : null}
          </div>
          <EmptyState
            title="No portfolio yet"
            body="Connect a wallet and your live holdings, created launches and activity will appear here."
            actionLabel="Browse launches"
            actionHref="/launches"
          />
        </>
      ) : (
        <>
          <div className="card" style={{ marginBottom: 8 }}>
            <div className="grid grid-3">
              <Metric label="Holdings" value={loading ? "…" : String(holdings.length)} sub="Discovered tokens with a nonzero balance" />
              <Metric label="Launches created" value={loading ? "…" : String(created.length)} sub="In the scanned range (last 50,000 blocks)" />
              <Metric label="Activity rows" value={loading ? "…" : String(activity.length)} sub="Launch + transfer events in the scanned range" />
            </div>
            <p className="small muted" style={{ margin: "12px 0 0" }}>
              Balances are live ERC20 reads for tokens found by the discovery scan. Tokens outside the scanned range
              are not shown. {scanNote}
            </p>
          </div>

          {error ? <div className="notice notice-red">{error}</div> : null}

          <div className="tabs" role="tablist" aria-label="Portfolio sections">
            {TABS.map((t) => (
              <Link
                key={t}
                href={`/portfolio?tab=${t}`}
                role="tab"
                aria-selected={tab === t}
                className={tab === t ? "active" : ""}
              >
                {tabLabel(t)}
              </Link>
            ))}
          </div>

          {tab === "holdings" ? (
            loading ? (
              <p className="muted">Reading live balances…</p>
            ) : holdings.length === 0 ? (
              <EmptyState
                title="No holdings"
                body="This account holds no discovered tokens with a nonzero balance in the scanned range."
                actionLabel="Browse launches"
                actionHref="/launches"
              />
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Token</th>
                      <th className="num">Balance</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {holdings.map((h) => (
                      <tr key={h.token.address}>
                        <td>
                          <Link href={tokenUrl(h.token)} className="token-row-link">
                            <TokenArt token={h.token} size={32} />
                            <span>
                              {h.token.name} <span className="sym">{h.token.symbol}</span>
                            </span>
                          </Link>
                        </td>
                        <td className="num">{formatUnits(BigInt(h.balanceRaw), h.token.decimals, 2)} {h.token.symbol}</td>
                        <td>
                          <Link className="btn btn-sm" href={tokenUrl(h.token)}>
                            Open
                          </Link>{" "}
                          <Link className="btn btn-sm" href={tokenUrl(h.token)}>
                            Trade
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : null}

          {tab === "created" ? (
            loading ? (
              <p className="muted">Scanning for your launches…</p>
            ) : created.length === 0 ? (
              <EmptyState
                title="No launches created"
                body="This account has not created any launches in the scanned range (last 50,000 blocks)."
                actionLabel="Create a launch"
                actionHref="/create"
              />
            ) : (
              <div className="grid grid-3">
                {created.map((t) => (
                  <div className="card" key={t.address}>
                    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      <TokenArt token={t} size={48} />
                      <div>
                        <div className="strong">{t.name}</div>
                        <div className="small muted">{t.symbol}</div>
                      </div>
                    </div>
                    <p className="small muted">{t.description || "No description in the launch metadata."}</p>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <PhaseBadge token={t} />
                    </div>
                    <div style={{ marginTop: 10 }}>
                      <Link className="btn btn-sm" href={tokenUrl(t)}>
                        Open
                      </Link>{" "}
                      <Link className="btn btn-sm" href={`/creator/${t.chainId}/${t.address}`}>
                        Manage
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : null}

          {tab === "activity" ? (
            loading ? (
              <p className="muted">Scanning activity…</p>
            ) : activity.length === 0 ? (
              <EmptyState
                title="No activity in the scanned range"
                body="No launch or transfer events for this account were found in the last 50,000 blocks."
                actionLabel="Browse launches"
                actionHref="/launches"
              />
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Block</th>
                      <th>Type</th>
                      <th>Detail</th>
                      <th>Transaction</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activity.map((a) => (
                      <tr key={`${a.txHash}-${a.blockNumber}`}>
                        <td>{a.blockNumber}</td>
                        <td>{a.kind}</td>
                        <td>{a.detail}</td>
                        <td>
                          <a href={`https://sepolia-explorer.giwa.io/tx/${a.txHash}`} target="_blank" rel="noreferrer" className="mono small">
                            {shortAddress(a.txHash)}
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : null}

          <p className="small muted" style={{ marginTop: 16 }}>
            Liquidity positions are not shown here: no ARL/ALMM deployment is verified on GIWA Sepolia in this
            profile, so positions cannot be read honestly. See <Link href="/liquidity">Liquidity</Link>. Vesting
            releases live on <Link href="/vesting">Releases</Link> and are read from the real TokenLock deployment.
          </p>
        </>
      )}
    </div>
  );
}

export default function PortfolioPage() {
  return (
    <Suspense fallback={<div className="container page"><p className="muted">Loading portfolio…</p></div>}>
      <PortfolioInner />
    </Suspense>
  );
}
