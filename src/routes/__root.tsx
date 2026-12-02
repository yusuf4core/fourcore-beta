import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { applyAppearance } from "@/lib/fc/theme";
import { useDemo } from "@/lib/fc/store";
import { AuthRuntime } from "@/components/fc/AuthRuntime";
import { IssueReporter } from "@/components/fc/IssueReporter";
import { TeamNotifications } from "@/components/fc/TeamNotifications";
import { installConsoleCapture } from "@/lib/fc/console-errors";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div style={{ minHeight: "100vh", background: "#000000", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ maxWidth: 420, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <div style={{ fontFamily: "Geist, sans-serif", fontSize: 13, color: "#b98cff", fontWeight: 600 }}>404</div>
        <h1 style={{ fontFamily: "Saira, sans-serif", fontStretch: "125%", fontStyle: "italic", fontWeight: 900, textTransform: "uppercase", fontSize: 64, lineHeight: 0.96, margin: 0 }}>Nothing on this can.</h1>
        <p style={{ fontSize: 16, color: "#d8d8d8", lineHeight: 1.45, margin: 0 }}>That page doesn't exist. Head back to today.</p>
        <Link to="/" style={{ marginTop: 10, background: "#5802ae", color: "#ffffff", padding: "14px 24px", borderRadius: 6, fontWeight: 600, textDecoration: "none" }}>
          Back to Today
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "4Core" },
      { name: "description", content: "Track food, water, training and recovery, build your 4 Cores and train with real friends." },
      { name: "author", content: "4Core" },
      { property: "og:title", content: "4Core" },
      { property: "og:description", content: "Track food, water, training and recovery, build your 4 Cores and train with real friends." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "apple-mobile-web-app-title", content: "4Core" },
      { name: "theme-color", content: "#f5f5f5" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Geist:wght@100..900&family=Saira:ital,wdth,wght@0,50..125,100..900;1,50..125,100..900&display=swap" },
      { rel: "preload", href: "/4core/2f50f8b7-f1c7-4bdd-9469-33ef94dc4dca.ttf", as: "font", type: "font/ttf", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem("4core-theme");if(!m){var raw=localStorage.getItem("4core-demo");if(raw){var p=JSON.parse(raw);m=p&&p.state&&p.state.appearance;}}m=m||"system";var dark=m==="dark"||(m==="system"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("fc-dark",dark);document.documentElement.classList.toggle("dark",dark);document.documentElement.dataset.theme=dark?"dark":"light";var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content",dark?"#0a0a0a":"#f5f5f5");}catch(e){}})();`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function ThemeSync() {
  const appearance = useDemo((s) => s.appearance);
  useEffect(() => {
    applyAppearance(appearance);
    if (appearance !== "system" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyAppearance("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [appearance]);
  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => { installConsoleCapture(); }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthRuntime />
      <ThemeSync />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <IssueReporter />
      <TeamNotifications />
      <Toaster position="top-center" />
    </QueryClientProvider>
  );
}
