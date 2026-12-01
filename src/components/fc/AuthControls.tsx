import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { F } from "./ui";
import { ComingSoonInfo } from "./ComingSoon";

export function GoogleButton({ disabled, onStart, onError }: { disabled?: boolean; onStart?: () => void; onError?: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  const signIn = async () => {
    setBusy(true);
    onStart?.();
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) {
      const message = result.error.message || "Google sign-in could not start. Try again.";
      onError?.(message);
      toast.error(message);
      setBusy(false);
      return;
    }
    if (!result.redirected) setBusy(false);
  };
  return (
    <button
      type="button"
      disabled={disabled || busy}
      onClick={() => void signIn()}
      style={{ minHeight: 52, width: "100%", borderRadius: 12, border: "1px solid #747775", background: "#FFFFFF", color: "#1F1F1F", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 12px", fontFamily: "Geist, sans-serif", fontSize: 14, lineHeight: "20px", fontWeight: 500, gap: 10 }}
    >
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" style={{ flexShrink: 0 }}><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
      {busy ? "Opening Google…" : "Continue with Google"}
    </button>
  );
}

export function AppleComingSoonButton() {
  return (
    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
      <button type="button" className="fc-btn-secondary" disabled style={{ flex: 1, width: "100%", opacity: 0.55 }}>Continue with Apple</button>
      <ComingSoonInfo title="Sign in with Apple" detail="Use your Apple account to sign in without another password." platform="the iOS app" />
    </div>
  );
}

const inputStyle = {
  minHeight: 50,
  width: "100%",
  borderRadius: 10,
  border: "1px solid var(--fc-border-strong)",
  background: "var(--fc-input-bg)",
  color: "var(--fc-text)",
  padding: "0 14px",
  fontSize: 16,
} as const;

export function EmailAuthForm({
  mode,
  disabled,
  firstName,
  onSignedUp,
  onSignedIn,
}: {
  mode: "sign-in" | "sign-up";
  disabled?: boolean;
  firstName?: string;
  onSignedUp?: (email: string) => void;
  onSignedIn?: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!email.trim() || password.length < 8) {
      setError("Enter your email and a password of at least 8 characters.");
      return;
    }
    setBusy(true);
    if (mode === "sign-up") {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/onboarding`,
          data: { given_name: firstName?.trim() || email.split("@")[0] || "Member" },
        },
      });
      setBusy(false);
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      if (data.session) {
        onSignedIn?.();
      } else {
        onSignedUp?.(email.trim());
        toast.success("Check your email to confirm your account");
      }
      return;
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    onSignedIn?.();
  };

  const resetPassword = async () => {
    if (!email.trim()) {
      setError("Enter your email first.");
      return;
    }
    setBusy(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setResetSent(true);
  };

  return (
    <form onSubmit={(event) => void submit(event)} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>Email</span>
        <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} style={inputStyle} required />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>Password</span>
        <input type="password" autoComplete={mode === "sign-up" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} style={inputStyle} minLength={8} required />
      </label>
      {error && <p role="alert" style={{ ...F.sub, color: "var(--fc-danger)", margin: 0 }}>{error}</p>}
      {resetSent && <p style={{ ...F.sub, margin: 0 }}>Reset link sent. Check your email.</p>}
      <button type="submit" className="fc-btn" disabled={disabled || busy} style={{ width: "100%" }}>{busy ? "Please wait…" : mode === "sign-up" ? "Create my account" : "Sign in"}</button>
      {mode === "sign-in" && <button type="button" onClick={() => void resetPassword()} style={{ minHeight: 44, border: 0, background: "transparent", color: "var(--fc-text-muted)", fontSize: 14, fontWeight: 600 }}>Forgot password?</button>}
      {mode === "sign-up" && <p style={{ ...F.sub, margin: "2px 0 0", textAlign: "center" }}>By continuing you agree to our <Link to="/terms" style={{ color: "var(--fc-accent-text)" }}>terms</Link> and <Link to="/privacy" style={{ color: "var(--fc-accent-text)" }}>privacy notice</Link>.</p>}
    </form>
  );
}
