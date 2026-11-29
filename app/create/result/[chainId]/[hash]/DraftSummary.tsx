"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { lsGet, LS_KEYS } from "@/lib/store";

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
        No saved draft was found in this browser. Start a new launch from <Link href="/create">Create</Link> to save a draft first.
      </div>
    );
  }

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
        Once the creation transaction confirms, the new token appears in the discovery scan and on your Creator page.
      </p>
    </div>
  );
}
