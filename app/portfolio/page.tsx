"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useScenario } from "@/components/ScenarioContext";
import { useWallet } from "@/lib/wallet";
import { APP_MODE, CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import {
  DEMO_ACTIVITY,
  DEMO_LOCKS,
  DEMO_POSITIONS,
  DEMO_TOKENS,
  HOLDER_HOLDINGS,
  phaseLabel,
} from "@/lib/demo-data";
import { formatNumber, shortAddress } from "@/lib/amounts";
import { EmptyState, Metric, PhaseBadge } from "@/components/ui";
import { TokenArt, tokenUrl } from "@/components/tokens";

const TABS = ["holdings", "positions", "releases", "created", "activity"] as const;
type Tab = (typeof TABS)[number];

function tabLabel(tab: Tab): string {
  return tab === "holdings"
    ? "Holdings"
    : tab === "positions"
      ? "Positions"
      : tab === "releases"
        ? "Releases"
        : tab === "created"
          ? "Created"
          : "Activity";
}

function statusBadge(status: string): string {
  if (status === "verified") return "badge badge-green";
  if (status === "pending") return "badge badge-amber";
  return "badge";
}

function PortfolioInner() {
  const { scenario, address: scenarioAddress } = useScenario();
  const { state: walletState, connect } = useWallet();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab") ?? "holdings";
  const tab: Tab = (TABS as readonly string[]).includes(rawTab) ? (rawTab as Tab) : "holdings";

  const walletAddress = walletState.status === "connected" ? walletState.address : null;
  const displayAddress = walletAddress ?? scenarioAddress;
  const isVisitor = scenario === "visitor" && !walletAddress;

  const holdings = HOLDER_HOLDINGS.map((h) => ({
    ...h,
    token: DEMO_TOKENS.find((t) => t.symbol === h.symbol),
  })).filter((h): h is typeof h & { token: NonNullable<typeof h.token> } => Boolean(h.token));

  const valuedHoldings = holdings.filter((h) => h.valueUsd !== null);
  const unvaluedCount = holdings.length - valuedHoldings.length;
  const totalValueUsd = valuedHoldings.reduce((s, h) => s + (h.valueUsd ?? 0), 0);

  const positions = DEMO_POSITIONS.filter((p) => !displayAddress || p.owner === displayAddress || scenario === "holder");
  const myLocks =
    displayAddress != null
      ? DEMO_LOCKS.filter((l) => l.recipient.toLowerCase() === displayAddress.toLowerCase())
      : [];
  const locksToShow = myLocks.length > 0 ? myLocks : DEMO_LOCKS;
  const createdTokens =
    displayAddress != null
      ? DEMO_TOKENS.filter((t) => t.creator.toLowerCase() === displayAddress.toLowerCase())
      : [];
  const pendingOps = DEMO_ACTIVITY.filter((a) => a.status === "pending");

  return (
    <div className="container page">
      <h1>Portfolio</h1>
      <p className="muted">
        Your account on {CHAIN_NAME} (chain {CHAIN_ID}) · {APP_MODE === "demo" ? "DEMO — sample data, not live chain data" : ""}
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <dl className="kv">
          <dt>Account</dt>
          <dd className="mono">{displayAddress ?? "Not connected"}</dd>
          <dt>Network</dt>
          <dd>
            {CHAIN_NAME} · chain {CHAIN_ID}
            {walletState.status === "connected" && walletState.chainId !== CHAIN_ID ? (
              <span className="badge badge-amber" style={{ marginLeft: 8 }}>
                Wallet is on chain {walletState.chainId}, not {CHAIN_NAME}
              </span>
            ) : null}
          </dd>
          <dt>Preview persona</dt>
          <dd>
            {scenario === "visitor"
              ? "Visitor (disconnected)"
              : scenario === "holder"
                ? "Holder — Dana (fictional)"
                : scenario === "creator"
                  ? "Creator — Mira Chen (fictional)"
                  : scenario === "recipient"
                    ? "Release recipient — Aya (fictional)"
                    : "Operator (fictional preview)"}
            {walletAddress ? " · connected wallet shown instead of the persona address" : ""}
          </dd>
        </dl>
      </div>

      {isVisitor ? (
        <>
          <div className="notice notice-blue">
            <div className="strong">Connect your wallet to see your portfolio</div>
            <p className="small" style={{ margin: "6px 0 10px" }}>
              Nothing is shown until you connect — this page does not invent holdings for a
              disconnected visitor.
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
            body="This is your first visit. Connect a wallet (or pick a preview persona from the scenario bar) and your holdings, positions, releases and activity will appear here."
            actionLabel="Browse launches"
            actionHref="/launches"
          />
        </>
      ) : (
        <>
          <div className="card" style={{ marginBottom: 8 }}>
            <div className="grid grid-3">
              <Metric
                label="Portfolio value (valued holdings only)"
                value={totalValueUsd > 0 ? `$${formatNumber(totalValueUsd)}` : "Valuation unavailable"}
                sub={
                  unvaluedCount > 0
                    ? `${valuedHoldings.length} of ${holdings.length} holdings have a sourced price · ${unvaluedCount} holding without a price is excluded, not counted as $0`
                    : `${holdings.length} holdings with sourced prices`
                }
              />
              <Metric label="Holdings" value={String(holdings.length)} sub="DEMO sample holdings" />
              <Metric
                label="Liquidity positions"
                value={String(positions.length)}
                sub={`Claimable fees kept separate from principal — see Positions`}
              />
            </div>
            <p className="small muted" style={{ margin: "12px 0 0" }}>
              Denomination: USD. Coverage: valued holdings only (see note above). As of: DEMO
              sample data dated 29 Nov 2026 — not live chain data, and not a live price feed.
            </p>
          </div>

          {pendingOps.length > 0 ? (
            <div className="notice notice-amber">
              <div className="strong">Pending operations stay visible</div>
              <p className="small" style={{ margin: "6px 0 0" }}>
                {pendingOps.map((op) => `${op.detail} (${op.time})`).join(" · ")} — still pending,
                not confirmed. See the Activity tab for the full list.
              </p>
            </div>
          ) : null}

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
            holdings.length === 0 ? (
              <EmptyState
                title="No holdings"
                body="This account holds no tokens in the DEMO sample data."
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
                      <th className="num">Price</th>
                      <th className="num">Value</th>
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
                        <td className="num">{formatNumber(h.balance, 0)}</td>
                        <td className="num">
                          {h.valueUsd !== null ? `$${h.token.priceUsd.toFixed(4)}` : "—"}
                        </td>
                        <td className="num">
                          {h.valueUsd !== null ? (
                            `$${formatNumber(h.valueUsd)}`
                          ) : (
                            <span className="muted">Valuation unavailable</span>
                          )}
                        </td>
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

          {tab === "positions" ? (
            positions.length === 0 ? (
              <EmptyState
                title="No liquidity positions"
                body="This account has no liquidity positions in the DEMO sample data."
                actionLabel="Browse launches"
                actionHref="/launches"
              />
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Model / pool</th>
                      <th>Key</th>
                      <th className="num">Principal</th>
                      <th className="num">Claimable fees</th>
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map((p) => (
                      <tr key={p.key}>
                        <td>
                          <div className="strong">{p.model}</div>
                          <div className="small muted">{p.pool}</div>
                        </td>
                        <td className="mono small">{p.key}</td>
                        <td className="num">${formatNumber(p.principalUsd)}</td>
                        <td className="num">${formatNumber(p.feesUsd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : null}

          {tab === "releases" ? (
            <div>
              <p className="small muted">
                {myLocks.length > 0
                  ? "Vesting releases for this account (release-recipient preview)."
                  : "No releases belong to this account in the DEMO data — showing the releases for the release-recipient preview persona (Aya) instead."}
              </p>
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Lock</th>
                      <th className="num">Total</th>
                      <th className="num">Vested</th>
                      <th className="num">Claimed</th>
                      <th className="num">Claimable</th>
                      <th>Next release</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {locksToShow.map((l) => (
                      <tr key={l.id}>
                        <td>
                          <Link href={`/vesting/${CHAIN_ID}/${l.id}`}>{l.token}</Link>
                          <div className="small muted mono">{shortAddress(l.id)}</div>
                        </td>
                        <td className="num">{formatNumber(l.total, 0)}</td>
                        <td className="num">{formatNumber(l.vested, 0)}</td>
                        <td className="num">{formatNumber(l.claimed, 0)}</td>
                        <td className="num">{formatNumber(l.claimable, 0)}</td>
                        <td>{l.nextRelease}</td>
                        <td>
                          <span className="badge">{l.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {tab === "created" ? (
            createdTokens.length === 0 ? (
              <EmptyState
                title="No launches created"
                body="This account has not created any launches in the DEMO sample data."
                actionLabel="Create a launch"
                actionHref="/create"
              />
            ) : (
              <div className="grid grid-3">
                {createdTokens.map((t) => (
                  <div className="card" key={t.address}>
                    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      <TokenArt token={t} size={48} />
                      <div>
                        <div className="strong">{t.name}</div>
                        <div className="small muted">{t.symbol}</div>
                      </div>
                    </div>
                    <p className="small muted">{t.description}</p>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <PhaseBadge token={t} />
                      <span className="small muted">{phaseLabel(t)}</span>
                    </div>
                    <div style={{ marginTop: 10 }}>
                      <Link className="btn btn-sm" href={tokenUrl(t)}>
                        Open
                      </Link>{" "}
                      <Link
                        className="btn btn-sm"
                        href={`/creator/${t.chainId}/${t.address}`}
                      >
                        Manage
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : null}

          {tab === "activity" ? (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Type</th>
                    <th>Detail</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {DEMO_ACTIVITY.map((a) => (
                    <tr key={a.id}>
                      <td className="small">{a.time}</td>
                      <td>{a.type}</td>
                      <td>{a.detail}</td>
                      <td>
                        <span className={statusBadge(a.status)}>{a.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="small muted" style={{ marginTop: 10 }}>
                Full timeline with receipts, filters and export lives on the{" "}
                <Link href="/activity">Activity page</Link>.
              </p>
            </div>
          ) : null}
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
