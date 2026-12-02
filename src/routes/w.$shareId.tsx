import type { ReactNode } from "react";
import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { FourMark } from "@/components/fc/Brand";
import { getPublicShare } from "@/lib/fc/share.functions";
import { shareImageUrl, shareJoinPath, shareUrl, summaryLines } from "@/lib/fc/share";

export const Route = createFileRoute("/w/$shareId")({
  loader: async ({ params }) => {
    if (!/^[A-Za-z0-9]{8,16}$/.test(params.shareId)) throw notFound();
    const share = await getPublicShare({ data: { id: params.shareId } });
    if (!share) throw notFound();
    return share;
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return { meta: [{ title: "Workout on 4Core" }, { name: "robots", content: "noindex" }] };
    const title = `${loaderData.firstName}'s ${loaderData.title} on 4Core`;
    const desc = `Train with ${loaderData.firstName} on 4Core.`;
    const img = shareImageUrl(params.shareId);
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { name: "robots", content: "noindex" },
        { property: "og:type", content: "article" },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:url", content: shareUrl(params.shareId) },
        ...(loaderData.hasImage ? [{ property: "og:image", content: img }, { property: "og:image:width", content: "1080" }, { property: "og:image:height", content: "1920" }, { name: "twitter:image", content: img }] : []),
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
      ],
      links: [{ rel: "canonical", href: shareUrl(params.shareId) }],
    };
  },
  component: SharePage,
  notFoundComponent: () => (
    <Shell>
      <h1 style={{ fontFamily: "Saira, sans-serif", fontStyle: "italic", fontSize: 32, margin: 0 }}>This link has gone</h1>
      <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: "#d8d8d8" }}>The person who shared it may have deleted it.</p>
      <Link to="/onboarding" className="fc-btn" style={{ textDecoration: "none" }}>Join 4Core</Link>
    </Shell>
  ),
  errorComponent: ({ error }: ErrorComponentProps) => <Shell><p style={{ margin: 0 }}>{error instanceof Error ? "This workout could not load. Try again." : "Something went wrong."}</p></Shell>,
});

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="fourcore-design" style={{ minHeight: "100dvh", background: "#000000", color: "#ffffff", display: "grid", placeItems: "center", padding: 24 }}>
      <main style={{ width: "100%", maxWidth: 420, display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}><FourMark size={32} color="#ffffff" /><span style={{ fontFamily: "Saira, sans-serif", fontStyle: "italic", fontWeight: 800, fontSize: 22 }}>4Core</span></div>
        {children}
      </main>
    </div>
  );
}

function SharePage() {
  const share = Route.useLoaderData();
  const { shareId } = Route.useParams();
  const lines = summaryLines(share.stats);
  return (
    <Shell>
      {share.hasImage && <img src={shareImageUrl(shareId).replace("https://demo.4corefuel.com", "")} alt={`${share.firstName}'s workout card`} width={1080} height={1920} style={{ width: "100%", height: "auto", borderRadius: 18, background: "#5802ae", aspectRatio: "9 / 16" }} />}
      <h1 style={{ fontFamily: "Saira, sans-serif", fontStyle: "italic", fontSize: 30, lineHeight: 1.1, margin: 0 }}>{share.title}</h1>
      <p style={{ margin: 0, fontSize: 16, color: "#d8d8d8" }}>{share.firstName}{share.stats.activity ? ` · ${share.stats.activity}` : ""}</p>
      <dl style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 10, margin: 0 }}>
        {lines.map((l) => <div key={l.label} style={{ background: "#151515", borderRadius: 12, padding: 12 }}><dt style={{ fontSize: 13, color: "#bdbdbd" }}>{l.label}</dt><dd style={{ margin: 0, fontWeight: 700, fontSize: 18, fontVariantNumeric: "tabular-nums" }}>{l.value}</dd></div>)}
      </dl>
      {share.stats.exercises.length > 0 && <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: "#bdbdbd" }}>{share.stats.exercises.join(" · ")}</p>}
      <h2 style={{ fontSize: 20, margin: "8px 0 0" }}>Train with {share.firstName} on 4Core</h2>
      {share.inviteCode
        ? <Link to="/invite/$code" params={{ code: share.inviteCode }} className="fc-btn" style={{ textDecoration: "none" }} data-join-path={shareJoinPath(share.inviteCode)}>Join 4Core</Link>
        : <Link to="/onboarding" className="fc-btn" style={{ textDecoration: "none" }}>Join 4Core</Link>}
    </Shell>
  );
}
