// TradingView Lightweight Charts preview (official lightweight-charts 5.0.8).
// Clearly labeled: this is the preview engine. Advanced Charts is
// SETUP_REQUIRED until the owner supplies authorized library assets.
// The same application data adapter (lib/charts.ts) feeds both engines.

"use client";

import { useEffect, useRef, useState } from "react";
import type { UTCTimestamp } from "lightweight-charts";
import { candlesFor, RESOLUTIONS, type Candle, type Resolution } from "@/lib/charts";
import { datasetKeyLabel, type ChartDatasetKey } from "@/lib/charts";
import type { DemoToken } from "@/lib/demo-data";

type LWModule = typeof import("lightweight-charts");
type ChartApi = ReturnType<LWModule["createChart"]>;

export function ChartPanel({ token }: { token: DemoToken }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ChartApi | null>(null);
  const [resolution, setResolution] = useState<Resolution>("1h");
  const [chartType, setChartType] = useState<"candles" | "line">("candles");
  const [metric, setMetric] = useState<"price" | "market-cap">("price");
  const [ohlc, setOhlc] = useState<Candle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const datasetKey: ChartDatasetKey = {
    chainId: token.chainId,
    token: token.address,
    quote: "WETH",
    venue: token.phase === "graduated" ? "AMM pool" : "Bonding curve",
    metric,
    denomination: "USD",
    resolution,
  };

  useEffect(() => {
    let cancelled = false;
    let chart: ChartApi | null = null;
    const el = containerRef.current;
    if (!el) return;

    import("lightweight-charts")
      .then((mod) => {
        if (cancelled || !containerRef.current) return;
        const { createChart, ColorType, CrosshairMode, CandlestickSeries, LineSeries, HistogramSeries } = mod;
        chart = createChart(containerRef.current, {
          width: containerRef.current.clientWidth,
          height: 360,
          layout: { background: { type: ColorType.Solid, color: "#ffffff" }, textColor: "#6b7280" },
          grid: { vertLines: { color: "#f1f5f9" }, horzLines: { color: "#f1f5f9" } },
          crosshair: { mode: CrosshairMode.Normal },
          rightPriceScale: { borderColor: "#e5e7eb" },
          timeScale: { borderColor: "#e5e7eb", timeVisible: true, secondsVisible: false },
        });
        chartRef.current = chart;
        const candles = candlesFor(token.address, token.symbol, resolution, token.priceUsd);
        if (chartType === "candles") {
          const series = chart.addSeries(CandlestickSeries, {
            upColor: "#15803d", downColor: "#b91c1c", wickUpColor: "#15803d", wickDownColor: "#b91c1c", borderVisible: false,
          });
          series.setData(candles.map((c) => ({ ...c, time: c.time as UTCTimestamp })));
          chart.subscribeCrosshairMove((param) => {
            const first = param.seriesData ? [...param.seriesData.values()][0] : undefined;
            if (first && "open" in first && param.time) {
              const o = first as unknown as { open: number; high: number; low: number; close: number };
              setOhlc({ time: param.time as number, open: o.open, high: o.high, low: o.low, close: o.close, volume: 0 });
            } else {
              setOhlc(candles[candles.length - 1]);
            }
          });
        } else {
          const series = chart.addSeries(LineSeries, { color: "#6d28d9", lineWidth: 2 });
          series.setData(candles.map((c) => ({ time: c.time as UTCTimestamp, value: c.close })));
          chart.subscribeCrosshairMove((param) => {
            const first = param.seriesData ? [...param.seriesData.values()][0] : undefined;
            if (first && "value" in first && param.time) {
              const v = first as unknown as { value: number };
              const c = candles[candles.length - 1];
              setOhlc({ ...c, time: param.time as number, close: v.value });
            } else {
              setOhlc(candles[candles.length - 1]);
            }
          });
        }
        const volume = chart.addSeries(HistogramSeries, { priceFormat: { type: "volume" }, priceScaleId: "" });
        chart.priceScale("").applyOptions({ scaleMargins: { top: 0.85, bottom: 0 } });
        volume.setData(
          candles.map((c) => ({ time: c.time as UTCTimestamp, value: c.volume, color: c.close >= c.open ? "#bbf7d0" : "#fecaca" })),
        );
        setOhlc(candles[candles.length - 1]);
        const onResize = () => {
          if (containerRef.current && chart) {
            chart.applyOptions({ width: containerRef.current.clientWidth });
          }
        };
        window.addEventListener("resize", onResize);
        (chart as unknown as { _onResize?: () => void })._onResize = onResize;
      })
      .catch((e) => setError(`Chart failed to load: ${e instanceof Error ? e.message : "unknown error"}`));

    return () => {
      cancelled = true;
      if (chart) {
        const c = chart as unknown as { _onResize?: () => void };
        if (c._onResize) window.removeEventListener("resize", c._onResize);
        chart.remove();
      }
      chartRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token.address, resolution, chartType]);

  const fit = () => {
    chartRef.current?.timeScale().fitContent();
  };

  return (
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
        <strong>Chart — TradingView Lightweight Charts (preview)</strong>
        <span className="badge badge-amber">Preview engine</span>
        <span style={{ marginLeft: "auto" }} />
        <select className="select" style={{ width: "auto" }} aria-label="Interval" value={resolution} onChange={(e) => setResolution(e.target.value as Resolution)}>
          {RESOLUTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="select" style={{ width: "auto" }} aria-label="Chart type" value={chartType} onChange={(e) => setChartType(e.target.value as "candles" | "line")}>
          <option value="candles">Candles</option>
          <option value="line">Line</option>
        </select>
        <select className="select" style={{ width: "auto" }} aria-label="Metric" value={metric} onChange={(e) => setMetric(e.target.value as "price" | "market-cap")}>
          <option value="price">Price</option>
          <option value="market-cap">Market cap</option>
        </select>
        <button className="btn btn-sm" onClick={fit}>Fit</button>
        <button className="btn btn-sm" onClick={() => setFullscreen((v) => !v)}>{fullscreen ? "Exit fullscreen" : "Fullscreen"}</button>
      </div>
      <div style={{ padding: "8px 16px", borderBottom: "1px solid var(--border)", fontSize: 13 }} aria-live="polite">
        {ohlc ? (
          <span className="mono">
            O {ohlc.open.toFixed(4)} · H {ohlc.high.toFixed(4)} · L {ohlc.low.toFixed(4)} · C {ohlc.close.toFixed(4)} · Vol {ohlc.volume.toLocaleString()}
          </span>
        ) : (
          <span className="muted">Loading chart…</span>
        )}
      </div>
      {error ? (
        <div className="notice notice-red" style={{ margin: 16 }}>{error} <button className="btn btn-sm" onClick={() => window.location.reload()}>Retry</button></div>
      ) : (
        <div ref={containerRef} style={{ height: fullscreen ? "70vh" : 360, width: "100%" }} role="img" aria-label={`Price chart for ${token.name} (${token.symbol}), ${resolution} candles`} />
      )}
      <div style={{ padding: "10px 16px", borderTop: "1px solid var(--border)", fontSize: 12, color: "var(--text-muted)" }}>
        <div>Data: {datasetKeyLabel(datasetKey)} · Source: DEMO deterministic adapter (same adapter feeds live mode) · Times in UTC.</div>
        <div style={{ marginTop: 4 }}>
          Full TradingView Advanced Charts is <strong>not yet connected</strong> — it needs owner-authorized official charting-library assets (see <a href="/operator?tab=capabilities">Operator → Capabilities</a>). This Lightweight Charts preview is a separate, smaller TradingView product.
        </div>
        <div style={{ marginTop: 4 }}>
          Chart by <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer">TradingView</a> (Lightweight Charts).
        </div>
      </div>
    </div>
  );
}
