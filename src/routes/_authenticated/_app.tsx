import { createFileRoute, Link, Navigate, Outlet, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import "../../designs/4core-styles.css";
import { LeaderCelebration } from "@/components/fc/GroupLeader";
import { FourSplash, Wordmark } from "@/components/fc/Brand";
import { FoodSearchSheet } from "@/components/fc/FoodSearchSheet";
import { CelebrationModal, XpToastBar } from "@/components/fc/GameOverlays";
import { PlusIcon } from "@/components/fc/icons";
import { Icon, TAB_ICONS, F } from "@/components/fc/ui";
import { NotificationScheduler, PushBanner } from "@/components/fc/NotificationCenter";
import { QuickActionSheet } from "@/components/fc/QuickActionSheet";
import { useAuth } from "@/lib/fc/auth-store";
import { useUnreadChats } from "@/lib/fc/chat-cloud";
import { useDemo, useHydrated } from "@/lib/fc/store";

export const Route = createFileRoute("/_authenticated/_app")({ component: AppLayout });

const SIDE_TABS = [
  { to: "/today", label: "Today", key: "today" },
  { to: "/intake", label: "Fuel", key: "intake" },
  { to: "/train", label: "Train", key: "train" },
  { to: "/coach", label: "Coach", key: "coach" },
  { to: "/squad", label: "Squad", key: "squad" },
  { to: "/rewards", label: "Rewards", key: "rewards" },
  { to: "/profile", label: "Profile", key: "profile" },
] as const;

const MOBILE_LEFT = [
  { to: "/today", label: "Today", key: "today" },
  { to: "/intake", label: "Fuel", key: "intake" },
] as const;

const MOBILE_RIGHT = [
  { to: "/train", label: "Train", key: "train" },
  { to: "/squad", label: "Squad", key: "squad" },
] as const;

function AppLayout() {
  const ok = useHydrated();
  const userId = useAuth((s) => s.user?.id ?? null);
  const unread = useUnreadChats(userId);
  const onboarded = useDemo((state) => state.onboarded);
  const level = useDemo((state) => Math.max(1, Math.floor(state.game.xp / 500) + 1));
  const { pathname } = useLocation();
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickStreakMode, setQuickStreakMode] = useState(false);
  const [foodOpen, setFoodOpen] = useState(false);

  // Restore and persist each tab's scroll position when switching tabs.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedY = useDemo.getState().tabState[pathname]?.scrollY ?? 0;
    const raf = window.requestAnimationFrame(() => {
      window.scrollTo({ top: savedY, behavior: "auto" });
    });
    let timer: number | undefined;
    const onScroll = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        useDemo.getState().setTabState(pathname, { scrollY: window.scrollY });
      }, 120);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      if (timer !== undefined) window.clearTimeout(timer);
      useDemo.getState().setTabState(pathname, { scrollY: window.scrollY });
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const checkQuick = () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("quick") === "1") {
        setQuickStreakMode(true);
        setQuickOpen(true);
      }
    };
    checkQuick();
    const handler = () => {
      setQuickStreakMode(true);
      setQuickOpen(true);
    };
    window.addEventListener("fc-open-quick", handler);
    return () => window.removeEventListener("fc-open-quick", handler);
  }, []);
  if (!ok) return <FourSplash />;
  if (!onboarded) return <Navigate to="/onboarding" />;
  return (
    <div className="fourcore-design">
      <PushBanner />
      <NotificationScheduler />
      <XpToastBar />
      <CelebrationModal />
      <LeaderCelebration />
      <aside className="fc-side" aria-label="Main">
        <div className="fc-side-wordmark"><Wordmark height={22} /></div>
        <div className="fc-side-brand" style={{ fontFamily: "var(--fc-font-display)", fontWeight: 900, fontSize: 22, color: "#ffffff" }}>4C</div>
        <button type="button" className="fc-btn" aria-label="Quick log" onClick={() => setQuickOpen(true)}>
          <PlusIcon size={18} color="#ffffff" /><span className="fc-side-quick-label">Log</span>
        </button>
        <nav>
          {SIDE_TABS.map((tab) => (
            <Link key={tab.to} to={tab.to} className="fc-side-link" activeProps={{ className: "active" }}>
              <Icon d={TAB_ICONS[tab.key]} /><span>{tab.label}</span>{tab.key === "squad" && unread > 0 && <span className="fc-unread-count" aria-label={`${unread} unread messages`}>{unread > 99 ? "99+" : unread}</span>}<span className="fc-side-dot" aria-hidden="true" />
            </Link>
          ))}
        </nav>
        <div className="fc-side-points" style={{ marginTop: "auto", padding: "0 14px", flexDirection: "column", gap: 4 }}>
          <span style={{ ...F.num, fontSize: 32, display: "inline-flex", alignItems: "center", gap: 8 }}>L{level}</span>
          <span style={{ ...F.label, color: "#d8d8d8" }}>Your level</span>
        </div>
      </aside>
      <main className="fc-main"><Outlet /></main>
      <nav className="fc-tabbar" aria-label="Tabs">
        {MOBILE_LEFT.map((tab) => (
          <Link key={tab.to} to={tab.to} className="fc-tab" activeProps={{ className: "active" }}>
            <span className="bar" /><span style={{ display: "flex", width: 24, height: 24, alignItems: "center", justifyContent: "center" }}><Icon d={TAB_ICONS[tab.key]} /></span><span>{tab.label}</span>
          </Link>
        ))}
        <button type="button" className="fc-tab" aria-label="Log" onClick={() => setQuickOpen(true)}>
          <span className="scan"><PlusIcon size={26} color="#ffffff" /></span><span>Log</span>
        </button>
        {MOBILE_RIGHT.map((tab) => (
          <Link key={tab.to} to={tab.to} className="fc-tab" activeProps={{ className: "active" }}>
            <span className="bar" /><span style={{ display: "flex", width: 24, height: 24, alignItems: "center", justifyContent: "center" }}><Icon d={TAB_ICONS[tab.key]} /></span><span>{tab.label}</span>{tab.key === "squad" && unread > 0 && <span className="fc-unread-count" aria-label={`${unread} unread messages`}>{unread > 99 ? "99+" : unread}</span>}
          </Link>
        ))}
      </nav>
      <QuickActionSheet
        open={quickOpen}
        streakUrgent={quickStreakMode}
        onClose={() => {
          setQuickOpen(false);
          setQuickStreakMode(false);
        }}
        onOpenFood={() => setFoodOpen(true)}
      />
      <FoodSearchSheet open={foodOpen} onClose={() => setFoodOpen(false)} initialMeal="snacks" />
    </div>
  );
}
