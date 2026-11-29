"use client";

import { useEffect, useState } from "react";
import { LS_KEYS, lsGet, lsSet } from "@/lib/store";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { useWallet } from "@/lib/wallet";

interface LocalSettings {
  density: "comfortable" | "compact";
  slippage: string;
  defaultTradeAmount: string;
}

const DEFAULT_SETTINGS: LocalSettings = {
  density: "comfortable",
  slippage: "1",
  defaultTradeAmount: "0.1",
};

const STORED_KEYS: { key: string; label: string }[] = [
  { key: LS_KEYS.watchlist, label: "Watchlist — tokens you follow" },
  { key: LS_KEYS.draft, label: "Drafts — unfinished token creation drafts" },
  { key: LS_KEYS.settings, label: "Settings — the preferences on this page" },
  { key: LS_KEYS.scenario, label: "Scenario — the demo preview persona" },
];

export default function SettingsPage() {
  const { state, connect, disconnect, switchToGiwa } = useWallet();
  const [settings, setSettings] = useState<LocalSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => {
    setSettings(lsGet<LocalSettings>(LS_KEYS.settings, DEFAULT_SETTINGS));
    setLoaded(true);
  }, []);

  function update(next: LocalSettings) {
    setSettings(next);
    lsSet(LS_KEYS.settings, next);
    setSavedNote(true);
    window.setTimeout(() => setSavedNote(false), 2500);
  }

  function handleAmountChange(value: string) {
    const next = { ...settings, defaultTradeAmount: value };
    setSettings(next);
    const parsed = Number(value);
    if (value.trim() === "" || Number.isNaN(parsed) || parsed <= 0) {
      setAmountError("Enter a positive amount in WETH, for example 0.1.");
      return;
    }
    setAmountError(null);
    lsSet(LS_KEYS.settings, next);
    setSavedNote(true);
    window.setTimeout(() => setSavedNote(false), 2500);
  }

  function handleReset() {
    const ok = window.confirm(
      "Reset all local data? This clears your watchlist, drafts, settings and scenario from this browser. It does not touch anything on-chain.",
    );
    if (!ok) return;
    for (const k of [LS_KEYS.watchlist, LS_KEYS.draft, LS_KEYS.settings, LS_KEYS.scenario]) {
      try {
        window.localStorage.removeItem(k);
      } catch {
        // ignore — private mode or unavailable storage
      }
    }
    setResetDone(true);
    window.setTimeout(() => window.location.reload(), 800);
  }

  const connected = state.status === "connected";
  const wrongNetwork = connected && state.chainId !== CHAIN_ID;

  return (
    <div className="container page">
      <h1>Settings</h1>
      <p className="muted">
        These are local preferences stored in this browser. They are not a public profile, and they
        never change anything on-chain.
      </p>

      {savedNote ? <div className="notice notice-green">Preferences saved in this browser.</div> : null}
      {resetDone ? <div className="notice notice-green">Local data cleared — reloading.</div> : null}

      <h2>Display</h2>
      <div className="card">
        <label className="field" htmlFor="language">Language</label>
        <select id="language" className="select" value="en" disabled>
          <option value="en">English</option>
        </select>
        <p className="field-hint">English is the only language available in this version.</p>

        <label className="field" htmlFor="theme">Theme</label>
        <select id="theme" className="select" value="light" disabled>
          <option value="light">Light</option>
        </select>
        <p className="field-hint">Light is the only theme available in this version.</p>

        <label className="field" htmlFor="density">Density</label>
        <select
          id="density"
          className="select"
          value={settings.density}
          disabled={!loaded}
          onChange={(e) =>
            update({ ...settings, density: e.target.value as LocalSettings["density"] })
          }
        >
          <option value="comfortable">Comfortable</option>
          <option value="compact">Compact</option>
        </select>
        <p className="field-hint">Density is saved to this browser only.</p>
      </div>

      <h2>Trading defaults</h2>
      <div className="card">
        <label className="field" htmlFor="slippage">Default slippage</label>
        <select
          id="slippage"
          className="select"
          value={settings.slippage}
          disabled={!loaded}
          onChange={(e) => update({ ...settings, slippage: e.target.value })}
        >
          <option value="0.5">0.5%</option>
          <option value="1">1%</option>
          <option value="3">3%</option>
          <option value="5">5%</option>
        </select>
        <p className="field-hint">
          Used as the starting slippage for new trades. You can still change it per trade.
        </p>

        <label className="field" htmlFor="default-amount">Default trade amount (WETH)</label>
        <input
          id="default-amount"
          className="input"
          type="text"
          inputMode="decimal"
          value={settings.defaultTradeAmount}
          disabled={!loaded}
          onChange={(e) => handleAmountChange(e.target.value)}
          aria-invalid={amountError !== null}
        />
        {amountError ? <p className="field-error">{amountError}</p> : null}
        <p className="field-hint">Must be a positive number. This is the starting amount for new trades.</p>

        <div className="notice notice-amber">
          Changing your trading defaults invalidates any unsigned review you have open. Review the
          trade again with the new defaults before signing anything.
        </div>
      </div>

      <h2>Wallet &amp; network</h2>
      <div className="card">
        {state.status === "disconnected" ? (
          <p className="muted">No wallet is connected.</p>
        ) : state.status === "connecting" ? (
          <p className="muted">Connecting to {state.providerName}…</p>
        ) : state.status === "error" ? (
          <div className="notice notice-red">{state.message}</div>
        ) : (
          <dl className="kv">
            <dt>Status</dt>
            <dd>Connected</dd>
            <dt>Address</dt>
            <dd className="mono">{state.address}</dd>
            <dt>Wallet</dt>
            <dd>{state.providerName}</dd>
            <dt>Network</dt>
            <dd>
              Chain {state.chainId}
              {state.chainId === CHAIN_ID ? ` (${CHAIN_NAME})` : " — not GIWA Sepolia"}
            </dd>
          </dl>
        )}
        {wrongNetwork ? (
          <div className="notice notice-amber">
            You are on the wrong network. This app works on {CHAIN_NAME} (chain {CHAIN_ID}). Switch
            networks before trading or launching.
          </div>
        ) : null}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
          {connected ? (
            <button type="button" className="btn" onClick={disconnect}>
              Disconnect
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => void connect()}>
              Connect wallet
            </button>
          )}
          <button type="button" className="btn" onClick={() => void switchToGiwa()} disabled={!connected}>
            Switch to {CHAIN_NAME}
          </button>
        </div>
        <p className="field-hint">
          Switching networks only changes which chain your wallet points at. It does not move funds.
        </p>
      </div>

      <h2>Local data</h2>
      <div className="card">
        <p className="muted">
          The following data is stored locally in this browser only. It is never sent to a server
          by this app.
        </p>
        <ul>
          {STORED_KEYS.map((k) => (
            <li key={k.key}>
              <span className="strong">{k.label}</span>
              <br />
              <span className="small muted mono">{k.key}</span>
            </li>
          ))}
        </ul>
        <div className="notice">
          Local preferences are different from public profile edits (which would appear to other
          people) and from on-chain policy (which is immutable once registered). Resetting here
          only clears this browser.
        </div>
        <button type="button" className="btn btn-danger" onClick={handleReset}>
          Reset local data
        </button>
      </div>
    </div>
  );
}
