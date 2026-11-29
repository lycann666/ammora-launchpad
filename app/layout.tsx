import type { Metadata } from "next";
import "./globals.css";
import { WalletProvider } from "@/lib/wallet";
import { AppShell } from "@/components/AppShell";
import { APP_NAME } from "@/lib/config";

export const metadata: Metadata = {
  title: `${APP_NAME} — Launch, trade and graduate tokens on GIWA Sepolia`,
  description:
    "My Launchpad: discover token launches, research and trade them, create your own token, manage creator revenue and token releases. Testnet profile: GIWA Sepolia (chain 91342).",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <WalletProvider>
          <AppShell>{children}</AppShell>
        </WalletProvider>
      </body>
    </html>
  );
}
