import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ComingSoonInfo, DisabledFeatureRow } from "./ComingSoon";
import { F, Sheet } from "./ui";

export function AddFriendsSheet({ open, onClose, inviteCode, friendCode, onChanged }: { open: boolean; onClose: () => void; inviteCode: string; friendCode: string; onChanged: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const inviteUrl = `${window.location.origin}/invite/${inviteCode}`;

  const shareInvite = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Join me on 4Core", text: "Add me as a friend on 4Core.", url: inviteUrl });
      else {
        await navigator.clipboard.writeText(inviteUrl);
        toast.success("Invite link copied");
      }
    } catch {
      // The person closed their share sheet.
    }
  };

  const request = async () => {
    if (!code.trim()) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("request_friend", { _code: code.trim() });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    const result = data?.[0];
    if (!result?.ok) {
      toast.error(result?.message ?? "Could not add that friend");
      return;
    }
    toast.success(result.message);
    setCode("");
    onChanged();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Add friends">
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <section style={{ padding: 14, borderRadius: 12, background: "var(--fc-surface-2)" }}><span style={{ fontSize: 14, fontWeight: 600 }}>Your friend code</span><div style={{ ...F.num, fontSize: 30, letterSpacing: 2, marginTop: 4 }}>{friendCode}</div><p style={{ ...F.sub, margin: "4px 0 0" }}>Share this code or your personal link. Requests stay pending until accepted.</p></section>
        <button type="button" className="fc-btn" onClick={() => void shareInvite()}>Share my invite link</button>
        <form onSubmit={(event) => { event.preventDefault(); void request(); }} style={{ display: "flex", flexDirection: "column", gap: 8 }}><label style={{ fontSize: 14, fontWeight: 600 }}>Add with a friend code</label><div style={{ display: "flex", gap: 8 }}><input aria-label="Friend code" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="ABC12345" style={{ flex: 1, minWidth: 0, height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 12px", fontSize: 16 }} /><button className="fc-btn" disabled={busy || !code.trim()}>{busy ? "Adding…" : "Add"}</button></div></form>
        <DisabledFeatureRow title="Find friends from contacts" detail="Match people you know without uploading your contact list." action={<ComingSoonInfo title="Find friends from contacts" detail="Choose which contacts to find and invite, with privacy controls built in." />} />
      </div>
    </Sheet>
  );
}
