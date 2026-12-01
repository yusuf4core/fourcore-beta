import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getAdminOverview } from "@/lib/fc/account.functions";
import { F, PageHeader, body, card } from "@/components/fc/ui";
import { pageHead } from "@/lib/fc/head";

export const Route = createFileRoute("/_authenticated/admin")({
  head: pageHead("Beta admin", "Private 4Core beta usage, feedback and error monitoring."),
  component: AdminPage,
});

type Overview = Awaited<ReturnType<typeof getAdminOverview>>;

function AdminPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    void getAdminOverview().then(setData).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load admin data"));
  }, []);
  return (
    <div className="fc-page" style={{ background: "var(--fc-bg)" }}>
      <PageHeader title="Beta admin" backTo="/profile" backLabel="Profile" />
      <div style={body}><div style={{ maxWidth: 960, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
        {error && <p role="alert" style={{ color: "var(--fc-danger)" }}>{error}</p>}
        {!data && !error && <p style={F.body}>Checking admin access…</p>}
        {data && !data.allowed && <section style={card}><h2 style={{ ...F.title, margin: 0 }}>Admin access only</h2><p style={{ ...F.body, margin: 0 }}>Your signed-in account does not have an admin role. Access is checked on the server.</p></section>}
        {data?.allowed && <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 16 }}><section style={card}><span style={F.bebas}>Total users</span><strong style={{ ...F.num, fontSize: 48 }}>{data.userCount}</strong></section><section style={card}><span style={F.bebas}>Daily active users</span><strong style={{ ...F.num, fontSize: 48 }}>{data.dailyActiveUsers}</strong><span style={F.sub}>Today, UK date</span></section></div>
          <section style={card}><h2 style={{ ...F.title, margin: 0 }}>Recent feedback</h2>{data.feedback.length === 0 ? <p style={F.sub}>No feedback yet.</p> : data.feedback.map((item) => <article key={item.id} style={{ borderTop: "1px solid var(--fc-border)", padding: "12px 0" }}><strong>{item.profiles?.display_name ?? "Member"} · {item.screen_name}</strong><p style={{ ...F.body, margin: "4px 0" }}>{item.message}</p><span style={F.sub}>{item.app_version} · {new Date(item.created_at).toLocaleString("en-GB")}</span></article>)}</section>
          <section style={card}><h2 style={{ ...F.title, margin: 0 }}>Recent errors</h2>{data.errors.length === 0 ? <p style={F.sub}>No errors logged.</p> : data.errors.map((item) => <article key={item.id} style={{ borderTop: "1px solid var(--fc-border)", padding: "12px 0" }}><strong>{item.profiles?.display_name ?? "Member"} · {item.screen_name ?? "Unknown screen"}</strong><p style={{ ...F.body, color: "var(--fc-danger)", margin: "4px 0" }}>{item.message}</p><span style={F.sub}>{item.app_version} · {new Date(item.created_at).toLocaleString("en-GB")}</span></article>)}</section>
        </>}
      </div></div>
    </div>
  );
}
