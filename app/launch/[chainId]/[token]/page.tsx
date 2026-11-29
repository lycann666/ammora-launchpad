"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { tokenArtwork, progressPct, phaseLabel, type LiveToken } from "@/lib/live";
import { formatNumber, formatUnits, shortAddress } from "@/lib/amounts";
import { CHAIN_NAME, explorerAddress, explorerTx } from "@/lib/config";
import { useWallet } from "@/lib/wallet";
import { Metric, PhaseBadge, PhaseProgress, EmptyState } from "@/components/ui";
import { TokenArt, WatchButton, tokenUrl } from "@/components/tokens";
import { ChartPanel } from "@/components/ChartPanel";
import { TradePanel } from "@/components/TradePanel";

type TabId = "activity" | "about" | "graduation";
const TABS: { id: TabId; label: string }[] = [
  { id: "activity", label: "Activity" },
  { id: "about", label: "About" },
  { id: "graduation", label: "Graduation" },
];

function tabFromParam(value: string | null): TabId {
  return TABS.some((t) => t.id === value) ? (value as TabId) : "activity";
}

interface ActivityRow {
  kind: string;
  blockNumber: string;
  txHash: string;
  token?: string;
  from?: string;
  to?: string;
  valueRaw?: string;
  detail: string;
}

function TokenDetailInner({ chainId, tokenAddress }: { chainId: string; tokenAddress: string }) {
  const searchParams = useSearchParams();
  const tab = tabFromParam(searchParams?.get("tab"));
  const [copied, setCopied] = useState<string | null>(null);
  const [token, setToken] = useState<LiveToken | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [activityNote, setActivityNote] = useState("");
  const [activityLoading, setActivityLoading] = useState(false);
  const [graduating, setGraduating] = useState(false);
  const [gradError, setGradError] = useState<string | null>(null);
  const [gradTx, setGradTx] = useState<string | null>(null);
  const { state: walletState, sendTransaction } = useWallet();

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/token/${tokenAddress}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok || !json.ok) throw new Error(json.error || "Token could not be read.");
        setToken(json.token as LiveToken);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Token could not be read."))
      .finally(() => setLoading(false));
  }, [tokenAddress]);

  useEffect(() => {
    if (!token) return;
    setActivityLoading(true);
    fetch(`/api/activity?address=${token.creator}&window=10000&token=${token.address}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) {
          setActivity(j.rows as ActivityRow[]);
          setActivityNote(`Scanned blocks ${j.fromBlock}–${j.toBlock}. Only transfers involving the creator and this token are shown in this range.`);
        }
      })
      .catch(() => undefined)
      .finally(() => setActivityLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="container page">
        <p className="muted">Reading {tokenAddress} live from GIWA Sepolia…</p>
      </div>
    );
  }

  if (!token || error) {
    return (
      <div className="container page">
        <h1>Token not found</h1>
        <p className="muted">
          {error || `No live launch data for address ${tokenAddress} on chain ${chainId} (${CHAIN_NAME}).`}
        </p>
        <div className="card">
          <p className="small">Check the address for typos, or browse the launches found by the discovery scan.</p>
          <Link className="btn btn-primary" href="/launches">Back to Discover</Link>
        </div>
      </div>
    );
  }

  const canonicalUrl = typeof window !== "undefined" ? `${window.location.origin}${tokenUrl(token)}` : tokenUrl(token);
  const copyText = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  };

  const pct = progressPct(token);
  const tabHref = (id: TabId) => `${tokenUrl(token)}?tab=${id}`;

  const graduate = async () => {
    setGradError(null);
    if (walletState.status !== "connected") {
      setGradError("Connect your wallet first — graduation is a real transaction signed by your wallet.");
      return;
    }
    setGraduating(true);
    try {
      const res = await fetch(`/api/curve/${token.curve}/graduate`, { method: "POST" });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Could not plan graduation.");
      const hash = await sendTransaction({ to: json.planned.to, data: json.planned.data, value: json.planned.value === "0" ? "0x0" : `0x${BigInt(json.planned.value).toString(16)}` });
      setGradTx(hash);
    } catch (e) {
      setGradError(e instanceof Error ? e.message : "Graduation failed.");
    } finally {
      setGraduating(false);
    }
  };

  return (
    <div className="container page">
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
          <TokenArt token={token} size={64} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <h1 style={{ margin: 0 }}>{token.name}</h1>
              <span className="strong muted">{token.symbol}</span>
              <PhaseBadge token={token} />
              <span className="badge badge-green">Live</span>
            </div>
            <p className="muted" style={{ margin: "6px 0" }}>{token.description || "No description in the launch metadata."}</p>
            <div className="small" style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
              <span>{CHAIN_NAME} ({token.chainId})</span>
              <a className="mono" href={explorerAddress(token.address)} target="_blank" rel="noreferrer">
                {shortAddress(token.address)}
              </a>
              <button className="btn btn-sm" onClick={() => void copyText(token.address, "address")}>
                {copied === "address" ? "Copied" : "Copy address"}
              </button>
              <button className="btn btn-sm" onClick={() => void copyText(canonicalUrl, "link")}>
                {copied === "link" ? "Link copied" : "Share"}
              </button>
              <WatchButton token={token} />
            </div>
            <div className="small" style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
              <span>
                Creator:{" "}
                <Link href={`/profile/${token.chainId}/${token.creator}`}>{shortAddress(token.creator)}</Link>
              </span>
              <span>
                Curve: <a className="mono" href={explorerAddress(token.curve)} target="_blank" rel="noreferrer">{shortAddress(token.curve)}</a>
              </span>
              <span>Config #{token.configId}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="grid grid-4">
          <Metric label="Quote reserve" value={`${formatNumber(token.quoteReserveWeth, 4)} WETH`} sub="Live curve reserve" />
          <Metric label="Graduation target" value={`${formatNumber(token.targetWeth, 2)} WETH`} sub="Migration quote threshold" />
          <Metric label="Progress" value={`${pct.toFixed(1)}%`} sub={phaseLabel(token)} />
          <Metric label="Total supply" value={token.totalSupplyRaw ? formatUnits(BigInt(token.totalSupplyRaw), token.decimals, 0) : "—"} sub={`${token.symbol} · ${token.decimals} decimals`} />
        </div>
        <div style={{ marginTop: 14 }}>
          <PhaseProgress token={token} />
        </div>
        <p className="small muted" style={{ marginBottom: 0 }}>
          Live chain data at block {token.blockNumber}. No price, market cap or holder count is shown — there is no authorized indexer for those figures on GIWA Sepolia.
        </p>
      </div>

      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <div style={{ minWidth: 0 }}>
          <ChartPanel token={token} />

          <div className="tabs" role="tablist" aria-label="Token research">
            {TABS.map((t) => (
              <Link key={t.id} href={tabHref(t.id)} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "active" : ""}>
                {t.label}
              </Link>
            ))}
          </div>

          {tab === "activity" ? (
            <div>
              <h2 style={{ marginTop: 0 }}>Activity</h2>
              {activityLoading ? (
                <p className="muted small">Scanning recent blocks for this token…</p>
              ) : activity.length === 0 ? (
                <EmptyState
                  title="No activity in the scanned range"
                  body="No transfers involving the creator and this token were found in the last 10,000 blocks. Older activity outside the range is not shown."
                />
              ) : (
                <div className="table-wrap">
                  <table className="data">
                    <thead>
                      <tr><th>Block</th><th>Event</th><th>Detail</th><th>Transaction</th></tr>
                    </thead>
                    <tbody>
                      {activity.map((a) => (
                        <tr key={`${a.txHash}-${a.blockNumber}`}>
                          <td>{a.blockNumber}</td>
                          <td><span className="badge">{a.kind}</span></td>
                          <td className="small">{a.detail}</td>
                          <td>
                            <a href={explorerTx(a.txHash)} target="_blank" rel="noreferrer" className="mono small">{shortAddress(a.txHash)}</a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="small muted">{activityNote}</p>
            </div>
          ) : null}

          {tab === "about" ? (
            <div>
              <h2 style={{ marginTop: 0 }}>About {token.name}</h2>
              <p>{token.description || "No description in the launch metadata."}</p>
              <dl className="kv">
                <dt>Creator</dt>
                <dd>
                  <Link href={`/profile/${token.chainId}/${token.creator}`}>{shortAddress(token.creator)}</Link>
                </dd>
                <dt>Token address</dt>
                <dd className="mono small">{token.address}</dd>
                <dt>Curve address</dt>
                <dd className="mono small">{token.curve}</dd>
                <dt>Chain</dt>
                <dd>{CHAIN_NAME} ({token.chainId})</dd>
                <dt>Supply</dt>
                <dd>{token.totalSupplyRaw ? `${formatUnits(BigInt(token.totalSupplyRaw), token.decimals, 0)} ${token.symbol}` : "—"} · {token.decimals} decimals</dd>
                <dt>Graduation target</dt>
                <dd>{formatNumber(token.quoteReserveWeth, 2)} / {formatNumber(token.targetWeth, 2)} WETH collected</dd>
                <dt>Phase</dt>
                <dd>{phaseLabel(token)}</dd>
                <dt>Config</dt>
                <dd>Config #{token.configId} on Registry 0x6d043014972b87406C4757a5f2d655A24e0b0aF9</dd>
                <dt>LP / vesting terms</dt>
                <dd>
                  On graduation the curve migrates into an AMM pool. Reaching the WETH target does not by itself complete pool migration — migration is a separate step.
                </dd>
              </dl>
              <div style={{ marginTop: 12 }}>
                <img src={tokenArtwork(token)} alt={`${token.name} artwork`} width={96} height={96} className="token-art" />
                <p className="small muted">Artwork is a generated letter tile — the launch metadata carries no image.</p>
              </div>
            </div>
          ) : null}

          {tab === "graduation" ? (
            <div>
              <h2 style={{ marginTop: 0 }}>Graduation</h2>
              <PhaseProgress token={token} />
              <p className="small" style={{ marginTop: 10 }}>
                {token.statusLabel === "Migrated" ? (
                  <>This token has graduated and migrated to its AMM pool.{" "}
                    <a href={explorerAddress(token.canonicalPool)} target="_blank" rel="noreferrer">
                      View pool contract ({shortAddress(token.canonicalPool)})
                    </a>
                  </>
                ) : pct >= 100 ? (
                  <>Target reached — migration is a separate transaction. Anyone with gas can submit it; it migrates the curve into its AMM pool.</>
                ) : (
                  <>On the bonding curve at {pct.toFixed(1)}% of its {formatNumber(token.targetWeth, 2)} WETH target. Reaching the target is separate from completing pool migration.</>
                )}
              </p>
              {token.statusLabel !== "Migrated" && pct >= 100 ? (
                <div>
                  <button className="btn btn-primary" onClick={() => void graduate()} disabled={graduating}>
                    {graduating ? "Planning…" : "Migrate to pool (graduate)"}
                  </button>
                  {gradError ? <div className="notice notice-red" style={{ marginTop: 10 }}>{gradError}</div> : null}
                  {gradTx ? (
                    <div className="notice notice-green" style={{ marginTop: 10 }}>
                      Graduation transaction sent: <a className="mono small" href={explorerTx(gradTx)} target="_blank" rel="noreferrer">{shortAddress(gradTx)}</a>
                    </div>
                  ) : null}
                </div>
              ) : null}
              <p className="small muted" style={{ marginBottom: 0 }}>
                Curve progress: {formatNumber(token.quoteReserveWeth, 2)} / {formatNumber(token.targetWeth, 2)} WETH. Status: {token.statusLabel}.
              </p>
            </div>
          ) : null}
        </div>

        <div style={{ minWidth: 0 }}>
          <TradePanel token={token} />

          <div className="card" style={{ marginTop: 16 }}>
            <h3 style={{ marginTop: 0 }}>Graduation</h3>
            <PhaseProgress token={token} />
            <p className="small" style={{ marginTop: 10 }}>
              {token.statusLabel === "Migrated" ? (
                <>This token has graduated and migrated to its AMM pool. <Link href="/liquidity">View pool positions</Link>.</>
              ) : pct >= 80 ? (
                <>Ready to migrate soon — the curve is at {pct.toFixed(1)}% of its {formatNumber(token.targetWeth, 2)} WETH target. Reaching the target is separate from completing pool migration; migration is its own step after the target is met.</>
              ) : (
                <>On the bonding curve at {pct.toFixed(1)}% of its {formatNumber(token.targetWeth, 2)} WETH target. Reaching the target is separate from completing pool migration.</>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TokenDetailPage({ params }: { params: Promise<{ chainId: string; token: string }> }) {
  const { chainId, token } = use(params);
  return (
    <Suspense fallback={<div className="container page"><p className="muted">Loading token…</p></div>}>
      <TokenDetailInner chainId={chainId} tokenAddress={token} />
    </Suspense>
  );
}
