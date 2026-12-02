import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getPublicBadge } from "@/lib/fc/group-share.functions";
import { badgeImageUrl, badgeShareUrl, badgeDates } from "@/lib/fc/group-share";
import { FourMark } from "@/components/fc/Brand";
import { Button } from "@/components/ui/button";
import "@/designs/4core-styles.css";
import "@/designs/groups.css";
export const Route = createFileRoute("/b/$shareId")({
  loader: async ({ params }) => {
    if (!/^[A-Za-z0-9]{8,16}$/.test(params.shareId)) throw notFound();
    const badge = await getPublicBadge({ data: { id: params.shareId } });
    if (!badge) throw notFound();
    return badge;
  },
  head: ({ loaderData }) => {
    const title = loaderData
        ? `${loaderData.firstName}'s Group leader badge on 4Core`
        : "Group leader badge on 4Core",
      description = loaderData
        ? `${loaderData.firstName} won the Group leader badge in ${loaderData.groupName}.`
        : "A Group leader badge shared on 4Core.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData?.hasImage
          ? [
              { property: "og:image", content: badgeImageUrl(loaderData.id) },
              { name: "twitter:image", content: badgeImageUrl(loaderData.id) },
              { property: "og:url", content: badgeShareUrl(loaderData.id) },
            ]
          : []),
      ],
    };
  },
  component: BadgePage,
  notFoundComponent: () => (
    <div className="fourcore-design fc-badge-public">
      <main>
        <h1>This badge link has gone</h1>
        <Button asChild className="fc-btn">
          <Link to="/onboarding">Join 4Core</Link>
        </Button>
      </main>
    </div>
  ),
});
function BadgePage() {
  const b = Route.useLoaderData();
  return (
    <div className="fourcore-design fc-badge-public">
      <main>
        <div>
          <FourMark size={36} color="currentColor" /> 4Core
        </div>
        {b.hasImage && (
          <img
            src={`/api/public/badge-image/${b.id}`}
            alt={`${b.firstName}'s Group leader badge`}
            width={1080}
            height={1920}
          />
        )}
        <h1>Group leader</h1>
        <p>{b.firstName} won the Group leader badge on 4Core</p>
        <strong>{b.groupName}</strong>
        <p>
          {badgeDates(b.start, b.end)} · {b.xp} XP
        </p>
        <Button asChild className="fc-btn">
          <Link to="/invite/$code" params={{ code: b.inviteCode }}>
            Join 4Core
          </Link>
        </Button>
      </main>
    </div>
  );
}
