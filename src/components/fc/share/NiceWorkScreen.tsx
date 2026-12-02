import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { toBlob } from "html-to-image";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, firstNameFromUser } from "@/lib/fc/auth-store";
import { useDemo, userAge } from "@/lib/fc/store";
import type { WorkoutEntry } from "@/lib/fc/programmes";
import { buildShareStats, newShareId, shareText, shareUrl } from "@/lib/fc/share";
import { useTodayCores } from "../useTodayCores";
import { POST, STORY, ShareCard, type CardBg, type CardKind } from "./ShareCards";
import { F, SegmentedControl } from "../ui";

const KINDS: Array<{ id: CardKind; label: string }> = [
  { id: "summary", label: "Summary" },
  { id: "map", label: "Map" },
  { id: "compare", label: "Comparison" },
  { id: "cores", label: "4 Cores" },
];

export function NiceWorkScreen({ entry, xpEarned, prs, onDone, doneLabel = "Back to Your day", fromHistory = false }: { entry: WorkoutEntry; xpEarned?: number; prs?: string[]; onDone: () => void; doneLabel?: string; fromHistory?: boolean }) {
  const s = useDemo();
  const user = useAuth((st) => st.user);
  const cores = useTodayCores();
  const age = s.dob ? userAge(s.dob) : null;
  const under16 = age !== null && age < 16;
  const firstName = under16 ? null : (s.name?.split(" ")[0] || firstNameFromUser(user) || null);
  const stats = useMemo(() => buildShareStats(entry, s.profile.units), [entry, s.profile.units]);
  const [bg, setBg] = useState<CardBg>("brand");
  const [format, setFormat] = useState<"story" | "post">("story");
  const [index, setIndex] = useState(0);
  const [shareId, setShareId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const size = format === "story" ? STORY : POST;
  const previewW = 260;
  const scale = previewW / size.w;
  const refs = useRef<Array<HTMLDivElement | null>>([]);
  const scroller = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!user || under16) return;
    void supabase.from("workout_shares").select("id").eq("workout_ref", entry.id).eq("user_id", user.id).limit(1).then(({ data }) => {
      if (data?.[0]) setShareId(data[0].id);
    });
  }, [user, entry.id, under16]);

  const renderBlob = async (kindIndex = index, forceBg?: CardBg): Promise<Blob> => {
    const node = refs.current[kindIndex];
    if (!node) throw new Error("Card not ready");
    const blob = await toBlob(node, { width: size.w, height: size.h, pixelRatio: 1, cacheBust: true, ...(forceBg === "brand" ? { backgroundColor: "#5802ae" } : {}) });
    if (!blob) throw new Error("Could not draw the card");
    return blob;
  };

  const ensureShare = async (): Promise<string | null> => {
    if (under16 || !user) return null;
    if (shareId) return shareId;
    const id = newShareId();
    const blob = await renderBlob(0);
    const path = `${user.id}/${id}.png`;
    const up = await supabase.storage.from("share-cards").upload(path, blob, { contentType: "image/png", upsert: true });
    if (up.error) throw new Error("Could not save the card image");
    const { data: profile } = await supabase.from("profiles").select("invite_code").eq("id", user.id).single();
    const { error } = await supabase.from("workout_shares").insert({ id, user_id: user.id, workout_ref: entry.id, first_name: firstName ?? "A member", title: entry.title.slice(0, 80), kind: stats.kind, stats, image_path: path, invite_code: profile?.invite_code ?? null });
    if (error) throw new Error("Could not create the share link");
    setShareId(id);
    return id;
  };

  const withBusy = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try { await fn(); } catch (e) { toast.error(e instanceof Error ? e.message : "Sharing didn't work. Try again."); } finally { setBusy(false); }
  };

  const download = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `4core-${KINDS[index]?.id ?? "card"}-${format}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const share = (target: "instagram" | "whatsapp" | "messages" | "x" | "more") => withBusy(async () => {
    const [blob, id] = await Promise.all([renderBlob(), ensureShare().catch(() => null)]);
    const link = id ? shareUrl(id) : null;
    const text = shareText(stats, firstName, link);
    const file = new File([blob], "4core-workout.png", { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.share && nav.canShare?.({ files: [file] })) {
      try { await nav.share({ files: [file], text }); } catch { /* user closed the share sheet */ }
      return;
    }
    const enc = encodeURIComponent(text);
    if (target === "whatsapp") { window.open(`https://wa.me/?text=${enc}`, "_blank", "noopener"); return; }
    if (target === "messages") { window.location.href = `sms:?&body=${enc}`; return; }
    if (target === "x") { window.open(`https://twitter.com/intent/tweet?text=${enc}`, "_blank", "noopener"); return; }
    download(blob);
    toast.success(target === "instagram" ? "Card saved. Open Instagram and add it to your story." : "Card saved to your downloads.");
  });

  const copyLink = () => withBusy(async () => {
    const id = await ensureShare();
    if (!id) return;
    await navigator.clipboard.writeText(shareUrl(id));
    toast.success("Link copied.");
  });
  const copyText = () => withBusy(async () => {
    const id = under16 ? null : await ensureShare().catch(() => null);
    await navigator.clipboard.writeText(shareText(stats, firstName, id ? shareUrl(id) : null));
    toast.success("Text copied.");
  });

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    setIndex(Math.max(0, Math.min(KINDS.length - 1, Math.round(el.scrollLeft / (previewW + 16)))));
  };

  const btn = { minHeight: 48, borderRadius: 12, border: "1px solid #333333", background: "#151515", color: "#ffffff", fontSize: 14, fontWeight: 600, padding: "0 10px" } as const;

  return (
    <div className="fourcore-design fc-page fc-force-dark" style={{ background: "#0a0a0a", color: "#ffffff", minHeight: "100dvh", padding: "max(20px, env(safe-area-inset-top)) 16px 32px" }}>
      <div style={{ maxWidth: 520, margin: "0 auto", display: "flex", flexDirection: "column", gap: 18 }}>
        <h1 style={{ ...F.title, fontSize: "clamp(34px, 9vw, 46px)", margin: 0 }}>Nice work.</h1>
        {!fromHistory && (
          <p style={{ margin: 0, fontSize: 16, color: "#d8d8d8" }}>
            Performance core closed{xpEarned ? ` · +${xpEarned} XP` : ""}.
          </p>
        )}
        {prs && prs.length > 0 && (
          <div style={{ background: "rgba(88,2,174,0.28)", borderRadius: 14, padding: 14 }}>
            <div style={{ ...F.label, color: "#e5d4ff" }}>New personal best</div>
            {prs.map((pr) => <div key={pr} style={{ fontWeight: 700, fontSize: 16, marginTop: 4 }}>{pr}</div>)}
          </div>
        )}

        <div ref={scroller} onScroll={onScroll} aria-label="Share cards" style={{ display: "flex", gap: 16, overflowX: "auto", scrollSnapType: "x mandatory", paddingBottom: 4, margin: "0 -16px", paddingLeft: "calc(50% - 130px)", paddingRight: "calc(50% - 130px)" }}>
          {KINDS.map((k, i) => (
            <div key={k.id} aria-label={`${k.label} card`} style={{ flex: "0 0 auto", width: previewW, height: size.h * scale, scrollSnapAlign: "center", borderRadius: 16, overflow: "hidden", background: bg === "transparent" ? "repeating-conic-gradient(#2a2a2a 0% 25%, #1a1a1a 0% 50%) 50% / 24px 24px" : "transparent" }}>
              <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: size.w, height: size.h }}>
                <div ref={(el) => { refs.current[i] = el; }} style={{ width: size.w, height: size.h }}>
                  <ShareCard kind={k.id} bg={bg} size={size} stats={stats} entry={entry} firstName={firstName} cores={cores} streak={s.game.streakDays} />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 8 }} aria-hidden="true">
          {KINDS.map((k, i) => <span key={k.id} style={{ width: 8, height: 8, borderRadius: 999, background: i === index ? "#ffffff" : "#555555" }} />)}
        </div>

        <div className="fc-inline-seg" style={{ display: "grid", gap: 10 }}>
          <SegmentedControl ariaLabel="Background" value={bg} onChange={setBg} options={[{ id: "brand", label: "Brand" }, { id: "light", label: "Light" }, { id: "transparent", label: "Transparent" }]} />
          <SegmentedControl ariaLabel="Size" value={format} onChange={setFormat} options={[{ id: "story", label: "Story 9:16" }, { id: "post", label: "Post 4:5" }]} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
          <button type="button" style={btn} disabled={busy} onClick={() => void share("instagram")}>Instagram Stories</button>
          <button type="button" style={btn} disabled={busy} onClick={() => void share("whatsapp")}>WhatsApp</button>
          <button type="button" style={btn} disabled={busy} onClick={() => void share("messages")}>Messages</button>
          <button type="button" style={btn} disabled={busy} onClick={() => void share("x")}>X</button>
          <button type="button" style={btn} disabled={busy} onClick={() => void share("more")}>More</button>
          {!under16 && <button type="button" style={btn} disabled={busy} onClick={() => void copyLink()}>Copy link</button>}
          <button type="button" style={btn} disabled={busy} onClick={() => void copyText()}>Copy text</button>
        </div>
        {under16 && <p style={{ margin: 0, fontSize: 14, color: "#bdbdbd" }}>Under 16s share the image only, without your name or a public link.</p>}
        {busy && <p role="status" style={{ margin: 0, fontSize: 14, color: "#bdbdbd" }}>Preparing your card…</p>}

        <button type="button" className="fc-btn" onClick={onDone}>{doneLabel}</button>
      </div>
    </div>
  );
}
