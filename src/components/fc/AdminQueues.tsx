import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getBetaEmailSetting, setBetaEmailSetting, getModerationQueue, moderateAction, updateFeedbackStatus, getScreenshotUrl } from "@/lib/fc/beta.functions";
import type { getAdminOverview } from "@/lib/fc/account.functions";
import { F, ToggleRow } from "./ui";

type Overview = Extract<Awaited<ReturnType<typeof getAdminOverview>>, { allowed: true }>;
type Item = Overview["feedback"][number];
const STATUSES = [{ id: "new", label: "New" }, { id: "looking", label: "Looking" }, { id: "fixed", label: "Fixed" }, { id: "wont_fix", label: "Won't fix" }] as const;
type Status = typeof STATUSES[number]["id"];

function IssueItem({ item, refresh }: { item: Item; refresh: () => void }) {
  const update = useServerFn(updateFeedbackStatus);
  const screenshot = useServerFn(getScreenshotUrl);
  const [status, setStatus] = useState<Status>(STATUSES.find((s) => s.id === item.status)?.id ?? "new");
  const [reply, setReply] = useState(item.admin_reply ?? "");
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => { setBusy(true); try { await update({ data: { id: item.id, status, ...(reply.trim() && reply !== item.admin_reply ? { reply: reply.trim() } : {}) } }); toast.success("Report updated"); refresh(); } catch { toast.error("Could not update report"); } finally { setBusy(false); } };
  return <article className="fc-admin-item">
    <strong>{item.profiles?.display_name ?? "Member"} · {item.issue_type?.replace("_", " ") ?? "Feedback"}</strong>
    <p style={F.body}>{item.message}</p>
    <span style={F.sub}>{item.route ?? item.screen_name} · {item.theme ?? ""} · {new Date(item.created_at).toLocaleString("en-GB")}</span>
    {item.screenshot_path && <Button variant="outline" onClick={() => void screenshot({ data: { path: item.screenshot_path ?? "" } }).then((r) => setUrl(r.url)).catch(() => toast.error("Screenshot unavailable"))}>View screenshot</Button>}
    {url && <a href={url} target="_blank" rel="noreferrer"><img src={url} alt="Issue screenshot" style={{ maxHeight: 300, maxWidth: "100%" }} /></a>}
    <details><summary>Device and errors</summary><pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: 13 }}>{JSON.stringify({ device: item.device, errors: item.console_errors, version: item.app_version }, null, 2)}</pre></details>
    <label>Status<select aria-label="Report status" className="fc-admin-field" value={status} onChange={(e) => setStatus(e.target.value as Status)}>{STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
    <label>Reply<textarea aria-label="Reply to member" className="fc-admin-field" maxLength={2000} rows={2} value={reply} onChange={(e) => setReply(e.target.value)} /></label>
    <Button className="fc-btn" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save and reply"}</Button>
  </article>;
}

export function AdminQueues({ feedback, refresh }: { feedback: Item[]; refresh: () => void }) {
  const load = useServerFn(getModerationQueue);
  const action = useServerFn(moderateAction);
  const loadEmail = useServerFn(getBetaEmailSetting);
  const setEmail = useServerFn(setBetaEmailSetting);
  const [queue, setQueue] = useState<Awaited<ReturnType<typeof getModerationQueue>> | null>(null);
  const [emailRequested, setEmailRequested] = useState(false);
  const [error, setError] = useState("");
  const reload = () => void load().then(setQueue).catch(() => setError("Could not load moderation reports."));
  useEffect(() => { reload(); void loadEmail().then((s) => setEmailRequested(s.requested)); }, []);
  const moderate = async (target: "report" | "flag", id: string, which: "dismiss" | "delete_message" | "suspend_user") => {
    try { await action({ data: { target, id, action: which, messageId: null, userId: null } }); toast.success("Moderation saved"); reload(); } catch { toast.error("Could not save moderation"); }
  };
  const actions = (target: "report" | "flag", id: string, hasMessage: boolean) => <div className="fc-admin-actions"><Button variant="outline" onClick={() => void moderate(target, id, "dismiss")}>Dismiss</Button>{hasMessage && <Button variant="outline" onClick={() => void moderate(target, id, "delete_message")}>Delete message</Button>}<Button variant="destructive" onClick={() => { if (confirm("Suspend this person's messaging?")) void moderate(target, id, "suspend_user"); }}>Suspend user</Button></div>;
  return <div className="fc-admin-stack">
    <section><h2 style={F.title}>Issue reports</h2>{feedback.length ? feedback.map((item) => <IssueItem key={item.id} item={item} refresh={refresh} />) : <p style={F.sub}>No reports yet.</p>}</section>
    <section><h2 style={F.title}>Reported messages</h2>{error && <p role="alert">{error}</p>}{queue?.reports.map((r) => <article className="fc-admin-item" key={r.id}><strong>{r.reason}</strong><span style={F.sub}>{r.message ? queue.names[r.message.sender_id] ?? "Member" : "Message removed"} · {r.message?.chat_id ?? "Chat"}</span><p style={F.body}>{r.message?.deleted_at ? "Message removed" : r.message?.body}</p>{r.context.length > 0 && <details><summary>Reported context</summary>{r.context.map((m, i) => <p key={i}>{m.sender}: {m.body}</p>)}</details>}{actions("report", r.id, Boolean(r.message))}</article>)}{queue?.reports.length === 0 && <p style={F.sub}>No reported messages.</p>}</section>
    <section><h2 style={F.title}>Safety flags</h2>{queue?.flags.map((f) => <article className="fc-admin-item" key={f.id}><strong>{f.category.replace("_", " ")} · {queue.names[f.sender_id] ?? "Member"}</strong><span style={F.sub}>{f.chat_id} · {new Date(f.created_at).toLocaleString("en-GB")}</span><p style={F.body}>{f.body}</p>{actions("flag", f.id, Boolean(f.message_id))}</article>)}{queue?.flags.length === 0 && <p style={F.sub}>No safety flags.</p>}</section>
    <section><h2 style={F.title}>Email alerts</h2><ToggleRow title="Email alerts when ready" desc="Saved preference. Emails are paused until an email domain is set up." on={emailRequested} onChange={(requested) => void setEmail({ data: { requested } }).then(() => setEmailRequested(requested)).catch(() => toast.error("Could not save preference"))} /><p style={F.sub}>TODO: Set up a verified sender in Emails, then connect issue alerts. In-app alerts are active.</p></section>
  </div>;
}