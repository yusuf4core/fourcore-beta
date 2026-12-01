import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FourMark } from "@/components/fc/Brand";
import { F } from "@/components/fc/ui";
import { pageHead } from "@/lib/fc/head";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: pageHead("Reset password", "Choose a new password for your 4Core account."),
  component: ResetPassword,
});

function ResetPassword() {
  const nav = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("type") === "recovery") {
      setReady(true);
      return;
    }
    void supabase.auth.getSession().then(({ data }) => setReady(Boolean(data.session)));
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    toast.success("Password updated");
    void nav({ to: "/today", replace: true });
  };

  return (
    <div className="fourcore-design" style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 20, background: "var(--fc-bg)", color: "var(--fc-text)" }}>
      <form onSubmit={(event) => void submit(event)} style={{ width: "100%", maxWidth: 420, display: "flex", flexDirection: "column", gap: 16 }}>
        <FourMark size={56} color="var(--fc-text)" />
        <h1 style={{ ...F.title, fontSize: 32, margin: 0 }}>Choose a new password</h1>
        {!ready ? <p style={F.body}>Open the latest reset link from your email to continue.</p> : <>
          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={{ fontSize: 14, fontWeight: 600 }}>New password</span><input type="password" autoComplete="new-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} style={{ minHeight: 52, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 14px", fontSize: 16 }} /></label>
          {error && <p role="alert" style={{ ...F.sub, color: "var(--fc-danger)", margin: 0 }}>{error}</p>}
          <button className="fc-btn" disabled={busy} type="submit">{busy ? "Saving…" : "Save new password"}</button>
        </>}
      </form>
    </div>
  );
}
