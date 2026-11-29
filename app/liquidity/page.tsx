"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { shortAddress } from "@/lib/amounts";
import { capabilities } from "@/lib/sdk-adapters";
import { EmptyState } from "@/components/ui";
import type { LiveToken } from "@/lib/live";
import { progressPct } from "@/lib/live";

export default function LiquidityPage() {
  const [graduated, setGraduated] = useState<LiveToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/tokens?phase=graduated&window=50000")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok || !json.ok) throw new Error(json.error || "Graduated-pool scan failed.");
        setGraduated(json.tokens as LiveToken[]);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Graduated-pool scan failed."))
      .finally(() => setLoading(false));
  }, []);

  const caps = capabilities();
  const arl = caps.find((c) => c.module === "liquidity-arl");
  const almm = caps.find((c) => c.module === "liquidity-almm");

  return (
    <div className="container page">
      <h1>Liquidity</h1>
      <p className="muted">
        Pools on {CHAIN_NAME} (chain {CHAIN_ID}). Liquidity here comes from graduated launches — when a launch
        migrates, its canonical pool is created on-chain and appears below. ARL v1 and ALMM positions require a
        verified deployment before positions can be opened or managed.
      </p>

      <h2>Graduated pools</h2>
      {loading ? (
        <p className="muted">Scanning for graduated launches…</p>
      ) : error ? (
        <div className="notice notice-red">{error}</div>
      ) : graduated.length === 0 ? (
        <EmptyState
          title="No graduated pools found"
          body="No launch has graduated in the scanned range, so no canonical pools exist yet. Graduated launches appear here automatically once they migrate."
        />
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Token</th><th>Curve</th><th>Canonical pool</th><th className="num">Progress</th><th></th>
              </tr>
            </thead>
            <tbody>
              {graduated.map((t) => (
                <tr key={t.address}>
                  <td>
                    <div className="strong">{t.name} ({t.symbol})</div>
                    <div className="mono small muted">{shortAddress(t.address)}</div>
                  </td>
                  <td className="mono small">{shortAddress(t.curve)}</td>
                  <td className="mono small">{t.canonicalPool ? shortAddress(t.canonicalPool) : "—"}</td>
                  <td className="num">{progressPct(t).toFixed(1)}%</td>
                  <td>
                    <Link className="btn btn-sm" href={`/launch/${CHAIN_ID}/${t.address}`}>Open token</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Position models</h2>
      <div className="grid grid-2">
        <div className="card">
          <div className="strong" style={{ fontSize: 16 }}>ARL v1</div>
          <p className="small muted">{arl?.reason ?? "No verified ARL v1 deployment on GIWA Sepolia."}</p>
          <p className="small">Status: <span className="badge badge-red">{arl?.status ?? "blocked-by-deployment"}</span></p>
          <p className="small muted">Operations: {arl?.supportedOperations.length ? arl.supportedOperations.join(", ") : "none verified"}</p>
        </div>
        <div className="card">
          <div className="strong" style={{ fontSize: 16 }}>ALMM</div>
          <p className="small muted">{almm?.reason ?? "No verified ALMM deployment on GIWA Sepolia."}</p>
          <p className="small">Status: <span className="badge badge-red">{almm?.status ?? "blocked-by-deployment"}</span></p>
          <p className="small muted">Operations: {almm?.supportedOperations.length ? almm.supportedOperations.join(", ") : "none verified"}</p>
        </div>
      </div>
      <p className="small muted">
        Positions cannot be opened, added to, removed from, or closed until a deployment for the model is verified.
        Opening a position detail for a model without a verified deployment shows this same gating.
      </p>
    </div>
  );
}
