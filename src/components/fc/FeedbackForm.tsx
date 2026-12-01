import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/fc/auth-store";
import { APP_VERSION } from "@/lib/fc/cloud";
import { F } from "./ui";

export function FeedbackForm({ onSent }: { onSent?: () => void }) {
  const user = useAuth((state) => state.user);
  const [message, setMessage] = useState("");
  const [screen, setScreen] = useState(window.location.pathname);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!user || message.trim().length < 3) {
      setError("Write a little more so we can understand your feedback.");
      return;
    }
    setBusy(true);
    setError("");
    let screenshotPath: string | null = null;
    if (file) {
      screenshotPath = `${user.id}/${crypto.randomUUID()}.${file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg"}`;
      const { error: uploadError } = await supabase.storage.from("feedback-screenshots").upload(screenshotPath, file, { contentType: file.type });
      if (uploadError) {
        setError(uploadError.message);
        setBusy(false);
        return;
      }
    }
    const { error: insertError } = await supabase.from("feedback").insert({ user_id: user.id, screen_name: screen, app_version: APP_VERSION, message: message.trim(), screenshot_path: screenshotPath });
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setMessage("");
    setFile(null);
    toast.success("Feedback sent. Thank you.");
    onSent?.();
  };

  return (
    <form onSubmit={(event) => void submit(event)} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <label style={{ display: "flex", flexDirection: "column", gap: 5 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Screen</span><input value={screen} onChange={(event) => setScreen(event.target.value)} style={{ minHeight: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 12px", fontSize: 16 }} /></label>
      <label style={{ display: "flex", flexDirection: "column", gap: 5 }}><span style={{ fontSize: 14, fontWeight: 600 }}>What do you think?</span><textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={5} placeholder="Tell us what worked, felt confusing or broke." style={{ borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: 12, fontSize: 16, fontFamily: "inherit", resize: "vertical" }} /></label>
      <label style={{ display: "flex", flexDirection: "column", gap: 5 }}><span style={{ fontSize: 14, fontWeight: 600 }}>Optional screenshot</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setFile(event.target.files?.[0] ?? null)} style={{ ...F.sub }} /></label>
      {error && <p role="alert" style={{ ...F.sub, color: "var(--fc-danger)", margin: 0 }}>{error}</p>}
      <button className="fc-btn" type="submit" disabled={busy || !message.trim()}>{busy ? "Sending…" : "Send feedback"}</button>
    </form>
  );
}
