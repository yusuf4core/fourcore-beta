const SITE_TITLE = "4Core";
const SITE_DESCRIPTION =
  "Scan every can, track your 4Core intake, training and points, and work toward free cans as you go.";

export const pageHead = (title: string, description: string) => () => ({
  meta: [
    { title: `${title} · ${SITE_TITLE}` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · ${SITE_TITLE}` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
