"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useScenario } from "@/components/ScenarioContext";
import { APP_MODE, CHAIN_ID, CHAIN_NAME, explorerAddress } from "@/lib/config";
import {
  DEMO_LOCKS,
  DEMO_REVENUE,
  holdersFor,
  phaseLabel,
  tokenByAddress,
} from "@/lib/demo-data";
import { formatNumber, shortAddress } from "@/lib/amounts";
import { EmptyState, Metric, PhaseBadge, PhaseProgress } from "@/components/ui";
import { TokenArt, tokenUrl } from "@/components/tokens";

const TABS = ["overview", "economics", "graduation", "revenue", "releases"] as const;
type Tab = (typeof TABS)[number];

function tabLabel(tab: Tab): string {
  return tab === "overview"
    ? "Overview"
    : tab === "economics"
      ? "Economics"
      : tab === "graduation"
        ? "Graduation"
        : tab === "revenue"
          ? "Revenue"
          : "Releases";
}

function graduationState(token: NonNullable<ReturnType<typeof tokenByAddress>>): {
  label: string;
  badgeClass: string;
} {
  if (token.phase === "graduated") return { label: "Migrated", badgeClass: "badge-green" };
  if (token.phase === "near") return { label: "ReadyToMigrate", badgeClass: "badge-amber" };
  return { label: "Active", badgeClass: "badge-violet" };
}

function LaunchManagerInner() {
  const params = useParams<{ chainId: string; token: string }>();
  const searchParams = useSearchParams();
  const { scenario, address: scenarioAddress } = useScenario();
  const rawTab = searchParams.get("tab") ?? "overview";
  const tab: Tab = (TABS as readonly string[]).includes(rawTab) ? (rawTab as Tab) : "overview";

  const [review, setReview] = useState<
    | { kind: "migrate"; tokenSymbol: string }
    | { kind: "claim"; source: string; launch: string; amount: number; asset: string }
    | null
  >(null);

  const chainIdNum = Number(params.chainId);
  const token = tokenByAddress(chainIdNum, params.token);

  const isCreator =
    token !== undefined &&
    scenarioAddress !== null &&
    token.creator.toLowerCase() === scenarioAddress.toLowerCase();
  const canMutate = scenario === "creator" && isCreator;

  const revenueRows = useMemo(() => {
    if (!token) return [];
    return DEMO_REVENUE.filter(
      (r) => r.launch.toLowerCase().includes(token.name.toLowerCase()) || r.launch.includes(token.symbol),
    );
  }, [token]);
  const locks = useMemo(() => {
    if (!token) return [];
    return DEMO_LOCKS.filter((l) => l.tokenAddress.toLowerCase() === token.address.toLowerCase());
  }, [token]);

  if (!token) {
    return (
      <div className="container page">
        <h1>Launch not found</h1>
        <p className="muted">
          No token at {params.token} on chain {params.chainId} in the DEMO data.
        </p>
        <EmptyState
          title="Unknown launch"
          body="Check the address and chain — this app only knows GIWA Sepolia (chain 91342) DEMO launches."
          actionLabel="Browse launches"
          actionHref="/launches"
        />
      </div>
    );
  }

  const grad = graduationState(token);
  const topHolders = holdersFor(token);
  const creatorShare = topHolders[0]?.sharePct ?? 0;
  const claimableTotal = revenueRows.reduce((s, r) => s + r.claimable, 0);
  const claimedTotal = revenueRows.reduce((s, r) => s + r.claimed, 0);

  return (
    <div className="container page">
      <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
        <TokenArt token={token} size={64} />
        <div>
          <h1 style={{ margin: 0 }}>
            {token.name} ({token.symbol})
          </h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {token.description}
          </p>
        </div>
        <span style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          <PhaseBadge token={token} />
          <span className={`badge ${grad.badgeClass}`}>{grad.label}</span>
        </span>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <dl className="kv">
          <dt>Token address</dt>
          <dd className="mono" style={{ wordBreak: "break-all" }}>
            {token.address}
          </dd>
          <dt>Chain</dt>
          <dd>
            {CHAIN_NAME} · chain {CHAIN_ID}
            {chainIdNum !== CHAIN_ID ? (
              <span className="badge badge-amber" style={{ marginLeft: 8 }}>
                URL chain {chainIdNum} does not match {CHAIN_NAME}
              </span>
            ) : null}
          </dd>
          <dt>Creator</dt>
          <dd>
            {token.creatorName} · <span className="mono small">{shortAddress(token.creator)}</span>{" "}
            <Link href={`/profile/${token.chainId}/${token.creator}`}>View profile</Link>
          </dd>
          <dt>Phase</dt>
          <dd>
            {phaseLabel(token)} · {token.targetLabel}
          </dd>
        </dl>
      </div>

      <div className="notice notice-blue">
        <div className="strong">You are viewing as the creator preview persona</div>
        <p className="small" style={{ margin: "6px 0 0" }}>
          {canMutate
            ? "Preview persona: Creator — Mira Chen (fictional). You may review DEMO actions below; in DEMO no transaction is sent."
            : isCreator
              ? "This launch belongs to the creator persona, but the current preview persona is not the creator — mutations are disabled."
              : "This launch was created by a different account. Mutations are disabled for this preview persona."}
        </p>
        {!canMutate ? (
          <p className="small" style={{ margin: "6px 0 0" }}>
            Reason: only the launch creator (preview persona “Creator — Mira Chen”) may migrate
            or claim revenue for this launch. Switch the scenario to Creator to preview those
            actions.
          </p>
        ) : null}
      </div>

      <div className="tabs" role="tablist" aria-label="Launch manager sections">
        {TABS.map((t) => (
          <Link
            key={t}
            href={`/creator/${token.chainId}/${token.address}?tab=${t}`}
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? "active" : ""}
          >
            {tabLabel(t)}
          </Link>
        ))}
      </div>

      {tab === "overview" ? (
        <div>
          <div className="grid grid-4">
            <div className="card">
              <Metric label="Price" value={`$${token.priceUsd.toFixed(4)}`} sub="DEMO sample price" />
            </div>
            <div className="card">
              <Metric label="Market cap" value={`$${formatNumber(token.marketCapUsd, 0)}`} sub="DEMO sample" />
            </div>
            <div className="card">
              <Metric label="Holders" value={token.holders.toLocaleString()} sub="DEMO sample" />
            </div>
            <div className="card">
              <Metric
                label="24h volume"
                value={`$${formatNumber(token.volume24hUsd, 0)}`}
                sub={`${token.change24hPct >= 0 ? "+" : ""}${token.change24hPct.toFixed(1)}% in 24h`}
              />
            </div>
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <PhaseProgress token={token} />
          </div>
          <h2>Links</h2>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link className="btn" href={tokenUrl(token)}>
              Open launch page
            </Link>
            {token.website ? (
              <a className="btn" href={token.website} target="_blank" rel="noreferrer">
                Website
              </a>
            ) : null}
            {token.x ? (
              <a className="btn" href={token.x} target="_blank" rel="noreferrer">
                X
              </a>
            ) : null}
            {token.telegram ? (
              <a className="btn" href={token.telegram} target="_blank" rel="noreferrer">
                Telegram
              </a>
            ) : null}
            {!token.website && !token.x && !token.telegram ? (
              <span className="muted small">No public links published for this launch.</span>
            ) : null}
          </div>
          <p className="small muted" style={{ marginTop: 12 }}>
            {APP_MODE === "demo" ? "All figures on this page are DEMO sample data, not live chain data." : ""}
          </p>
        </div>
      ) : null}

      {tab === "economics" ? (
        <div>
          <div className="grid grid-3">
            <div className="card">
              <Metric label="Total supply" value={formatNumber(token.supply, 0)} sub={`${token.decimals} decimals`} />
            </div>
            <div className="card">
              <Metric label="Quote reserve" value={`${formatNumber(token.quoteReserveWeth, 2)} WETH`} sub="On the curve" />
            </div>
            <div className="card">
              <Metric label="Graduation target" value={`${formatNumber(token.targetWeth, 2)} WETH`} sub={token.targetLabel} />
            </div>
          </div>
          <h2>Allocations (DEMO top-holder snapshot)</h2>
          <p className="small muted">
            The full allocation schedule is not published for this DEMO launch. The table below is
            a deterministic top-holder snapshot from the DEMO data — sample figures, not an
            audited allocation.
          </p>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Holder</th>
                  <th className="num">Balance</th>
                  <th className="num">Share</th>
                </tr>
              </thead>
              <tbody>
                {topHolders.map((h, i) => (
                  <tr key={h.address}>
                    <td>
                      <span className="mono small">{shortAddress(h.address)}</span>
                      {i === 0 ? <span className="badge" style={{ marginLeft: 8 }}>Creator</span> : null}
                    </td>
                    <td className="num">{formatNumber(h.balance, 0)}</td>
                    <td className="num">{h.sharePct.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h2>Recipients</h2>
          <p className="small">
            Creator: {token.creatorName} (<span className="mono">{shortAddress(token.creator)}</span>) —{" "}
            {creatorShare.toFixed(1)}% in this DEMO snapshot. Remaining supply is distributed
            across public curve holders; no other named recipients are recorded for this launch.
          </p>
          <div className="notice">
            <div className="strong">Fee split note</div>
            <p className="small" style={{ margin: "6px 0 0" }}>
              The creator share is a share of non-protocol fees collected by the launch — it is
              not a share of trading volume, and it is not a share of the token supply. Fee
              amounts appear under the Revenue tab; they are never added to market value.
            </p>
          </div>
        </div>
      ) : null}

      {tab === "graduation" ? (
        <div>
          <div className="card">
            <PhaseProgress token={token} />
            <p style={{ marginTop: 12 }}>
              <span className={`badge ${grad.badgeClass}`}>{grad.label}</span>{" "}
              <span className="small muted">
                {token.phase === "graduated"
                  ? "This launch has graduated and migrated to its AMM pool."
                  : token.phase === "near"
                    ? "This launch is close to its graduation target. Migration is a separate step."
                    : "This launch is still on its bonding curve."}
              </span>
            </p>
            <dl className="kv" style={{ marginTop: 12 }}>
              <dt>Current reserve</dt>
              <dd>{formatNumber(token.quoteReserveWeth, 2)} WETH</dd>
              <dt>Target</dt>
              <dd>
                {formatNumber(token.targetWeth, 2)} WETH · {token.targetLabel}
              </dd>
              <dt>Remaining</dt>
              <dd>{formatNumber(Math.max(0, token.targetWeth - token.quoteReserveWeth), 2)} WETH</dd>
            </dl>
          </div>

          {token.phase === "near" ? (
            <div style={{ marginTop: 16 }}>
              <button
                className="btn btn-primary"
                disabled={!canMutate}
                title={
                  canMutate
                    ? "Review the migration (DEMO — nothing is sent)"
                    : "Only the launch creator may migrate this launch"
                }
                onClick={() => setReview({ kind: "migrate", tokenSymbol: token.symbol })}
              >
                Migrate
              </button>
              {!canMutate ? (
                <p className="small muted" style={{ marginTop: 8 }}>
                  Disabled: only the launch creator (preview persona “Creator — Mira Chen”) may
                  migrate this launch.
                </p>
              ) : null}
            </div>
          ) : null}

          {token.phase === "graduated" && token.graduatedPool ? (
            <div className="notice notice-green" style={{ marginTop: 16 }}>
              <div className="strong">Graduated — canonical pool</div>
              <p className="small" style={{ margin: "6px 0 0" }}>
                Pool address (DEMO):{" "}
                <a href={explorerAddress(token.graduatedPool)} target="_blank" rel="noreferrer">
                  <span className="mono">{token.graduatedPool}</span>
                </a>
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "revenue" ? (
        <div>
          <div className="grid grid-2">
            <div className="card">
              <Metric label="Claimable (this launch)" value={`${formatNumber(claimableTotal, 2)} WETH`} sub="DEMO sample" />
            </div>
            <div className="card">
              <Metric label="Claimed (this launch)" value={`${formatNumber(claimedTotal, 2)} WETH`} sub="DEMO sample" />
            </div>
          </div>
          {revenueRows.length === 0 ? (
            <div style={{ marginTop: 16 }}>
              <EmptyState
                title="No revenue rows"
                body="No creator revenue rows are recorded for this launch in the DEMO sample data."
              />
            </div>
          ) : (
            <div className="table-wrap" style={{ marginTop: 16 }}>
              <table className="data">
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Role</th>
                    <th className="num">Claimable</th>
                    <th className="num">Claimed</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {revenueRows.map((r) => (
                    <tr key={`${r.source}-${r.launch}`}>
                      <td>
                        <div className="strong">{r.source}</div>
                        <div className="small muted">{r.launch}</div>
                      </td>
                      <td>{r.role}</td>
                      <td className="num">
                        {formatNumber(r.claimable, 2)} {r.asset}
                      </td>
                      <td className="num">
                        {formatNumber(r.claimed, 2)} {r.asset}
                      </td>
                      <td>
                        <button
                          className="btn btn-sm"
                          disabled={!canMutate || r.claimable <= 0}
                          title={
                            !canMutate
                              ? "Only the launch creator may claim revenue"
                              : r.claimable <= 0
                                ? "Nothing claimable for this row"
                                : "Review the claim (DEMO — nothing is sent)"
                          }
                          onClick={() =>
                            setReview({
                              kind: "claim",
                              source: r.source,
                              launch: r.launch,
                              amount: r.claimable,
                              asset: r.asset,
                            })
                          }
                        >
                          Claim
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="small muted" style={{ marginTop: 10 }}>
            Revenue is fee income for the creator role. It is kept separate from the token&apos;s
            market value and from holdings.
          </p>
        </div>
      ) : null}

      {tab === "releases" ? (
        <div>
          {locks.length === 0 ? (
            <EmptyState
              title="No releases for this launch"
              body="No vesting locks are recorded for this token in the DEMO sample data."
            />
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Lock</th>
                    <th>Recipient</th>
                    <th className="num">Total</th>
                    <th className="num">Claimable</th>
                    <th>Next release</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {locks.map((l) => (
                    <tr key={l.id}>
                      <td className="mono small">{shortAddress(l.id)}</td>
                      <td className="mono small">{shortAddress(l.recipient)}</td>
                      <td className="num">{formatNumber(l.total, 0)}</td>
                      <td className="num">{formatNumber(l.claimable, 0)}</td>
                      <td>{l.nextRelease}</td>
                      <td>
                        <span className="badge">{l.status}</span>
                      </td>
                      <td>
                        <Link className="btn btn-sm" href={`/vesting/${CHAIN_ID}/${l.id}`}>
                          Open lock
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {review !== null ? (
        <div
          role="dialog"
          aria-label="DEMO review"
          style={{
            position: "fixed",
            top: 0,
            right: 0,
            bottom: 0,
            width: "min(420px, 92vw)",
            background: "#fff",
            borderLeft: "1px solid var(--border)",
            boxShadow: "-8px 0 24px rgba(0,0,0,0.12)",
            padding: 20,
            overflowY: "auto",
            zIndex: 100,
          }}
        >
          <h2 style={{ marginTop: 0 }}>DEMO review — no transaction sent</h2>
          {review.kind === "migrate" ? (
            <div>
              <p>
                Migrate <strong>{review.tokenSymbol}</strong> to its AMM pool.
              </p>
              <p className="small muted">
                Migration is a separate transaction from trading on the curve: it moves the
                curve&apos;s reserves into the canonical pool and is confirmed on chain. In DEMO
                this review sends nothing — no transaction was created, signed, or broadcast.
              </p>
              <dl className="kv">
                <dt>Current reserve</dt>
                <dd>{formatNumber(token.quoteReserveWeth, 2)} WETH</dd>
                <dt>Target</dt>
                <dd>
                  {formatNumber(token.targetWeth, 2)} WETH · {token.targetLabel}
                </dd>
              </dl>
            </div>
          ) : (
            <div>
              <p>
                Claim <strong>{formatNumber(review.amount, 2)} {review.asset}</strong> from{" "}
                {review.source} ({review.launch}).
              </p>
              <p className="small muted">
                In DEMO this review sends nothing — no transaction was created, signed, or
                broadcast, and no funds moved.
              </p>
            </div>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            <button className="btn btn-primary" disabled title="Disabled in DEMO — nothing is sent">
              Confirm (DEMO)
            </button>
            <button className="btn" onClick={() => setReview(null)}>
              Close
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function LaunchManagerPage() {
  return (
    <Suspense fallback={<div className="container page"><p className="muted">Loading launch…</p></div>}>
      <LaunchManagerInner />
    </Suspense>
  );
}
