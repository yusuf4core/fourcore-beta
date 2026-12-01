import { useState } from "react";
import { toast } from "sonner";
import { Chip, F, Sheet } from "./ui";
import { DEMO_CONTACTS, DEMO_DIRECTORY } from "@/lib/fc/social";
import { useDemo } from "@/lib/fc/store";

type Tab = "menu" | "contacts" | "search" | "qr" | "link";
type ContactsStep = "explainer" | "permission" | "matched";

export function AddFriendsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useDemo();
  const [tab, setTab] = useState<Tab>("menu");
  const [contactsStep, setContactsStep] = useState<ContactsStep>("explainer");
  const [query, setQuery] = useState("");
  const [invitedIds, setInvitedIds] = useState<string[]>([]);

  const friendIds = new Set(s.social.friends.map((f) => f.id));
  const pendingIds = new Set(s.social.requests.map((r) => r.person.id));
  const blocked = new Set(s.social.blockedIds);
  const inviteUrl = `https://app.4corefuel.com/invite/${s.social.handle.replace("@", "")}`;

  const resetAndClose = () => {
    setTab("menu");
    setContactsStep("explainer");
    setQuery("");
    onClose();
  };

  const shareInvite = async (name?: string) => {
    const text = `Join me on 4Core (${s.social.handle}): ${inviteUrl}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Join me on 4Core", text, url: inviteUrl });
        toast.success(name ? `Invite ready for ${name}` : "Invite shared");
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(inviteUrl);
        toast.success(name ? `Invite link copied for ${name}` : "Invite link copied");
      } else {
        toast.success("Invite link ready");
      }
    } catch {
      // User dismissed share sheet.
    }
  };

  const results = DEMO_DIRECTORY.filter((p) => {
    if (blocked.has(p.id)) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.handle.toLowerCase().includes(q);
  });

  return (
    <Sheet open={open} onClose={resetAndClose} title="Add friends">
      {tab !== "menu" && (
        <button type="button" className="fc-btn-secondary" style={{ alignSelf: "flex-start", height: 48, padding: "0 14px" }} onClick={() => setTab("menu")}>
          Back
        </button>
      )}

      {tab === "menu" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[
            { id: "contacts" as const, title: "Contacts", desc: "Match phone numbers privately" },
            { id: "search" as const, title: "Search username", desc: "Find friends by handle or name" },
            { id: "qr" as const, title: "My QR code", desc: `Scan ${s.social.handle} in person` },
            { id: "link" as const, title: "Share invite link", desc: "Send your personal invite link" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                if (item.id === "contacts") setContactsStep("explainer");
              }}
              style={{
                width: "100%",
                minHeight: 56,
                padding: "12px 14px",
                borderRadius: 12,
                border: "1px solid var(--fc-border)",
                background: "var(--fc-surface-2)",
                color: "var(--fc-text)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                textAlign: "left",
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{item.title}</div>
                <div style={F.sub}>{item.desc}</div>
              </div>
              <span aria-hidden style={{ fontSize: 20, color: "var(--fc-text-muted)" }}>›</span>
            </button>
          ))}
        </div>
      )}

      {tab === "contacts" && contactsStep === "explainer" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h3 style={{ ...F.title, fontSize: 22, margin: 0 }}>Find friends from Contacts</h3>
          <p style={{ ...F.body, margin: 0 }}>
            We match numbers on your phone, privately. Nothing is stored for people who are not on 4Core. You choose who to invite.
          </p>
          <button type="button" className="fc-btn" onClick={() => setContactsStep("permission")}>Continue</button>
        </div>
      )}

      {tab === "contacts" && contactsStep === "permission" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: 16, borderRadius: 12, border: "1px solid var(--fc-border-strong)", background: "var(--fc-surface-2)" }}>
          <div style={{ fontWeight: 700, fontSize: 17 }}>Allow 4Core to access Contacts?</div>
          <p style={{ ...F.sub, margin: 0 }}>
            Simulated permission prompt for the demo. Nothing is ever sent automatically.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <button type="button" className="fc-btn-secondary" onClick={() => setContactsStep("explainer")}>Don't allow</button>
            <button type="button" className="fc-btn" onClick={() => setContactsStep("matched")}>Allow</button>
          </div>
        </div>
      )}

      {tab === "contacts" && contactsStep === "matched" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={F.label}>On 4Core</div>
          {DEMO_CONTACTS.filter((c) => c.on4Core && c.person).map((c) => {
            const p = c.person!;
            const isFriend = friendIds.has(p.id);
            const isPending = pendingIds.has(p.id);
            return (
              <div key={c.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "10px 0", borderTop: "1px solid var(--fc-border)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                  <span style={{ width: 40, height: 40, borderRadius: 999, background: "var(--fc-surface-2)", display: "inline-flex", alignItems: "center", justifyContent: "center", ...F.data, fontWeight: 700 }}>{c.initials}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{c.name}</div>
                    <div style={F.sub}>{p.handle}</div>
                  </div>
                </div>
                {isFriend ? (
                  <Chip color="#5802ae">Friends</Chip>
                ) : isPending ? (
                  <Chip color="#4a4a4a">Sent</Chip>
                ) : (
                  <button
                    type="button"
                    className="fc-btn"
                    style={{ height: 48, padding: "0 16px" }}
                    onClick={() => {
                      s.sendFriendRequest(p);
                      toast.success(`Request sent to ${p.name}`);
                    }}
                  >
                    Add
                  </button>
                )}
              </div>
            );
          })}
          <div style={{ ...F.label, marginTop: 6 }}>Invite to 4Core</div>
          {DEMO_CONTACTS.filter((c) => !c.on4Core).map((c) => {
            const invited = invitedIds.includes(c.id);
            return (
              <div key={c.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "10px 0", borderTop: "1px solid var(--fc-border)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                  <span style={{ width: 40, height: 40, borderRadius: 999, background: "var(--fc-surface-2)", display: "inline-flex", alignItems: "center", justifyContent: "center", ...F.data, fontWeight: 700 }}>{c.initials}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{c.name}</div>
                    <div style={F.sub}>{c.phoneMask}</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="fc-btn-secondary"
                  style={{ height: 48, padding: "0 16px" }}
                  onClick={() => {
                    setInvitedIds((prev) => (prev.includes(c.id) ? prev : [...prev, c.id]));
                    void shareInvite(c.name);
                  }}
                >
                  {invited ? "Shared" : "Invite"}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === "search" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input
            type="search"
            aria-label="Search username"
            placeholder="Search by @username or name"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ height: 48, borderRadius: 10, border: "1px solid var(--fc-border-strong)", background: "var(--fc-input-bg)", color: "var(--fc-text)", padding: "0 14px", fontSize: 16 }}
          />
          {results.map((p) => {
            const isFriend = friendIds.has(p.id);
            const isPending = pendingIds.has(p.id);
            return (
              <div key={p.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "10px 0", borderTop: "1px solid var(--fc-border)" }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{p.name}</div>
                  <div style={F.sub}>{p.handle} · Level {p.level}</div>
                </div>
                {isFriend ? (
                  <Chip color="#5802ae">Friends</Chip>
                ) : isPending ? (
                  <Chip color="#4a4a4a">Sent</Chip>
                ) : (
                  <button
                    type="button"
                    className="fc-btn"
                    style={{ height: 48, padding: "0 16px" }}
                    onClick={() => {
                      s.sendFriendRequest(p);
                      toast.success(`Request sent to ${p.name}`);
                    }}
                  >
                    Add
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === "qr" && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, textAlign: "center" }}>
          <div style={{ padding: 18, borderRadius: 16, background: "#ffffff", border: "1px solid var(--fc-border)" }}>
            <svg width={168} height={168} viewBox="0 0 21 21" role="img" aria-label={`QR code for ${s.social.handle}`}>
              <rect width={21} height={21} fill="#ffffff" />
              <path fill="#000000" d="M1 1h6v6H1zm1 1v4h4V2zm1 1h2v2H3zM14 1h6v6h-6zm1 1v4h4V2zm1 1h2v2h-2zM1 14h6v6H1zm1 1v4h4v-4zm1 1h2v2H3zM9 2h2v2H9zm0 4h1v3H9zm2 1h2v2h-2zm-3 3h3v2H8zm5 0h2v3h-2zm-4 4h2v2H9zm4 1h2v2h-2zm3-5h2v2h-2zm-1 4h4v2h-4zm1 3h2v2h-2zm-7 2h2v1H9z" />
              <rect x={8} y={8} width={5} height={5} rx={1} fill="#5802ae" />
            </svg>
          </div>
          <div style={{ fontWeight: 700, fontSize: 18 }}>{s.social.handle}</div>
          <p style={{ ...F.sub, margin: 0 }}>Show this code at the gym so friends can add you directly.</p>
          <button type="button" className="fc-btn" onClick={() => void shareInvite()}>Share my link</button>
        </div>
      )}

      {tab === "link" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <p style={{ ...F.body, margin: 0 }}>Share your invite link. When a friend joins, you earn 100 XP.</p>
          <div style={{ padding: 12, borderRadius: 10, background: "var(--fc-surface-2)", ...F.data, overflowWrap: "anywhere" }}>{inviteUrl}</div>
          <button type="button" className="fc-btn" onClick={() => void shareInvite()}>Share invite link</button>
        </div>
      )}
    </Sheet>
  );
}