const MAX = 20;
const buffer: string[] = [];
let installed = false;

function push(text: string) {
  buffer.push(`${new Date().toISOString()} ${text}`.slice(0, 600));
  if (buffer.length > MAX) buffer.splice(0, buffer.length - MAX);
}

/** Keeps the last 20 console errors in memory for issue reports. Never sent anywhere else. */
export function installConsoleCapture() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    try { push(args.map((a) => (a instanceof Error ? `${a.name}: ${a.message}` : typeof a === "string" ? a : JSON.stringify(a))).join(" ")); } catch { /* ignore */ }
    original(...args);
  };
  window.addEventListener("error", (e) => push(`Error: ${e.message}`));
  window.addEventListener("unhandledrejection", (e) => push(`Unhandled: ${e.reason instanceof Error ? e.reason.message : String(e.reason)}`));
}

export const recentConsoleErrors = () => [...buffer];
