"use client";

import { useState } from "react";
import Link from "next/link";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { useWallet } from "@/lib/wallet";

export default function GetStartedPage() {
  const { state, providers, connect, switchToGiwa, walletConnectAvailable } = useWallet();
  const [copied, setCopied] = useState(false);
  const [showChooser, setShowChooser] = useState(false);

  const connected = state.status === "connected";
  const address = connected ? state.address : null;

  async function copyAddress() {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="container page">
      <h1>Get started</h1>
      <p className="muted">
        A plain-language guide to using My Launchpad. Nothing here asks for a seed phrase or a
        private key — never share those with anyone, including this app.
      </p>

      <h2>What this app is</h2>
      <div className="card">
        <p>
          My Launchpad is a place to discover tokens, trade them, launch your own token, and follow
          it through to graduation into a trading pool. Creators can also claim fee revenue and
          set up token releases (vesting) for recipients.
        </p>
        <p className="muted">
          This is a test network app. Tokens here are test tokens, and every number shown comes
          from a live read of GIWA Sepolia.
        </p>
      </div>

      <h2>The test network</h2>
      <div className="card">
        <dl className="kv">
          <dt>Network</dt>
          <dd>
            {CHAIN_NAME} (testnet only)
          </dd>
          <dt>Chain ID</dt>
          <dd className="mono">{CHAIN_ID}</dd>
          <dt>Native gas asset</dt>
          <dd>ETH</dd>
          <dt>Quote asset</dt>
          <dd>WETH (Wrapped ETH)</dd>
          <dt>RPC endpoint</dt>
          <dd className="mono small">https://sepolia-rpc.giwa.io</dd>
          <dt>Block explorer</dt>
          <dd>
            <a href="https://sepolia-explorer.giwa.io" target="_blank" rel="noreferrer">sepolia-explorer.giwa.io</a>
          </dd>
        </dl>
        <p className="muted small">
          Everything on this network is a test. Testnet tokens have no real-world value.
        </p>
      </div>

      <h2>1. Connect a wallet</h2>
      <div className="card">
        <p>
          You need a wallet to trade, launch, or claim. Your wallet holds your address and asks
          you to approve each transaction — the app never signs for you.
        </p>
        {state.status === "error" ? <div className="notice notice-red">{state.message}</div> : null}
        {connected ? (
          <p>
            Connected as <span className="mono strong">{address}</span> via {state.providerName}.
          </p>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowChooser((v) => !v)}
            >
              {showChooser ? "Hide wallet options" : "Connect wallet"}
            </button>
            {showChooser ? (
              <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                {providers.length === 0 ? (
                  <p className="muted small">
                    No wallet was detected in this browser yet. Install a wallet extension (for
                    example MetaMask) or open this page inside a wallet app, then try again.
                  </p>
                ) : (
                  providers.map((p) => (
                    <button
                      key={p.uuid}
                      type="button"
                      className="btn"
                      onClick={() => void connect(p.rdns)}
                    >
                      {p.name}
                    </button>
                  ))
                )}
                <button type="button" className="btn" onClick={() => void connect()}>
                  Use injected wallet
                </button>
              </div>
            ) : null}
            {!walletConnectAvailable ? (
              <p className="field-hint">
                WalletConnect (scanning a QR code from a mobile wallet) is not set up yet — the
                operator still needs to add a WalletConnect project ID. Injected browser wallets
                work without it.
              </p>
            ) : null}
          </>
        )}
      </div>

      <h2>2. Switch to the right network</h2>
      <div className="card">
        <p>
          Your wallet must be on {CHAIN_NAME} (chain {CHAIN_ID}). If it is on another network, the
          app will warn you.
        </p>
        <button
          type="button"
          className="btn"
          onClick={() => void switchToGiwa()}
          disabled={!connected}
        >
          Switch to {CHAIN_NAME}
        </button>
        {!connected ? (
          <p className="field-hint">Connect a wallet first, then switch networks.</p>
        ) : null}
        {connected && state.chainId !== CHAIN_ID ? (
          <div className="notice notice-amber">
            You are currently on chain {state.chainId}. Switch to {CHAIN_NAME} before trading or
            launching.
          </div>
        ) : null}
        <p className="field-hint">
          If the switch prompt does not appear, add the network manually in your wallet using the
          chain ID {CHAIN_ID} and the network name {CHAIN_NAME}.
        </p>
      </div>

      <h2>Gas vs the quote asset</h2>
      <div className="card">
        <p>
          <strong>Gas (native ETH):</strong> every transaction on {CHAIN_NAME} costs a small
          network fee paid in native ETH. This fee goes to the network, not to the app or to a
          token creator. You need a little ETH in your wallet before you can do anything.
        </p>
        <p>
          <strong>Quote asset (WETH):</strong> trading on a bonding curve is priced in WETH, a
          wrapped form of ETH used inside the trading contracts. When you buy, you pay WETH; when
          you sell, you receive WETH. WETH and ETH are different things in your wallet even though
          they track the same value — gas is paid in ETH, trades settle in WETH.
        </p>
      </div>

      <h2>3. Funding</h2>
      <div className="card">
        <p>
          You need testnet ETH for gas (and WETH to trade with). The official GIWA faucet is{" "}
          <a href="https://faucet.giwa.io" target="_blank" rel="noreferrer">faucet.giwa.io</a> — it
          gives 0.005 ETH per 24 hours and asks you to complete a small proof-of-work in the
          browser. It only sends to the address you enter; never paste a seed phrase or private
          key into it.
        </p>
        {connected ? (
          <div>
            <p className="small muted">
              Your address — share it with the operator or a faucet that asks for it:
            </p>
            <p className="mono strong">{address}</p>
            <button type="button" className="btn btn-sm" onClick={() => void copyAddress()}>
              {copied ? "Copied" : "Copy my address"}
            </button>
          </div>
        ) : (
          <p className="muted small">Connect a wallet above to see and copy your address.</p>
        )}
        <div className="notice notice-amber">
          The faucet is rate-limited (0.005 ETH per 24 hours) and may take a while to complete its
          proof-of-work. Never paste a seed phrase or private key into any faucet or website.
        </div>
      </div>

      <h2>If the connection is rejected</h2>
      <div className="card">
        <ol>
          <li>
            <strong>Check your wallet.</strong> A connection request may still be waiting for you
            to approve or reject it inside the wallet app or extension.
          </li>
          <li>
            <strong>Try once more.</strong> If you rejected it by mistake, just connect again —
            nothing was connected and nothing was signed.
          </li>
          <li>
            <strong>Check the network.</strong> Make sure your wallet is on {CHAIN_NAME} (chain{" "}
            {CHAIN_ID}).
          </li>
          <li>
            <strong>Check for another wallet.</strong> If more than one wallet extension is
            installed, they can fight over the connection. Disable the ones you are not using and
            try again.
          </li>
          <li>
            <strong>Reload the page.</strong> If the wallet still does not appear, reload and try
            the wallet chooser again.
          </li>
        </ol>
        <p className="muted small">
          A rejected connection is safe: it means the app cannot see your address and cannot ask
          you to sign anything.
        </p>
      </div>

      <div style={{ marginTop: 24 }}>
        <Link className="btn btn-primary" href="/">
          Return to Discover
        </Link>
      </div>
    </div>
  );
}
