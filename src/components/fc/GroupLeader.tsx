import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Crown, Hexagon } from "lucide-react";
import { toBlob } from "html-to-image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/fc/auth-store";
import { useDemo } from "@/lib/fc/store";
import { BADGES } from "@/lib/fc/game";
import { loadLeaderAwards, markLeaderSeen, type LeaderAward } from "@/lib/fc/groups.functions";
import { createBadgeShare } from "@/lib/fc/group-share.functions";
import { badgeDates, badgeShareUrl, ordinal } from "@/lib/fc/group-share";
import { newShareId } from "@/lib/fc/share";
import { FourMark } from "./Brand";
import { F, Sheet, SegmentedControl } from "./ui";
import "@/designs/groups.css";
export function LeaderArtwork() {
  return (
    <div className="fc-leader-art" aria-label="Crown on a hexagon">
      <Hexagon className="fc-leader-hex" strokeWidth={1.3} />
      <Crown className="fc-leader-crown" strokeWidth={1.5} />
    </div>
  );
}
export function BadgeCard({
  award,
  firstName,
  format,
}: {
  award: LeaderAward;
  firstName: string;
  format: "story" | "post";
}) {
  return (
    <div className="fc-badge-export" data-format={format}>
      <LeaderArtwork />
      <h2>Group leader</h2>
      <p>{firstName} won the Group leader badge on 4Core</p>
      <p>
        <strong>{award.group_name}</strong>
        <br />
        {badgeDates(award.window_start, award.window_end)}
      </p>
      <p>{award.xp} XP</p>
      <div className="fc-badge-wordmark">
        <FourMark size={70} color="currentColor" />
        4Core
      </div>
    </div>
  );
}
function BadgeShare({ award, onDone }: { award: LeaderAward; onDone: () => void }) {
  const user = useAuth((s) => s.user),
    firstName = award.winner_first_name?.split(" ")[0] ?? "Member";
  const create = useServerFn(createBadgeShare);
  const [format, setFormat] = useState<"story" | "post">("story"),
    [busy, setBusy] = useState(false),
    [id, setId] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const pending = useRef<Promise<string> | null>(null);
  const render = async () => {
    if (!ref.current) throw new Error("Card not ready");
    const b = await toBlob(ref.current, {
      width: 1080,
      height: format === "story" ? 1920 : 1350,
      pixelRatio: 1,
    });
    if (!b) throw new Error("Could not draw this card.");
    return b;
  };
  const ensure = async () => {
    if (id) return id;
    if (pending.current) return pending.current;
    const work = async () => {
      if (!user) throw new Error("Sign in to share.");
      const shareId = newShareId(),
        path = `${user.id}/${shareId}.png`,
        b = await render();
      const up = await supabase.storage
        .from("share-cards")
        .upload(path, b, { contentType: "image/png", upsert: false });
      if (up.error) throw new Error("Could not save this card.");
      await create({ data: { id: shareId, awardId: award.id, imagePath: path } });
      setId(shareId);
      return shareId;
    };
    pending.current = work();
    try {
      return await pending.current;
    } finally {
      pending.current = null;
    }
  };
  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not share. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const share = async (target: string) => {
    const b = await render(),
      shareId = await ensure(),
      url = badgeShareUrl(shareId),
      text = `${firstName} won the Group leader badge on 4Core. ${award.group_name}. ${badgeDates(award.window_start, award.window_end)}. ${url}`;
    if (target === "Copy link") {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
      return;
    }
    const file = new File([b], "4core-group-leader.png", { type: "image/png" });
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text });
      } catch {}
      return;
    }
    const object = URL.createObjectURL(b),
      a = document.createElement("a");
    a.href = object;
    a.download = `4core-group-leader-${format}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(object), 2000);
    const encoded = encodeURIComponent(text);
    if (target === "WhatsApp") window.open(`https://wa.me/?text=${encoded}`, "_blank", "noopener");
    else if (target === "Messages") window.location.href = `sms:?&body=${encoded}`;
    else if (target === "X")
      window.open(`https://twitter.com/intent/tweet?text=${encoded}`, "_blank", "noopener");
    else toast.success("Card saved to your downloads.");
  };
  const height = format === "story" ? 1920 : 1350;
  return (
    <div className="fc-leader-screen fourcore-design">
      <div>
        <h1>Share your badge</h1>
        <div className="fc-badge-preview" style={{ height: (height * 230) / 1080 }}>
          <div
            style={{ transform: "scale(0.212962963)", transformOrigin: "top left", width: 1080 }}
          >
            <div ref={ref}>
              <BadgeCard award={award} firstName={firstName} format={format} />
            </div>
          </div>
        </div>
        <div className="fc-inline-seg">
          <SegmentedControl
            ariaLabel="Image size"
            value={format}
            onChange={setFormat}
            options={[
              { id: "story", label: "Story 9:16" },
              { id: "post", label: "Post 4:5" },
            ]}
          />
        </div>
        <div className="fc-badge-share-row">
          {["Instagram Stories", "WhatsApp", "Messages", "X", "More", "Copy link"].map((t) => (
            <Button
              key={t}
              variant="outline"
              className="fc-btn-secondary"
              disabled={busy}
              onClick={() => void run(() => share(t))}
            >
              {t}
            </Button>
          ))}
        </div>
        {busy && <p role="status">Preparing your card…</p>}
        <Button className="fc-btn" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}
export function LeaderCelebration() {
  const userId = useAuth((s) => s.user?.id),
    load = useServerFn(loadLeaderAwards),
    seen = useServerFn(markLeaderSeen);
  const [queue, setQueue] = useState<LeaderAward[]>([]),
    [sharing, setSharing] = useState(false);
  useEffect(() => {
    let alive = true;
    const check = () => {
      void load()
        .then((a) => {
          if (alive) {
            setQueue(a.filter((x) => !x.seen_at).reverse());
            const state = useDemo.getState();
            const bonus = a.length * 25;
            const prior = state.game.groupLeaderBonusXp ?? 0;
            if (bonus !== prior)
              useDemo.setState({
                game: {
                  ...state.game,
                  xp: state.game.xp + bonus - prior,
                  groupLeaderBonusXp: bonus,
                },
              });
          }
        })
        .catch(() => undefined);
    };
    if (userId) check();
    window.addEventListener("focus", check);
    return () => {
      alive = false;
      window.removeEventListener("focus", check);
    };
  }, [userId]);
  const award = queue[0];
  useEffect(() => {
    if (!award) return;
    void seen({ data: { id: award.id } }).catch(() =>
      toast.error("Could not save this badge moment."),
    );
  }, [award?.id]);
  if (!award) return null;
  if (sharing) return <BadgeShare award={award} onDone={() => setSharing(false)} />;
  return (
    <div
      role="dialog"
      aria-label="Group leader badge"
      aria-modal="true"
      className="fourcore-design fc-leader-screen"
    >
      <div>
        <div className="fc-leader-confetti" aria-hidden>
          {Array.from({ length: 20 }, (_, i) => (
            <i key={i} style={{ "--n": i } as React.CSSProperties} />
          ))}
        </div>
        <LeaderArtwork />
        <h1>Group leader</h1>
        <p style={F.body}>You earned the most XP in {award.group_name} over the last 48 hours</p>
        <strong style={{ ...F.num, fontSize: 40 }}>{award.xp} XP</strong>
        <p style={F.body}>Your {ordinal(award.badge_number ?? 1)} Group leader badge</p>
        <span className="fc-badge-count">+25 XP</span>
        <Button className="fc-btn" onClick={() => setSharing(true)}>
          Share
        </Button>
        <Button
          variant="outline"
          className="fc-btn-secondary"
          onClick={() => setQueue((q) => q.slice(1))}
        >
          Done
        </Button>
      </div>
    </div>
  );
}
export function GroupBadges() {
  const userId = useAuth((s) => s.user?.id),
    gameBadges = useDemo((s) => s.game.badges),
    load = useServerFn(loadLeaderAwards);
  const [awards, setAwards] = useState<LeaderAward[]>([]),
    [counts, setCounts] = useState<
      Array<{ badge_key: string; label: string; award_count: number }>
    >([]),
    [open, setOpen] = useState(false),
    [selected, setSelected] = useState<LeaderAward | null>(null);
  useEffect(() => {
    if (!userId) return;
    void load()
      .then(setAwards)
      .catch(() => undefined);
    void supabase
      .from("user_badges")
      .select("badge_key,label,award_count")
      .eq("user_id", userId)
      .then(({ data }) => setCounts(data ?? []));
  }, [userId]);
  const other = counts.filter((b) => b.badge_key !== "group-leader"),
    keys = new Set(other.map((b) => b.badge_key));
  const all = [
    ...other,
    ...gameBadges
      .filter((k) => k !== "group-leader" && !keys.has(k))
      .map((k) => ({
        badge_key: k,
        label: BADGES.find((b) => b.id === k)?.name ?? "Badge",
        award_count: 1,
      })),
  ];
  return (
    <section className="fc-group-band" aria-label="Badges">
      <h2 style={{ ...F.title, fontSize: 22, margin: 0 }}>Badges</h2>
      <Button variant="ghost" className="fc-group-row" onClick={() => setOpen(true)}>
        <Crown />
        <span className="fc-group-grow">Group leader</span>
        <span className="fc-badge-count">x {awards.length}</span>
      </Button>
      {all.map((b) => (
        <div className="fc-group-row" key={b.badge_key}>
          <span className="fc-group-grow">{b.label}</span>
          <span className="fc-badge-count">x {b.award_count}</span>
        </div>
      ))}
      <Sheet open={open} onClose={() => setOpen(false)} title="Group leader">
        <LeaderArtwork />
        <p style={F.body}>
          {awards.length} Group leader {awards.length === 1 ? "badge" : "badges"}
        </p>
        {awards.length === 0 && <p style={F.sub}>No Group leader badges yet.</p>}
        {awards.map((a) => (
          <div className="fc-group-band" key={a.id}>
            <strong>{a.group_name}</strong>
            <span style={F.sub}>{badgeDates(a.window_start, a.window_end)}</span>
            <span>{a.xp} XP</span>
            <Button className="fc-btn-secondary" variant="outline" onClick={() => setSelected(a)}>
              Share
            </Button>
          </div>
        ))}
      </Sheet>
      {selected && <BadgeShare award={selected} onDone={() => setSelected(null)} />}
    </section>
  );
}
