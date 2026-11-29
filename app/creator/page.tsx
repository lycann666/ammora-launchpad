"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useWallet } from "@/lib/wallet";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { formatNumber } from "@/lib/amounts";
import { lsGet, LS_KEYS } from "@/lib/store";
import { EmptyState, Metric, PhaseBadge } from "@/components/ui";
import { TokenArt, tokenUrl } from "@/components/tokens";
import { livePhase, type LiveToken } from "@/lib/live";

interface CreateDraft {
  name?: string;
  tokenName?: string;
  symbol?: string;
  [key: string]: unknown;
}

export default function CreatorPage() {
  const { state: walletState, connect } = useWallet();
  const walletAddress = walletState.status === "connected" ? walletState.address : null;
  const [draft, setDraft] = useState<CreateDraft | null>(null);
  const [query, setQuery] = useState("");
  const [phaseFilter, setPhaseFilter] = useState<"all" | "curve" | "near" | "graduated">("all");
  const [tokens, setTokens] = useState<LiveToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [policy, setPolicy] = useState<{ registeredConfigId: number | null } | null>(null);

  useEffect(() => {
    setDraft(lsGet<CreateDraft | null>(LS_KEYS.draft, null));
  }, []);

  useEffect(() => {
    fetch("/api/tokens?window=50000")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok || json.ok === false) throw new Error(json.error || "Discovery scan failed.");
        setTokens(json.tokens as LiveToken[]);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Discovery scan failed."))
      .finally(() => setLoading(false));
    fetch("/api/launch/policy")
      .then((r) => r.json())
      .then((j) => setPolicy({ registeredConfigId: j.defaultProfile?.registeredConfigId ?? null }))
      .catch(() => undefined);
  }, []);

  const myLaunches = useMemo(() => {
    const base = walletAddress
      ? tokens.filter((t) => t.creator.toLowerCase() === walletAddress.toLowerCase())
      : tokens.slice();
    const q = query.trim().toLowerCase();
    return base.filter(
      (t) =>
        (phaseFilter === "all" || livePhase(t) === phaseFilter || (phaseFilter === "near" && livePhase(t) === "target-reached")) &&
        (!q ||
          t.name.toLowerCase().includes(q) ||
          t.symbol.toLowerCase().includes(q) ||
          t.address.toLowerCase().includes(q)),
    );
  }, [tokens, walletAddress, query, phaseFilter]);

  const draftName =
    draft !== null
      ? (draft.name ?? draft.tokenName ?? (typeof draft.symbol === "string" ? draft.symbol : null) ?? "Untitled draft")
      : null;

  return (
    <div className="container page">
      <h1>Creator workspace</h1>
      <p className="muted">
        {CHAIN_NAME} (chain {CHAIN_ID}) · Live chain data. Fee claims are verified on-chain — no claimable amount is
        shown until the FeeVault is read for your address.
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <dl className="kv">
          <dt>Account</dt>
          <dd className="mono">{walletAddress ?? "Not connected"}</dd>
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
          {!walletAddress ? (
            <button className="btn" onClick={() => void connect()}>Connect wallet</button>
          ) : null}
        </div>
        {draftName ? (
          <p className="small muted" style={{ margin: "8px 0 0" }}>
            A saved create draft was found in this browser. Resuming opens the create flow with that draft.
          </p>
        ) : null}
      </div>

      <h2>Setup status</h2>
      {policy?.registeredConfigId ? (
        <div className="notice notice-green">
          <div className="strong">Standard Config #{policy.registeredConfigId} registered</div>
          <p className="small" style={{ margin: "6px 0 0" }}>Live Create is available with the Standard 6.5 WETH profile.</p>
        </div>
      ) : (
        <div className="notice notice-amber">
          <div className="strong">Standard policy not registered yet</div>
          <p className="small" style={{ margin: "6px 0 0" }}>
            The Standard 6.5 WETH profile is a proposal until the operator reviews and signs its Config registration.
            Live Create stays unavailable until then. <Link href="/operator">Open Operator → Configs</Link>
          </p>
        </div>
      )}
      <div className="notice notice-amber">
        <div className="strong">No storage provider connected — local file storage only</div>
        <p className="small" style={{ margin: "6px 0 0" }}>
          Token artwork and metadata are stored as local files on this machine. Local files do not persist on
          serverless hosting — connect a storage provider before publishing live metadata.
        </p>
      </div>

      {!walletAddress ? (
        <div className="notice notice-blue">
          <div className="strong">Showing all launches found in the scan</div>
          <p className="small" style={{ margin: "6px 0 0" }}>
            Connect your wallet to filter this table to only your own launches.
          </p>
        </div>
      ) : null}

      <div className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Earnings summary</h2>
        <div className="grid grid-3">
          <Metric label="Claimable revenue" value="Not verified" sub="FeeVault is read per launch on its Manage page" />
          <Metric label="Claimed revenue" value="Not verified" sub="No claim history read yet" />
          <Metric
            label="Revenue vs market value"
            value="Kept separate"
            sub="Creator revenue is fee income — it is not part of a token's market value and is never added to it."
          />
        </div>
        <p className="small muted" style={{ margin: "12px 0 0" }}>
          Claimable amounts are only shown after a live FeeVault read for the entitled caller. See{" "}
          <Link href="/revenue">Revenue</Link>.
        </p>
      </div>

      <h2>{walletAddress ? "Your launches" : "Launches"} ({myLaunches.length})</h2>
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

      {loading ? (
        <p className="muted">Scanning GIWA Sepolia for launches…</p>
      ) : error ? (
        <div className="notice notice-red">{error}</div>
      ) : myLaunches.length === 0 ? (
        <EmptyState
          title="No launches match"
          body={walletAddress ? "You have not created any launches in the scanned range. Create your first one." : "No launches were found in the scanned range. Create the first one."}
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
                <th className="num">Quote reserve</th>
                <th className="num">Progress</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {myLaunches.map((t) => (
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
                    <PhaseBadge token={t} />
                  </td>
                  <td className="num">{formatNumber(t.quoteReserveWeth, 4)} WETH</td>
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
    </div>
  );
}
