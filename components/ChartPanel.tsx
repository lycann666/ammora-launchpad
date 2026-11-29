// Live curve panel (replaces the old price chart).
// There is no authorized price-history indexer on GIWA Sepolia, so this app
// does NOT draw historical candles — any candle series here would be invented.
// Instead it shows the live curve state read from the chain, refreshed on
// demand. Full TradingView Advanced Charts stays SETUP_REQUIRED until the
// owner supplies authorized charting-library assets.

"use client";

import { useCallback, useEffect, useState } from "react";
import { formatUnits } from "@/lib/amounts";
import type { LiveToken } from "@/lib/live";

interface CurveApi {
  ok: boolean;
  state?: {
    statusLabel: string;
    sqrtPrice: string;
    baseReserve: string;
    quoteReserve: string;
    migrationQuoteThreshold: string;
    migrationBaseThreshold: string;
    canonicalPool: string;
    blockNumber: string;
  };
  progress?: { ready: boolean; progressPct: number; remaining: string };
  error?: string;
}

export function ChartPanel({ token }: { token: LiveToken }) {
  const [data, setData] = useState<CurveApi | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/curve/${token.curve}`);
      const json = (await res.json()) as CurveApi;
      if (!json.ok) throw new Error(json.error || "Curve read failed.");
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Curve read failed.");
    } finally {
      setLoading(false);
    }
  }, [token.curve]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="card">
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <strong>Live curve state — {token.symbol}</strong>
        <span className="badge badge-green">Live chain read</span>
        <span style={{ marginLeft: "auto" }} />
        <button className="btn btn-sm" onClick={() => void load()} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      {error ? (
        <div className="notice notice-red" style={{ marginTop: 12 }}>{error}</div>
      ) : data?.state ? (
        <div style={{ marginTop: 12 }}>
          <dl className="kv">
            <dt>Status</dt><dd>{data.state.statusLabel}{data.progress?.ready ? " — ready to migrate" : ""}</dd>
            <dt>Quote reserve</dt><dd>{formatUnits(BigInt(data.state.quoteReserve), 18, 6)} WETH</dd>
            <dt>Base reserve</dt><dd>{formatUnits(BigInt(data.state.baseReserve), token.decimals, 2)} {token.symbol}</dd>
            <dt>Graduation target</dt><dd>{formatUnits(BigInt(data.state.migrationQuoteThreshold), 18, 6)} WETH</dd>
            <dt>Progress</dt><dd>{data.progress ? `${data.progress.progressPct.toFixed(1)}%` : "—"}{data.progress ? ` · ${formatUnits(BigInt(data.progress.remaining), 18, 6)} WETH remaining` : ""}</dd>
            <dt>Graduated pool</dt><dd className="mono small">{data.state.canonicalPool === "0x0000000000000000000000000000000000000000" ? "Not migrated yet" : data.state.canonicalPool}</dd>
            <dt>Block</dt><dd className="mono small">{data.state.blockNumber}</dd>
          </dl>
          <div style={{ marginTop: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
              <span className="muted">Graduation progress</span>
              <span className="strong">{data.progress ? `${data.progress.progressPct.toFixed(1)}%` : "—"}</span>
            </div>
            <div className="progress" style={{ marginTop: 4 }}>
              <div style={{ width: `${data.progress?.progressPct ?? 0}%` }} />
            </div>
          </div>
        </div>
      ) : (
        <p className="muted small" style={{ marginTop: 12 }}>Loading live curve state…</p>
      )}
      <p className="small muted" style={{ marginTop: 12 }}>
        No historical price chart is shown: there is no authorized indexer for GIWA Sepolia price history, and this app does not invent candles.
        Full TradingView Advanced Charts is not yet connected — it needs owner-authorized official charting-library assets (see Operator → Capabilities).
      </p>
    </div>
  );
}
