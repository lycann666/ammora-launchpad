"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { tokenByAddress, tokenArtwork, tradesFor, holdersFor, DEMO_LOCKS, phaseLabel, progressPct } from "@/lib/demo-data";
import { formatCompact, formatNumber, shortAddress } from "@/lib/amounts";
import { CHAIN_NAME, explorerAddress, explorerTx } from "@/lib/config";
import { Metric, PhaseBadge, PhaseProgress, EmptyState } from "@/components/ui";
import { TokenArt, WatchButton, tokenUrl } from "@/components/tokens";
import { ChartPanel } from "@/components/ChartPanel";
import { TradePanel } from "@/components/TradePanel";

type TabId = "trades" | "holders" | "about" | "releases";
const TABS: { id: TabId; label: string }[] = [
  { id: "trades", label: "Trades" },
  { id: "holders", label: "Holders" },
  { id: "about", label: "About" },
  { id: "releases", label: "Releases" },
];

function tabFromParam(value: string | null): TabId {
  return TABS.some((t) => t.id === value) ? (value as TabId) : "trades";
}

function TokenDetailInner({ chainId, tokenAddress }: { chainId: string; tokenAddress: string }) {
  const searchParams = useSearchParams();
  const tab = tabFromParam(searchParams?.get("tab"));
  const [copied, setCopied] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Suspicious or misleading information");
  const [reportDetail, setReportDetail] = useState("");
  const [reportSent, setReportSent] = useState(false);

  const token = tokenByAddress(Number(chainId), tokenAddress);

  if (!token) {
    return (
      <div className="container page">
        <h1>Token not found</h1>
        <p className="muted">
          No token with address <span className="mono">{tokenAddress}</span> was found on chain {chainId} ({CHAIN_NAME}).
        </p>
        <div className="card">
          <p className="small">
            Direct-address lookup in GIWA mode is available once the indexer is configured. Until then, only
            tokens in the DEMO index can be opened by address.
          </p>
          <p className="small">Check the address for typos, or browse the tokens that are currently indexed.</p>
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

  const trades = tradesFor(token);
  const holders = holdersFor(token);
  const locks = DEMO_LOCKS.filter((l) => l.tokenAddress.toLowerCase() === token.address.toLowerCase());
  const pct = progressPct(token);
  const socials = [
    token.website ? { label: "Website", href: token.website } : null,
    token.x ? { label: "X", href: token.x } : null,
    token.telegram ? { label: "Telegram", href: token.telegram } : null,
  ].filter((s): s is { label: string; href: string } => s !== null);

  const tabHref = (id: TabId) => `${tokenUrl(token)}?tab=${id}`;

  return (
    <div className="container page">
      {/* Identity strip */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
          <TokenArt token={token} size={64} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <h1 style={{ margin: 0 }}>{token.name}</h1>
              <span className="strong muted">{token.symbol}</span>
              <PhaseBadge token={token} />
              <span className="badge">DEMO</span>
            </div>
            <p className="muted" style={{ margin: "6px 0" }}>{token.description}</p>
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
                <Link href={`/profile/${token.chainId}/${token.creator}`}>
                  {token.creatorName} ({shortAddress(token.creator)})
                </Link>
              </span>
              {socials.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noreferrer">{s.label}</a>
              ))}
              <button className="btn btn-sm" onClick={() => { setReportOpen((v) => !v); setReportSent(false); }}>
                Report
              </button>
            </div>
          </div>
        </div>

        {reportOpen ? (
          <div style={{ marginTop: 16, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
            {reportSent ? (
              <div className="notice notice-amber" style={{ marginBottom: 0 }}>
                Report delivery is not configured yet — nothing was sent. Your report was not submitted anywhere.
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setReportSent(true);
                }}
              >
                <h3 style={{ marginTop: 0 }}>Report this token</h3>
                <label className="field" htmlFor="report-reason">Reason</label>
                <select id="report-reason" className="select" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                  <option>Suspicious or misleading information</option>
                  <option>Impersonation</option>
                  <option>Spam</option>
                  <option>Other</option>
                </select>
                <label className="field" htmlFor="report-detail">Details (optional)</label>
                <textarea
                  id="report-detail"
                  className="textarea"
                  rows={3}
                  value={reportDetail}
                  onChange={(e) => setReportDetail(e.target.value)}
                  placeholder="What looks wrong about this token?"
                />
                <div style={{ marginTop: 10 }}>
                  <button className="btn btn-primary" type="submit">Submit report</button>
                </div>
                <p className="small muted">Reports are reviewed by the operator once delivery is configured.</p>
              </form>
            )}
          </div>
        ) : null}
      </div>

      {/* Stats row */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="grid grid-4">
          <Metric label="Price" value={`$${token.priceUsd.toFixed(4)}`} sub="DEMO sample price" />
          <Metric
            label="Market cap"
            value={formatCompact(token.marketCapUsd)}
            sub={`Price × total supply (${formatNumber(token.supply, 0)} ${token.symbol})`}
          />
          <Metric
            label="24h change"
            value={`${token.change24hPct >= 0 ? "+" : ""}${token.change24hPct.toFixed(1)}%`}
            sub={`Volume 24h ${formatCompact(token.volume24hUsd)}`}
          />
          <Metric label="Holders" value={token.holders.toLocaleString()} sub={`${token.buyers24h} buyers in the last 24h (DEMO)`} />
        </div>
        <div style={{ marginTop: 14 }}>
          <PhaseProgress token={token} />
        </div>
        <p className="small muted" style={{ marginBottom: 0 }}>
          All figures on this page are DEMO sample data, not live chain data.
        </p>
      </div>

      {/* Main + sidebar */}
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

          {tab === "trades" ? (
            <div>
              <h2 style={{ marginTop: 0 }}>Recent trades <span className="badge">DEMO</span></h2>
              {trades.length === 0 ? (
                <EmptyState title="No trades yet" body="No trades have been recorded for this token." />
              ) : (
                <div className="table-wrap">
                  <table className="data">
                    <thead>
                      <tr>
                        <th>Time (UTC)</th><th>Side</th><th className="num">Amount</th>
                        <th className="num">Quote (WETH)</th><th className="num">Price</th><th>Account</th><th>Transaction</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trades.map((tr) => (
                        <tr key={tr.hash}>
                          <td>{tr.time}</td>
                          <td>
                            <span className={`badge ${tr.side === "buy" ? "badge-green" : "badge-red"}`}>{tr.side}</span>
                          </td>
                          <td className="num">{formatNumber(tr.amountToken, 0)} {token.symbol}</td>
                          <td className="num">{formatNumber(tr.amountQuote, 4)}</td>
                          <td className="num">${tr.priceUsd.toFixed(4)}</td>
                          <td className="mono small">{tr.account}</td>
                          <td>
                            <Link href={`/transactions/${token.chainId}/${tr.hash}`} className="mono small">
                              {shortAddress(tr.hash)}
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="small muted">Trade times and amounts are deterministic DEMO samples.</p>
            </div>
          ) : null}

          {tab === "holders" ? (
            <div>
              <h2 style={{ marginTop: 0 }}>Holders <span className="badge">DEMO</span></h2>
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr><th>#</th><th>Address</th><th className="num">Balance</th><th className="num">Share</th></tr>
                  </thead>
                  <tbody>
                    {holders.map((h, i) => (
                      <tr key={h.address}>
                        <td>{i + 1}</td>
                        <td className="mono small">
                          {h.address === token.creator ? (
                            <Link href={`/profile/${token.chainId}/${token.creator}`}>{h.address} (creator)</Link>
                          ) : (
                            h.address
                          )}
                        </td>
                        <td className="num">{formatNumber(h.balance, 0)} {token.symbol}</td>
                        <td className="num">{h.sharePct.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="small muted">
                Holder snapshot is a DEMO sample. Snapshot block: not published for DEMO data — a live snapshot
                would state the exact block it was taken at.
              </p>
            </div>
          ) : null}

          {tab === "about" ? (
            <div>
              <h2 style={{ marginTop: 0 }}>About {token.name}</h2>
              <p>{token.description}</p>
              <dl className="kv">
                <dt>Creator</dt>
                <dd>
                  <Link href={`/profile/${token.chainId}/${token.creator}`}>
                    {token.creatorName} ({shortAddress(token.creator)})
                  </Link>
                </dd>
                <dt>Token address</dt>
                <dd className="mono small">{token.address}</dd>
                <dt>Chain</dt>
                <dd>{CHAIN_NAME} ({token.chainId})</dd>
                <dt>Supply</dt>
                <dd>{formatNumber(token.supply, 0)} {token.symbol} · {token.decimals} decimals</dd>
                <dt>Graduation target</dt>
                <dd>{token.targetLabel} · {formatNumber(token.quoteReserveWeth, 2)} / {formatNumber(token.targetWeth, 2)} WETH collected</dd>
                <dt>Phase</dt>
                <dd>{phaseLabel(token)}</dd>
                <dt>Config identity</dt>
                <dd>Standard profile proposal (DEMO). No registered Config is attached to this sample token.</dd>
                <dt>Fees</dt>
                <dd>Trading fee shown in the trade panel is a 0.3% DEMO estimate, not a live quote. No live fee schedule is published for this sample token.</dd>
                <dt>Allocations</dt>
                <dd>Sample allocation: sale 800,000,000 · migration reserve 150,000,000 · locked 50,000,000 (of 1,000,000,000 total). See Releases for the vesting locks.</dd>
                <dt>LP / vesting terms</dt>
                <dd>
                  On graduation the curve migrates into an AMM pool. Locked allocations vest on the schedule shown
                  under Releases. Reaching the WETH target does not by itself complete pool migration — migration is
                  a separate step.
                </dd>
                <dt>Links</dt>
                <dd>
                  {socials.length > 0 ? (
                    socials.map((s, i) => (
                      <span key={s.label}>
                        {i > 0 ? " · " : ""}
                        <a href={s.href} target="_blank" rel="noreferrer">{s.label}</a>
                      </span>
                    ))
                  ) : (
                    "No public links provided."
                  )}
                </dd>
              </dl>
              <div style={{ marginTop: 12 }}>
                <img src={tokenArtwork(token)} alt={`${token.name} artwork`} width={96} height={96} className="token-art" />
                <p className="small muted">Artwork shown is the generated DEMO placeholder for this token.</p>
              </div>
            </div>
          ) : null}

          {tab === "releases" ? (
            <div>
              <h2 style={{ marginTop: 0 }}>Releases (vesting locks)</h2>
              {locks.length === 0 ? (
                <EmptyState
                  title="No releases for this token"
                  body="No vesting locks are recorded for this token in the DEMO data."
                />
              ) : (
                <div className="table-wrap">
                  <table className="data">
                    <thead>
                      <tr><th>Lock</th><th className="num">Total</th><th className="num">Claimable</th><th>Next release</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {locks.map((l) => (
                        <tr key={l.id}>
                          <td>
                            <Link href={`/vesting/${token.chainId}/${l.id}`} className="mono small">{shortAddress(l.id)}</Link>
                          </td>
                          <td className="num">{formatNumber(l.total, 0)} {token.symbol}</td>
                          <td className="num">{formatNumber(l.claimable, 0)} {token.symbol}</td>
                          <td>{l.nextRelease}</td>
                          <td><span className="badge">{l.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}
        </div>

        <div style={{ minWidth: 0 }}>
          <TradePanel token={token} />

          <div className="card" style={{ marginTop: 16 }}>
            <h3 style={{ marginTop: 0 }}>Graduation</h3>
            <PhaseProgress token={token} />
            <p className="small" style={{ marginTop: 10 }}>
              {token.phase === "graduated" ? (
                <>
                  This token has graduated and migrated to its AMM pool.{" "}
                  {token.graduatedPool ? (
                    <a href={explorerAddress(token.graduatedPool)} target="_blank" rel="noreferrer">
                      View pool contract ({shortAddress(token.graduatedPool)})
                    </a>
                  ) : null}{" "}
                  <Link href="/liquidity">View pool positions</Link>.
                </>
              ) : pct >= 80 ? (
                <>Ready to migrate soon — the curve is at {pct.toFixed(1)}% of its {formatNumber(token.targetWeth, 2)} WETH target. Reaching the target is separate from completing pool migration; migration is its own step after the target is met.</>
              ) : (
                <>On the bonding curve at {pct.toFixed(1)}% of its {formatNumber(token.targetWeth, 2)} WETH target ({token.targetLabel}). Reaching the target is separate from completing pool migration.</>
              )}
            </p>
            <p className="small muted" style={{ marginBottom: 0 }}>
              Curve progress: {formatNumber(token.quoteReserveWeth, 2)} / {formatNumber(token.targetWeth, 2)} WETH.
              Status: {token.phase === "graduated" ? "Migrated" : pct >= 80 ? "ReadyToMigrate (near)" : "On curve"}.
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
