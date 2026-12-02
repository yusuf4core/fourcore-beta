import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Bug, EyeOff, Square, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/fc/auth-store";
import { useDemo } from "@/lib/fc/store";
import { APP_VERSION } from "@/lib/fc/cloud";
import { recentConsoleErrors } from "@/lib/fc/console-errors";
import { submitIssueReport } from "@/lib/fc/beta.functions";
import { supabase } from "@/integrations/supabase/client";
import { F, Sheet } from "./ui";
import type { IssueReport } from "@/lib/fc/issue";

type Box = { x: number; y: number; w: number; h: number };
export function IssueReporter() {
  const user = useAuth((s) => s.user);
  const onboarded = useDemo((s) => s.onboarded);
  const submit = useServerFn(submitIssueReport);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [type, setType] = useState<IssueReport["issueType"]>("bug");
  const [highlight, setHighlight] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const [position, setPosition] = useState<{ edge: "left" | "right"; bottom: number }>({ edge: "right", bottom: 156 });
  const [metadata, setMetadata] = useState<Omit<IssueReport, "message" | "issueType" | "screenshotPath"> | null>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const boxStart = useRef<{ x: number; y: number } | null>(null);
  const preview = useRef<HTMLDivElement>(null);
  useEffect(() => { setHidden(sessionStorage.getItem("fc-hide-reporter") === "1"); }, []);
  useEffect(() => {
    const show = () => { sessionStorage.removeItem("fc-hide-reporter"); setHidden(false); void capture(); };
    window.addEventListener("fc-report-issue", show);
    return () => window.removeEventListener("fc-report-issue", show);
  }, []);

  const capture = async () => {
    setBusy(true); setBox(null); setHighlight(false); setImage(null);
    setMetadata({ route: location.pathname + location.search, theme: document.documentElement.dataset["theme"] ?? "light", appVersion: APP_VERSION,
      device: { browser: navigator.userAgent, platform: navigator.platform, width: innerWidth, height: innerHeight, pixelRatio: devicePixelRatio, language: navigator.language }, consoleErrors: recentConsoleErrors() });
    document.body.dataset["issueCapture"] = "true";
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const { toPng } = await import("html-to-image");
      const png = await toPng(document.body, { width: innerWidth, height: innerHeight, pixelRatio: 1, skipAutoScale: true,
        style: { margin: "0", transform: `translateY(-${scrollY}px)` },
        filter: (node) => !(node instanceof HTMLElement && node.hasAttribute("data-issue-exclude")) });
      setImage(png);
    } catch { toast.info("Screenshot unavailable. You can still send your report."); }
    finally { delete document.body.dataset["issueCapture"]; setBusy(false); setOpen(true); }
  };

  const send = async () => {
    if (!user || !metadata) return;
    setBusy(true);
    let path: string | null = null;
    try {
      if (image) {
        const img = new Image(); img.src = image; await img.decode();
        const canvas = document.createElement("canvas"); canvas.width = img.width; canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Could not prepare screenshot.");
        ctx.drawImage(img, 0, 0);
        if (box) { ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--fc-danger"); ctx.lineWidth = 4; ctx.strokeRect(box.x * img.width, box.y * img.height, box.w * img.width, box.h * img.height); }
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
        if (!blob) throw new Error("Could not prepare screenshot.");
        path = `${user.id}/${crypto.randomUUID()}.png`;
        const uploaded = await supabase.storage.from("feedback-screenshots").upload(path, blob, { contentType: "image/png" });
        if (uploaded.error) throw new Error("Could not upload screenshot. Remove it or try again.");
      }
      await submit({ data: { ...metadata, message, issueType: type, screenshotPath: path } });
      toast.success("Report sent. Thank you."); setOpen(false); setMessage(""); setImage(null);
    } catch (error) {
      if (path) await supabase.storage.from("feedback-screenshots").remove([path]);
      toast.error(error instanceof Error ? error.message : "Could not send your report.");
    } finally { setBusy(false); }
  };
  if (!user || !onboarded) return null;
  return <div className="fourcore-design fc-issue-host" data-issue-exclude>
    {!hidden && !open && <Button variant="ghost" className="fc-report-fab" title="Report an issue. Drag to move." aria-label="Report an issue" disabled={busy}
      style={{ [position.edge]: 12, bottom: position.bottom } as CSSProperties}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, moved: false }; }}
      onPointerMove={(e) => { const d = drag.current; if (!d) return; if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 8) d.moved = true; if (d.moved) setPosition({ edge: e.clientX < innerWidth / 2 ? "left" : "right", bottom: Math.max(90, Math.min(innerHeight - 60, innerHeight - e.clientY - 20)) }); }}
      onPointerUp={() => { const moved = drag.current?.moved; drag.current = null; if (!moved) void capture(); }}
      onClick={(e) => { if (e.detail === 0) void capture(); }}><Bug size={18} /></Button>}
    <Sheet open={open} onClose={() => setOpen(false)} title="Report an issue">
      <div className="fc-issue-form">
        {image && <><div ref={preview} className={`fc-issue-preview${highlight ? " marking" : ""}`} onTouchStart={(e) => e.stopPropagation()} onTouchMove={(e) => e.stopPropagation()}
          onPointerDown={(e) => { if (!highlight || !preview.current) return; e.currentTarget.setPointerCapture(e.pointerId); const r = preview.current.getBoundingClientRect(); boxStart.current = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; }}
          onPointerMove={(e) => { if (!boxStart.current || !preview.current) return; const r = preview.current.getBoundingClientRect(); const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)); const a = boxStart.current; setBox({ x: Math.min(x, a.x), y: Math.min(y, a.y), w: Math.abs(x - a.x), h: Math.abs(y - a.y) }); }}
          onPointerUp={() => { boxStart.current = null; setHighlight(false); }}>
          <img src={image} alt="Screenshot attached to your report" draggable={false} />
          {box && <span className="fc-issue-box" style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }} />}
        </div><div className="fc-issue-actions"><Button variant="outline" aria-pressed={highlight} onClick={() => setHighlight(!highlight)}><Square size={16} />Highlight</Button><Button variant="outline" onClick={() => { setImage(null); setBox(null); }}><Trash2 size={16} />Remove</Button></div></>}
        <label>Type<select aria-label="Issue type" value={type} onChange={(e) => setType(e.target.value as IssueReport["issueType"])}><option value="bug">Bug</option><option value="looks_wrong">Looks wrong</option><option value="idea">Idea</option><option value="other">Other</option></select></label>
        <label>What happened?<textarea aria-label="What happened?" rows={3} maxLength={4000} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
        <Button className="fc-btn" disabled={busy || message.trim().length < 3} onClick={() => void send()}>{busy ? "Sending…" : "Send report"}</Button>
        <Button variant="ghost" onClick={() => { setHidden(true); sessionStorage.setItem("fc-hide-reporter", "1"); setOpen(false); }}><EyeOff size={16} />Hide for this session</Button>
        <p style={F.sub}>Chat text is hidden in screenshots.</p>
      </div>
    </Sheet>
  </div>;
}