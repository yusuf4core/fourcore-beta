import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { Crown, Users, Pencil, UserMinus, LogOut, Link as LinkIcon, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, F, EmptyState } from "./ui";
import {
  createGroup,
  loadGroups,
  manageGroup,
  respondGroupInvite,
  type Group,
} from "@/lib/fc/groups.functions";
import { openSquadChat } from "@/lib/fc/chat-cloud";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/fc/auth-store";
import type { SocialPerson } from "@/lib/fc/social";
import "@/designs/groups.css";

const colours = ["purple", "green", "blue", "red"] as const;
export function GroupsPanel({ friends }: { friends: SocialPerson[] }) {
  const userId = useAuth((s) => s.user?.id);
  const load = useServerFn(loadGroups),
    create = useServerFn(createGroup),
    manage = useServerFn(manageGroup),
    respond = useServerFn(respondGroupInvite);
  const nav = useNavigate();
  const [groups, setGroups] = useState<Group[]>([]),
    [invites, setInvites] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState<"create" | "edit" | "invite" | "leave" | null>(null),
    [selected, setSelected] = useState<Group | null>(null);
  const [name, setName] = useState(""),
    [description, setDescription] = useState(""),
    [colour, setColour] = useState<(typeof colours)[number]>("purple");
  const [code, setCode] = useState(""),
    [friendCode, setFriendCode] = useState("");
  const refresh = async () => {
    const d = await load();
    setGroups(d.groups);
    setInvites(d.invites);
    setLoading(false);
  };
  useEffect(() => {
    void refresh().catch(() => {
      setLoading(false);
      toast.error("Could not load Groups. Try again.");
    });
    const onFocus = () => {
      void refresh().catch(() => undefined);
    };
    window.addEventListener("focus", onFocus);
    const poll = window.setInterval(() => {
      if (document.visibilityState === "visible") onFocus();
    }, 30000);
    return () => {
      window.clearInterval(poll);
      window.removeEventListener("focus", onFocus);
    };
  }, [userId]);
  const act = async (fn: () => Promise<unknown>, close = true) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      await refresh();
      if (close) setSheet(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update this group.");
    } finally {
      setBusy(false);
    }
  };
  const open = (type: typeof sheet, g: Group | null = null) => {
    setSelected(g);
    setName(g?.name ?? "");
    setDescription(g?.description ?? "");
    setColour(colours.find((c) => c === g?.colour) ?? "purple");
    setFriendCode("");
    setSheet(type);
  };
  const inviteLink = async (g: Group) => {
    const url = `${window.location.origin}/invite/${g.inviteCode}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `Join ${g.name} on 4Core`, url });
      } catch {}
    } else {
      await navigator.clipboard.writeText(url);
      toast.success("Group invite copied");
    }
  };
  return (
    <div className="fc-groups">
      <div className="fc-group-head">
        <h2 className="fc-group-grow">Groups</h2>
        <Button className="fc-btn" onClick={() => open("create")}>
          <Plus size={18} />
          Create group
        </Button>
      </div>
      {invites.map((i) => (
        <section key={i.id} className="fc-group-band">
          <strong>Join {i.name}?</strong>
          <div className="fc-group-actions">
            <Button
              className="fc-btn"
              disabled={busy}
              onClick={() => void act(() => respond({ data: { id: i.id, accept: true } }))}
            >
              Accept
            </Button>
            <Button
              variant="outline"
              className="fc-btn-secondary"
              disabled={busy}
              onClick={() => void act(() => respond({ data: { id: i.id, accept: false } }))}
            >
              Decline
            </Button>
          </div>
        </section>
      ))}
      <form
        className="fc-group-form"
        onSubmit={(e) => {
          e.preventDefault();
          void act(async () => {
            const r = await supabase.rpc("join_squad", { _code: code });
            if (r.error) throw new Error(r.error.message);
            if (!r.data?.[0]?.ok)
              throw new Error(r.data?.[0]?.squad_name ?? "This invite is not available.");
            setCode("");
          });
        }}
      >
        <label>
          Group invite code
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={30}
            placeholder="Invite code"
          />
        </label>
        <Button variant="outline" className="fc-btn-secondary" disabled={busy || !code.trim()}>
          Join group
        </Button>
      </form>
      {loading && <p role="status">Loading Groups…</p>}
      {!loading && groups.length === 0 && (
        <EmptyState title="No Groups yet" message="Create one and invite your training friends." />
      )}
      {groups.map((g) => (
        <section key={g.id} className="fc-group-band">
          <div className="fc-group-head">
            <span className="fc-group-icon" data-colour={g.colour}>
              <Users size={24} />
            </span>
            <div className="fc-group-grow">
              <h2>{g.name}</h2>
              <p style={{ ...F.sub, margin: "4px 0 0" }}>{g.memberCount} of 20</p>
            </div>
            {g.ownerId === userId && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Edit ${g.name}`}
                title="Edit group"
                onClick={() => open("edit", g)}
              >
                <Pencil />
              </Button>
            )}
          </div>
          {g.description && <p style={{ ...F.body, margin: 0 }}>{g.description}</p>}
          {g.memberCount >= 20 && <p style={F.sub}>This group is full</p>}
          <div className="fc-group-actions">
            <Button
              variant="outline"
              className="fc-btn-secondary"
              onClick={() =>
                void act(async () => {
                  const chatId = await openSquadChat(g.id);
                  await nav({ to: "/chat/$chatId", params: { chatId } });
                }, false)
              }
            >
              Chat
            </Button>
            <Button
              variant="outline"
              className="fc-btn-secondary"
              disabled={g.memberCount >= 20}
              onClick={() => open("invite", g)}
            >
              Invite
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Leave group"
              aria-label={`Leave ${g.name}`}
              onClick={() => open("leave", g)}
            >
              <LogOut />
            </Button>
          </div>
          <p style={{ ...F.sub, margin: 0 }}>
            Next leader picked at{" "}
            {new Date(g.nextEnd).toLocaleTimeString("en-GB", {
              timeZone: "Europe/London",
              hour: "2-digit",
              minute: "2-digit",
            })}{" "}
            {new Date(g.nextEnd).toLocaleDateString("en-GB", {
              timeZone: "Europe/London",
              weekday: "long",
            })}
          </p>
          <div aria-label={`${g.name} leaderboard`}>
            {g.members.map((m, i) => (
              <div className="fc-group-row" key={m.id}>
                <span>{i + 1}</span>
                <span className="fc-group-grow">
                  <strong>
                    {m.name}
                    {m.id === userId ? " (You)" : ""}
                  </strong>
                  {m.id === g.leaderId && (
                    <span className="fc-leader-chip">
                      <Crown size={15} />
                      Group leader
                    </span>
                  )}
                </span>
                <strong>{m.xp} XP</strong>
                {g.ownerId === userId && m.id !== userId && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${m.name}`}
                    title="Remove member"
                    onClick={() => {
                      if (window.confirm(`Remove ${m.name} from ${g.name}?`))
                        void act(
                          () =>
                            manage({ data: { groupId: g.id, action: "remove", personId: m.id } }),
                          false,
                        );
                    }}
                  >
                    <UserMinus />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
      <Sheet
        open={sheet === "create" || sheet === "edit"}
        onClose={() => setSheet(null)}
        title={sheet === "create" ? "Create a group" : "Edit group"}
      >
        <form
          className="fc-group-form"
          onSubmit={(e) => {
            e.preventDefault();
            void act(() =>
              sheet === "create"
                ? create({ data: { name, description, colour } })
                : manage({
                    data: {
                      groupId: selected?.id ?? "",
                      action: "edit",
                      name,
                      description,
                      colour,
                    },
                  }),
            );
          }}
        >
          <label>
            Name
            <input
              required
              minLength={2}
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Description (optional)
            <textarea
              maxLength={160}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <label>Icon colour</label>
          <div className="fc-group-swatches">
            {colours.map((c) => (
              <Button
                key={c}
                type="button"
                variant="ghost"
                aria-label={c}
                aria-pressed={colour === c}
                onClick={() => setColour(c)}
              >
                <span data-colour={c} />
              </Button>
            ))}
          </div>
          <Button className="fc-btn" disabled={busy || name.trim().length < 2}>
            {busy ? "Saving…" : sheet === "create" ? "Create group" : "Save changes"}
          </Button>
        </form>
      </Sheet>
      <Sheet
        open={sheet === "invite"}
        onClose={() => setSheet(null)}
        title={`Invite to ${selected?.name ?? "group"}`}
      >
        <div className="fc-group-form">
          <Button
            className="fc-btn"
            onClick={() => {
              if (selected) void inviteLink(selected);
            }}
          >
            <LinkIcon />
            Share invite link
          </Button>
          <label>
            Friend code
            <input
              value={friendCode}
              maxLength={30}
              onChange={(e) => setFriendCode(e.target.value)}
            />
          </label>
          <Button
            variant="outline"
            className="fc-btn-secondary"
            disabled={busy || !friendCode.trim()}
            onClick={() => {
              if (selected)
                void act(() =>
                  manage({ data: { groupId: selected.id, action: "invite", friendCode } }),
                );
            }}
          >
            Send invite
          </Button>
          {friends.map((f) => (
            <div className="fc-group-row" key={f.id}>
              <span className="fc-group-grow">{f.name}</span>
              <Button
                variant="outline"
                disabled={busy || Boolean(selected?.members.some((m) => m.id === f.id))}
                onClick={() => {
                  if (selected)
                    void act(() =>
                      manage({ data: { groupId: selected.id, action: "invite", personId: f.id } }),
                    );
                }}
              >
                Invite
              </Button>
            </div>
          ))}
        </div>
      </Sheet>
      <Sheet
        open={sheet === "leave"}
        onClose={() => setSheet(null)}
        title={`Leave ${selected?.name ?? "group"}?`}
      >
        <p style={F.body}>
          {selected?.memberCount === 1
            ? "The group will be deleted."
            : selected?.ownerId === userId
              ? "Ownership passes to the longest-standing member."
              : "You can rejoin with an invite."}
        </p>
        <Button
          className="fc-btn"
          disabled={busy}
          onClick={() => {
            if (selected)
              void act(() => manage({ data: { groupId: selected.id, action: "leave" } }));
          }}
        >
          Leave group
        </Button>
        <Button variant="outline" className="fc-btn-secondary" onClick={() => setSheet(null)}>
          Stay
        </Button>
      </Sheet>
    </div>
  );
}
