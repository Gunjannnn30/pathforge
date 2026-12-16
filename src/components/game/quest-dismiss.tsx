"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function QuestDismiss({ questId }: { questId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function dismiss() {
    setBusy(true);
    try {
      await fetch(`/api/game/quests/${questId}/dismiss`, { method: "POST" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={dismiss}
      disabled={busy}
      className="text-[10.5px] text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline disabled:opacity-50"
    >
      {busy ? "Dismissing…" : "Dismiss"}
    </button>
  );
}
