// Shared application shell: demo banner, preview-scenario bar, header with
// navigation + global search + wallet, and footer.

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { APP_MODE, APP_NAME, CHAIN_NAME } from "@/lib/config";
import { SCENARIOS, type ScenarioId } from "@/lib/demo-data";
import { useScenario } from "@/components/ScenarioContext";
import { useWallet } from "@/lib/wallet";
import { shortAddress } from "@/lib/amounts";

const NAV = [
  { href: "/", label: "Discover" },
  { href: "/terminal", label: "Terminal" },
  { href: "/creator", label: "Creator" },
  { href: "/rewards", label: "Rewards" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/watchlist", label: "Watchlist" },
];

const MORE_NAV = [
  { href: "/revenue", label: "Revenue" },
  { href: "/vesting", label: "Releases" },
  { href: "/liquidity", label: "Liquidity" },
  { href: "/earn", label: "Earn" },
  { href: "/activity", label: "Activity" },
  { href: "/settings", label: "Settings" },
  { href: "/get-started", label: "Get started" },
  { href: "/help", label: "Help" },
  { href: "/operator", label: "Operator" },
];

function WalletButton() {
  const { state, providers, walletConnectAvailable, connect, disconnect, switchToGiwa } = useWallet();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  if (state.status === "connected") {
    const wrongNetwork = state.chainId !== 91342;
    return (
      <div style={{ position: "relative" }}>
        <button className="btn btn-sm" onClick={() => setMenuOpen((v) => !v)} aria-haspopup="menu">
          {shortAddress(state.address)}<span className="wallet-net"> {wrongNetwork ? "· Wrong network" : `· ${CHAIN_NAME}`}</span>
        </button>
        {menuOpen ? (
          <div className="card" role="menu" style={{ position: "absolute", right: 0, top: 40, width: 280, zIndex: 60, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}>
            <div className="small muted">Connected wallet</div>
            <div className="mono strong" style={{ wordBreak: "break-all" }}>{state.address}</div>
            <div className="small muted" style={{ marginTop: 4 }}>
              Provider: {state.providerName} · Chain: {state.chainId === 91342 ? CHAIN_NAME : `chain ${state.chainId} (unsupported)`}
            </div>
            {wrongNetwork ? (
              <button className="btn btn-primary btn-sm" style={{ marginTop: 10 }} onClick={() => { void switchToGiwa(); }}>
                Switch to {CHAIN_NAME}
              </button>
            ) : null}
            <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 10 }}>
              <Link href="/portfolio" onClick={() => setMenuOpen(false)}>My portfolio</Link>
              <Link href="/activity" onClick={() => setMenuOpen(false)}>Activity</Link>
              <Link href="/settings" onClick={() => setMenuOpen(false)}>Settings</Link>
              <Link href="/get-started" onClick={() => setMenuOpen(false)}>Funding help</Link>
              <button className="btn btn-sm" style={{ marginTop: 6 }} onClick={() => { disconnect(); setMenuOpen(false); }}>
                Disconnect
              </button>
            </div>
            <p className="small muted" style={{ marginTop: 10 }}>
              Disconnect clears this app session. Your wallet may still list this site as authorized — revoke that inside your wallet if you want.
            </p>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <button
        className="btn btn-primary btn-sm"
        onClick={() => setOpen(true)}
        disabled={state.status === "connecting"}
      >
        {state.status === "connecting" ? "Connecting…" : "Connect wallet"}
      </button>
      {state.status === "error" ? (
        <span className="small" style={{ color: "var(--danger)", maxWidth: 220 }}>{state.message}</span>
      ) : null}
      {open ? (
        <div role="dialog" aria-label="Connect wallet" style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div className="card" style={{ width: 420, maxWidth: "100%" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>Connect wallet</h2>
              <button className="btn btn-sm" onClick={() => setOpen(false)} aria-label="Close">✕</button>
            </div>
            <p className="small muted">
              Connect to trade, create and claim on {CHAIN_NAME} (chain 91342). The app only asks your wallet after you choose — never on page load. Never share a recovery phrase or private key.
            </p>
            {providers.length === 0 ? (
              <div className="notice notice-amber">
                <div className="strong">No wallet found in this browser</div>
                <div className="small">Install a wallet extension (for example MetaMask) or open this page inside a wallet app, then try again.</div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {providers.map((p) => (
                  <button
                    key={p.uuid}
                    className="btn"
                    style={{ justifyContent: "flex-start" }}
                    onClick={() => { void connect(p.rdns); setOpen(false); }}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            )}
            <div className="notice" style={{ marginTop: 14 }}>
              <div className="strong small">WalletConnect (QR / mobile wallet)</div>
              <div className="small">
                {walletConnectAvailable
                  ? "Available."
                  : "Not configured yet — the operator needs to add a WalletConnect project ID in Settings. Injected wallets above work without it."}
              </div>
            </div>
            <Link href="/get-started" onClick={() => setOpen(false)}>How connecting works →</Link>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { scenario, setScenario } = useScenario();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/launches?q=${encodeURIComponent(query.trim())}`);
    setMobileOpen(false);
  };

  return (
    <>
      {APP_MODE === "demo" ? (
        <div className="demo-banner">
          <strong>DEMO PREVIEW</strong> — sample data only. Nothing here sends a real transaction or spends real funds.
        </div>
      ) : (
        <div className="demo-banner" style={{ background: "#ede9fe", color: "#4c1d95", borderBottomColor: "#ddd6fe" }}>
          <strong>GIWA TESTNET</strong> — {CHAIN_NAME} (chain 91342). Test network only — not mainnet, not real money.
        </div>
      )}

      {APP_MODE === "demo" ? (
        <div className="scenario-bar">
          <div className="container">
            <label htmlFor="scenario" className="strong">Preview as:</label>
            <select
              id="scenario"
              className="select"
              value={scenario}
              onChange={(e) => setScenario(e.target.value as ScenarioId)}
            >
              {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => (
                <option key={id} value={id}>{SCENARIOS[id].label}</option>
              ))}
            </select>
            <span className="muted">Fictional preview roles for reviewing screens. This is not a wallet login and grants no live authority.</span>
          </div>
        </div>
      ) : null}

      <header className="header">
        <div className="header-inner">
          <Link href="/" className="brand">{APP_NAME.replace("My ", "My ")}<span>.</span></Link>
          <nav className="nav nav-desktop" aria-label="Main">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={pathname === n.href ? "active" : ""}>{n.label}</Link>
            ))}
            <Link href="/create" className={pathname === "/create" ? "active" : ""}>Create</Link>
          </nav>
          <div className="header-spacer" />
          <form className="header-search" onSubmit={submitSearch} role="search">
            <input
              className="input"
              type="search"
              placeholder="Search tokens…"
              aria-label="Search tokens"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </form>
          <span className="mode-chip">{APP_MODE === "demo" ? "DEMO" : "GIWA Sepolia"}</span>
          <WalletButton />
          <button className="btn btn-sm nav-mobile-btn" onClick={() => setMobileOpen((v) => !v)} aria-expanded={mobileOpen} aria-label="Menu">
            ☰ Menu
          </button>
        </div>
        <nav className={`mobile-nav ${mobileOpen ? "open" : ""}`} aria-label="Mobile">
          {[...NAV, { href: "/create", label: "Create" }, ...MORE_NAV].map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMobileOpen(false)}>{n.label}</Link>
          ))}
        </nav>
      </header>

      <main>{children}</main>

      <footer className="footer">
        <div className="container">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <Link href="/help">Help</Link>
            <Link href="/help#fees">Fee explanation</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/operator">Operator</Link>
            <span style={{ marginLeft: "auto" }}>{APP_NAME} · {CHAIN_NAME} (91342) · SDK 0.3.9 · {APP_MODE === "demo" ? "DEMO sample data" : "Testnet"}</span>
          </div>
        </div>
      </footer>
    </>
  );
}
