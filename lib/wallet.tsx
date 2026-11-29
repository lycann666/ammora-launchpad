// Client-side wallet provider — EIP-6963 discovery with EIP-1193 fallback.
// Safe during server rendering: no window/localStorage access at module scope.
// Never requests accounts automatically; only after a user action.
// WalletConnect is SETUP_REQUIRED until the operator supplies a project ID.

"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";

export interface WalletProviderInfo {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
}

interface Eip1193 {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, cb: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, cb: (...args: unknown[]) => void) => void;
  isMetaMask?: boolean;
}

export type WalletState =
  | { status: "disconnected" }
  | { status: "connecting"; providerName: string }
  | { status: "connected"; address: string; chainId: number; providerName: string }
  | { status: "error"; message: string };

interface WalletCtx {
  state: WalletState;
  providers: WalletProviderInfo[];
  walletConnectAvailable: boolean;
  connect: (rdns?: string) => Promise<void>;
  disconnect: () => void;
  switchToGiwa: () => Promise<void>;
  /** Send an unsigned transaction object through the connected wallet (user signs in wallet). */
  sendTransaction: (tx: { to: string; data?: string; value?: string }) => Promise<string>;
}

const Ctx = createContext<WalletCtx | null>(null);

export function useWallet(): WalletCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
  return ctx;
}

declare global {
  interface Window {
    ethereum?: Eip1193 & { providers?: Eip1193[] };
  }
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WalletState>({ status: "disconnected" });
  const [providers, setProviders] = useState<WalletProviderInfo[]>([]);
  const providerRef = useRef<Eip1193 | null>(null);
  const listenersRef = useRef<{ event: string; cb: (...args: unknown[]) => void }[]>([]);

  const discover = useCallback(() => {
    if (typeof window === "undefined") return;
    const found: WalletProviderInfo[] = [];
    const announce = (e: Event) => {
      const detail = (e as CustomEvent).detail as {
        info: WalletProviderInfo;
        provider: Eip1193;
      };
      if (!found.some((p) => p.uuid === detail.info.uuid)) {
        found.push(detail.info);
        setProviders([...found]);
      }
    };
    window.addEventListener("eip6963:announceProvider", announce as EventListener);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    window.setTimeout(() => {
      window.removeEventListener("eip6963:announceProvider", announce as EventListener);
      // EIP-1193 fallback: a single injected provider without EIP-6963.
      if (found.length === 0 && window.ethereum) {
        setProviders([
          {
            uuid: "eip1193-fallback",
            name: window.ethereum.isMetaMask ? "MetaMask" : "Injected wallet",
            icon: "",
            rdns: "eip1193-fallback",
          },
        ]);
      }
    }, 400);
  }, []);

  useEffect(() => {
    discover();
  }, [discover]);

  const attachListeners = useCallback((provider: Eip1193) => {
    const onAccounts = (accounts: unknown) => {
      const list = accounts as string[];
      if (!list || list.length === 0) {
        setState({ status: "disconnected" });
        providerRef.current = null;
      } else {
        setState((s) =>
          s.status === "connected"
            ? { ...s, address: list[0] }
            : { status: "connected", address: list[0], chainId: CHAIN_ID, providerName: "Injected wallet" },
        );
      }
    };
    const onChain = (chainIdHex: unknown) => {
      const id = parseInt(chainIdHex as string, 16);
      setState((s) => (s.status === "connected" ? { ...s, chainId: id } : s));
    };
    const onDisconnect = () => {
      setState({ status: "disconnected" });
      providerRef.current = null;
    };
    provider.on?.("accountsChanged", onAccounts);
    provider.on?.("chainChanged", onChain);
    provider.on?.("disconnect", onDisconnect);
    listenersRef.current = [
      { event: "accountsChanged", cb: onAccounts },
      { event: "chainChanged", cb: onChain },
      { event: "disconnect", cb: onDisconnect },
    ];
  }, []);

  const detachListeners = useCallback(() => {
    const p = providerRef.current;
    if (p?.removeListener) {
      for (const l of listenersRef.current) p.removeListener(l.event, l.cb);
    }
    listenersRef.current = [];
  }, []);

  const connect = useCallback(
    async (rdns?: string) => {
      if (typeof window === "undefined") return;
      let provider: Eip1193 | undefined;
      if (rdns && rdns !== "eip1193-fallback") {
        // EIP-6963 provider lookup happens on the announce event; re-request.
        provider = (window as unknown as { __eip6963?: Record<string, Eip1193> }).__eip6963?.[rdns];
        if (!provider) {
          setState({
            status: "error",
            message: `Could not find the selected wallet (${rdns}). Reopen the wallet chooser and try again.`,
          });
          return;
        }
      } else {
        provider = window.ethereum;
      }
      if (!provider) {
        setState({
          status: "error",
          message:
            "No wallet was found in this browser. Install a wallet extension (for example MetaMask) or open this page inside a wallet app, then try again.",
        });
        return;
      }
      setState({ status: "connecting", providerName: rdns || "Injected wallet" });
      try {
        const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
        if (!accounts || accounts.length === 0) {
          setState({ status: "disconnected" });
          return;
        }
        const chainHex = (await provider.request({ method: "eth_chainId" })) as string;
        providerRef.current = provider;
        attachListeners(provider);
        setState({
          status: "connected",
          address: accounts[0],
          chainId: parseInt(chainHex, 16),
          providerName: rdns || "Injected wallet",
        });
      } catch (err) {
        const code = (err as { code?: number })?.code;
        if (code === 4001) {
          setState({
            status: "error",
            message: "You rejected the connection request in your wallet. Nothing was connected. You can try again whenever you like.",
          });
        } else if (code === -32002) {
          setState({
            status: "error",
            message: "A connection request is already waiting in your wallet. Open your wallet and answer it, then try again.",
          });
        } else {
          setState({ status: "error", message: "The wallet connection failed. Please try again." });
        }
      }
    },
    [attachListeners],
  );

  const disconnect = useCallback(() => {
    detachListeners();
    providerRef.current = null;
    // Note: this clears the app session only. Some injected wallets keep the
    // site authorized; revoking that permission happens inside the wallet.
    setState({ status: "disconnected" });
  }, [detachListeners]);

  const sendTransaction = useCallback(async (tx: { to: string; data?: string; value?: string }) => {
    const provider = providerRef.current;
    if (!provider) throw new Error("No wallet connected. Connect your wallet first.");
    const from = state.status === "connected" ? state.address : undefined;
    const hash = (await provider.request({
      method: "eth_sendTransaction",
      params: [{ from, to: tx.to, data: tx.data, value: tx.value }],
    })) as string;
    return hash;
  }, [state]);

  const switchToGiwa = useCallback(async () => {
    const provider = providerRef.current;
    if (!provider) return;
    try {
      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: `0x${CHAIN_ID.toString(16)}` }],
      });
    } catch (err) {
      const code = (err as { code?: number })?.code;
      if (code === 4902 || code === 4901) {
        try {
          await provider.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: `0x${CHAIN_ID.toString(16)}`,
                chainName: CHAIN_NAME,
                nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
                rpcUrls: ["https://sepolia-rpc.giwa.io"],
                blockExplorerUrls: ["https://sepolia-explorer.giwa.io"],
              },
            ],
          });
        } catch {
          setState({ status: "error", message: `Could not add the ${CHAIN_NAME} network. Add it manually in your wallet and try again.` });
        }
      } else if (code === 4001) {
        setState({ status: "error", message: "You rejected the network switch. The app stays on the current network." });
      }
    }
  }, []);

  return (
    <Ctx.Provider
      value={{
        state,
        providers,
        walletConnectAvailable: false, // needs operator WalletConnect project ID (SETUP_REQUIRED)
        connect,
        disconnect,
        switchToGiwa,
        sendTransaction,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
