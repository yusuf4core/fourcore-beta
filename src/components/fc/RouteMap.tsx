import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { LatLng } from "@/lib/fc/cardio";

/** Simple route line on OpenStreetMap tiles. Leaflet loads in the browser only. */
export function RouteMap({ points, height = 220 }: { points: LatLng[]; height?: number }) {
  const el = useRef<HTMLDivElement | null>(null);
  const map = useRef<import("leaflet").Map | null>(null);
  const line = useRef<import("leaflet").Polyline | null>(null);

  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((L) => {
      if (cancelled || !el.current || map.current) return;
      const m = L.map(el.current, { zoomControl: false, attributionControl: true }).setView(points[points.length - 1] ?? [51.5072, -0.1276], 16);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors" }).addTo(m);
      line.current = L.polyline(points, { color: "#5802ae", weight: 5 }).addTo(m);
      map.current = m;
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!map.current || !line.current) return;
    line.current.setLatLngs(points);
    const last = points[points.length - 1];
    if (last) map.current.panTo(last, { animate: true });
  }, [points]);

  return <div ref={el} role="img" aria-label="Route map" style={{ height, width: "100%", borderRadius: 14, overflow: "hidden", background: "var(--fc-surface-2)" }} />;
}
