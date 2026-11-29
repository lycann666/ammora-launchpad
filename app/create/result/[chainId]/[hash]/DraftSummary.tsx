"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DEMO_TOKENS } from "@/lib/demo-data";
import { lsGet, LS_KEYS } from "@/lib/store";
import { tokenUrl } from "@/components/tokens";

interface Draft {
  name?: string;
  symbol?: string;
  description?: string;
  artworkUrl?: string | null;
}

export function DraftSummary() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setDraft(lsGet<Draft | null>(LS_KEYS.draft, null));
    setLoaded(true);
  }, []);

  if (!loaded) return <p className="muted small">Reading your saved draft…</p>;

  if (!draft || (!draft.name && !draft.symbol)) {
    return (
      <div className="notice">
        No saved draft was found in this browser. The DEMO result is still recorded, but the token name and
        details cannot be shown — start a new launch from <Link href="/create">Create</Link> to save a draft first.
      </div>
    );
  }

  const match = draft.symbol
    ? DEMO_TOKENS.find((t) => t.symbol.toLowerCase() === draft.symbol!.trim().toLowerCase())
    : undefined;
  const sample = match ?? DEMO_TOKENS[0];

  return (
    <div>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        {draft.artworkUrl ? (
          <img src={draft.artworkUrl} alt="Token artwork" width={56} height={56} className="token-art" />
        ) : (
          <div
            style={{ width: 56, height: 56, borderRadius: 10, background: "#6d28d9", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 800 }}
          >
            {(draft.symbol || draft.name || "?").slice(0, 1).toUpperCase()}
          </div>
        )}
        <div>
          <div className="strong" style={{ fontSize: 18 }}>{draft.name || "Untitled token"}</div>
          <div className="small muted">{draft.symbol || "—"}</div>
        </div>
      </div>
      {draft.description ? <p className="small" style={{ marginTop: 10 }}>{draft.description}</p> : null}
      <p className="small muted" style={{ marginTop: 10 }}>
        {match ? (
          <>
            A matching DEMO token exists:{" "}
            <Link href={tokenUrl(sample)}>
              {sample.name} ({sample.symbol})
            </Link>
            .
          </>
        ) : (
          <>
            No DEMO token matches this draft yet, so here is a sample token page to see what a token detail
            looks like:{" "}
            <Link href={tokenUrl(sample)}>
              {sample.name} ({sample.symbol})
            </Link>{" "}
            (sample, not your token).
          </>
        )}
      </p>
    </div>
  );
}
