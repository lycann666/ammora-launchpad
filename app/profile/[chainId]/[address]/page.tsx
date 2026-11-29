"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { CHAIN_ID, CHAIN_NAME, explorerAddress, explorerTx } from "@/lib/config";
import { shortAddress } from "@/lib/amounts";
import { EmptyState, PhaseBadge } from "@/components/ui";
import { TokenArt, tokenUrl } from "@/components/tokens";
import type { LiveToken } from "@/lib/live";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="btn btn-sm"
      type="button"
      onClick={() => {
        void navigator.clipboard
          .writeText(text)
          .then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          })
          .catch(() => {
            // Clipboard unavailable (e.g. permissions) — the address stays visible above.
          });
      }}
    >
      {copied ? "Copied" : "Copy address"}
    </button>
  );
}

interface ActivityRow {
  kind: string;
  blockNumber: string;
  txHash: string;
  token?: string;
  detail: string;
}

export default function ProfilePage({
  params,
}: {
  params: Promise<{ chainId: string; address: string }>;
}) {
  const { chainId, address } = use(params);
  const chainIdNum = Number(chainId);
  const isKnownChain = chainIdNum === CHAIN_ID;
  const [created, setCreated] = useState<LiveToken[]>([]);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scanNote, setScanNote] = useState("");

  useEffect(() => {
    if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
      setError("That is not a valid address.");
      setLoading(false);
      return;
    }
    Promise.all([
      fetch("/api/tokens?window=50000").then((r) => r.json()),
      fetch(`/api/activity?address=${address}&window=50000`).then((r) => r.json()),
    ])
      .then(([tokensJson, actJson]) => {
        if (tokensJson.ok === false) throw new Error(tokensJson.error || "Discovery scan failed.");
        const tokens = (tokensJson.tokens ?? []) as LiveToken[];
        setCreated(tokens.filter((t) => t.creator.toLowerCase() === address.toLowerCase()));
        if (actJson.ok) {
          setActivity(actJson.rows as ActivityRow[]);
          setScanNote(`Scanned blocks ${actJson.fromBlock}–${actJson.toBlock}.`);
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Profile load failed."))
      .finally(() => setLoading(false));
  }, [address]);

  return (
    <div className="container page">
      <h1>{shortAddress(address)}</h1>
      <p className="muted">
        Public profile · {CHAIN_NAME} (chain {CHAIN_ID}) · Live chain data
      </p>

      {!isKnownChain ? (
        <div className="notice notice-amber">
          <div className="strong">Unknown chain in the URL</div>
          <p className="small" style={{ margin: "6px 0 0" }}>
            This profile was requested for chain {chainId}, but this app only knows {CHAIN_NAME}{" "}
            (chain {CHAIN_ID}).
          </p>
        </div>
      ) : null}

      <div className="card" style={{ marginBottom: 16 }}>
        <dl className="kv">
          <dt>Address</dt>
          <dd className="mono" style={{ wordBreak: "break-all" }}>
            {address} <span className="muted">({shortAddress(address)})</span>
          </dd>
          <dt>Explorer</dt>
          <dd>
            <a href={explorerAddress(address)} target="_blank" rel="noreferrer">
              View on explorer
            </a>
          </dd>
        </dl>
        <div style={{ marginTop: 12 }}>
          <CopyButton text={address} />
        </div>
      </div>

      <h2>Created launches ({created.length})</h2>
      {loading ? (
        <p className="muted">Scanning for launches by this address…</p>
      ) : error ? (
        <div className="notice notice-red">{error}</div>
      ) : created.length === 0 ? (
        <EmptyState
          title="No public launches"
          body="This address has not created any launches in the scanned range (last 50,000 blocks)."
          actionLabel="Browse launches"
          actionHref="/launches"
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
              <div style={{ marginBottom: 10 }}>
                <PhaseBadge token={t} />
              </div>
              <Link className="btn btn-sm" href={tokenUrl(t)}>
                Open launch
              </Link>
            </div>
          ))}
        </div>
      )}

      <h2>Public activity</h2>
      {activity.length === 0 ? (
        <p className="muted small">
          No public activity recorded for this address in the scanned range. {scanNote}
        </p>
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
                  <td style={{ whiteSpace: "normal" }}>{a.detail}</td>
                  <td>
                    <a href={explorerTx(a.txHash)} target="_blank" rel="noreferrer" className="mono small">
                      {shortAddress(a.txHash)}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="small muted">
        Only public launches and activity are shown here. Private drafts, settings and
        operator data are never shown on a public profile.
      </p>
    </div>
  );
}
