export type AppearanceMode = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "4core-theme";

export function resolveAppearance(mode: AppearanceMode): "light" | "dark" {
  if (mode === "dark") return "dark";
  if (mode === "light") return "light";
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

export function applyAppearance(mode: AppearanceMode): "light" | "dark" {
  const resolved = resolveAppearance(mode);
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    const isDark = resolved === "dark";
    root.classList.toggle("fc-dark", isDark);
    root.classList.toggle("dark", isDark);
    root.dataset["theme"] = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", isDark ? "#0a0a0a" : "#f5f5f5");
    }
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  }
  return resolved;
}