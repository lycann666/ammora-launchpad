"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useScenario } from "@/components/ScenarioContext";
import { APP_MODE, CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { DEMO_REVENUE, DEMO_TOKENS, phaseLabel } from "@/lib/demo-data";
import { formatNumber } from "@/lib/amounts";
import { lsGet, LS_KEYS } from "@/lib/store";
import { EmptyState, Metric, PhaseBadge } from "@/components/ui";
import { TokenArt, tokenUrl } from "@/components/tokens";

interface CreateDraft {
  name?: string;
  tokenName?: string;
  symbol?: string;
  [key: string]: unknown;
}

const SETUP_ISSUES = [
  {
    title: "No storage provider connected — local preview only",
    detail:
      "Token artwork and metadata are stored locally in this DEMO preview. Connect a storage provider before publishing real metadata.",
  },
  {
    title: "Standard policy is a proposal, not registered",
    detail:
      "The standard graduation policy (6.5 WETH target) is shown as a proposal in DEMO. It is not a registered on-chain policy — do not treat it as an enforceable rule.",
  },
];

export default function CreatorPage() {
  const { scenario, address: scenarioAddress } = useScenario();
  const [draft, setDraft] = useState<CreateDraft | null>(null);
  const [query, setQuery] = useState("");
  const [phaseFilter, setPhaseFilter] = useState<"all" | "curve" | "near" | "graduated">("all");

  useEffect(() => {
    setDraft(lsGet<CreateDraft | null>(LS_KEYS.draft, null));
  }, []);

  const isCreatorPersona = scenario === "creator" && scenarioAddress !== null;
  const launches = useMemo(() => {
    const base = isCreatorPersona
      ? DEMO_TOKENS.filter(
          (t) => scenarioAddress !== null && t.creator.toLowerCase() === scenarioAddress.toLowerCase(),
        )
      : DEMO_TOKENS.slice();
    const q = query.trim().toLowerCase();
    return base.filter(
      (t) =>
        (phaseFilter === "all" || t.phase === phaseFilter) &&
        (!q ||
          t.name.toLowerCase().includes(q) ||
          t.symbol.toLowerCase().includes(q) ||
          t.address.toLowerCase().includes(q)),
    );
  }, [isCreatorPersona, scenarioAddress, query, phaseFilter]);

  const claimable = DEMO_REVENUE.reduce((s, r) => s + r.claimable, 0);
  const claimed = DEMO_REVENUE.reduce((s, r) => s + r.claimed, 0);
  const draftName =
    draft !== null
      ? (draft.name ?? draft.tokenName ?? (typeof draft.symbol === "string" ? draft.symbol : null) ?? "Untitled draft")
      : null;

  return (
    <div className="container page">
      <h1>Creator workspace</h1>
      <p className="muted">
        {CHAIN_NAME} (chain {CHAIN_ID}) · {APP_MODE === "demo" ? "DEMO — sample data, not live chain data" : ""}
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <dl className="kv">
          <dt>Account</dt>
          <dd className="mono">{scenarioAddress ?? "Not connected"}</dd>
          <dt>Preview persona</dt>
          <dd>
            {scenario === "creator"
              ? "Creator — Mira Chen (fictional)"
              : scenario === "visitor"
                ? "Visitor (disconnected)"
                : scenario === "holder"
                  ? "Holder — Dana (fictional)"
                  : scenario === "recipient"
                    ? "Release recipient — Aya (fictional)"
                    : "Operator (fictional preview)"}
          </dd>
        </dl>
        <div style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link className="btn btn-primary" href="/create">
            Create a launch
          </Link>
          {draftName ? (
            <Link className="btn" href="/create">
              Resume draft: {draftName}
            </Link>
          ) : null}
        </div>
        {draftName ? (
          <p className="small muted" style={{ margin: "8px 0 0" }}>
            A saved create draft was found in this browser. Resuming opens the create flow with
            that draft.
          </p>
        ) : null}
      </div>

      {scenario === "visitor" ? (
        <EmptyState
          title="No launches yet"
          body="You are viewing as a visitor. Pick the Creator preview persona from the scenario bar — or connect a wallet and create your first launch — to see launches here."
          actionLabel="Create your first launch"
          actionHref="/create"
        />
      ) : (
        <>
          {!isCreatorPersona ? (
            <div className="notice notice-blue">
              <div className="strong">Showing all launches</div>
              <p className="small" style={{ margin: "6px 0 0" }}>
                The current preview persona is not the creator persona (Mira Chen), so this table
                shows every launch in the DEMO data instead of only your own.
              </p>
            </div>
          ) : null}

          <div className="card" style={{ marginBottom: 16 }}>
            <h2 style={{ marginTop: 0 }}>Earnings summary</h2>
            <div className="grid grid-3">
              <Metric label="Claimable revenue" value={`${formatNumber(claimable, 2)} WETH`} sub="Not yet claimed" />
              <Metric label="Claimed revenue" value={`${formatNumber(claimed, 2)} WETH`} sub="Already claimed" />
              <Metric
                label="Revenue vs market value"
                value="Kept separate"
                sub="Creator revenue is fee income — it is not part of a token's market value and is never added to it."
              />
            </div>
            <p className="small muted" style={{ margin: "12px 0 0" }}>
              DEMO sample figures from the creator FeeVault and partner/LP fee rows. Claimable and
              claimed are tracked separately.
            </p>
          </div>

          <h2>Setup issues</h2>
          {SETUP_ISSUES.map((issue) => (
            <div className="notice notice-amber" key={issue.title}>
              <div className="strong">{issue.title}</div>
              <p className="small" style={{ margin: "6px 0 0" }}>
                {issue.detail}
              </p>
            </div>
          ))}

          <h2>Your launches ({launches.length})</h2>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "10px 0" }}>
            <input
              className="input"
              style={{ maxWidth: 280 }}
              type="search"
              placeholder="Search name, symbol or address…"
              aria-label="Search your launches"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              className="select"
              style={{ width: "auto" }}
              aria-label="Filter by lifecycle phase"
              value={phaseFilter}
              onChange={(e) =>
                setPhaseFilter(e.target.value as "all" | "curve" | "near" | "graduated")
              }
            >
              <option value="all">All phases</option>
              <option value="curve">On curve</option>
              <option value="near">Near graduation</option>
              <option value="graduated">Graduated</option>
            </select>
          </div>

          {launches.length === 0 ? (
            <EmptyState
              title="No launches match"
              body="No launches match this search or filter. Clear the search to see all of your launches, or create your first one."
              actionLabel="Create a launch"
              actionHref="/create"
            />
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Phase</th>
                    <th className="num">Market cap</th>
                    <th className="num">Holders</th>
                    <th className="num">Progress</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {launches.map((t) => (
                    <tr key={t.address}>
                      <td>
                        <Link href={tokenUrl(t)} className="token-row-link">
                          <TokenArt token={t} size={32} />
                          <span>
                            {t.name} <span className="sym">{t.symbol}</span>
                          </span>
                        </Link>
                      </td>
                      <td>
                        <PhaseBadge token={t} />{" "}
                        <span className="small muted">{phaseLabel(t)}</span>
                      </td>
                      <td className="num">${formatNumber(t.marketCapUsd, 0)}</td>
                      <td className="num">{t.holders.toLocaleString()}</td>
                      <td className="num">
                        {formatNumber(t.quoteReserveWeth, 2)} / {formatNumber(t.targetWeth, 2)} WETH
                      </td>
                      <td>
                        <Link className="btn btn-sm" href={`/creator/${t.chainId}/${t.address}`}>
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
