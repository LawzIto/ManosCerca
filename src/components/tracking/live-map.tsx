"use client";

import "leaflet/dist/leaflet.css";
import type L from "leaflet";
import { LocateFixed } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export interface LiveMapProps {
  workerPosition?: { lat: number; lng: number } | null;
  clientPosition?: { lat: number; lng: number } | null;
  workerLabel?: string;
  clientLabel?: string;
  className?: string;
}

function safeTooltipNode(text: string): HTMLElement {
  const el = document.createElement("span");
  el.textContent = text;
  return el;
}

function createWorkerIcon(leaflet: typeof L) {
  return leaflet.divIcon({
    className: "",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
      <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(8,102,255,0.22);"></span>
      <span style="position:relative;width:14px;height:14px;border-radius:9999px;background:#0866FF;border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(6,34,68,0.35);"></span>
    </div>`,
  });
}

function createClientIcon(leaflet: typeof L) {
  return leaflet.divIcon({
    className: "",
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: `<div style="width:22px;height:22px;display:flex;align-items:center;justify-content:center;">
      <span style="width:14px;height:14px;border-radius:9999px;background:#12805C;border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(6,34,68,0.35);"></span>
    </div>`,
  });
}

export function LiveMap({
  workerPosition,
  clientPosition,
  workerLabel = "Profesional",
  clientLabel = "Destino",
  className,
}: LiveMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<typeof L | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const workerMarkerRef = useRef<L.Marker | null>(null);
  const clientMarkerRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const fittedPointCountRef = useRef<number>(0);
  const [mapReady, setMapReady] = useState(false);

  const workerPosRef = useRef(workerPosition);
  const clientPosRef = useRef(clientPosition);

  useEffect(() => {
    workerPosRef.current = workerPosition;
    clientPosRef.current = clientPosition;
  }, [workerPosition, clientPosition]);

  const fitMap = useCallback(() => {
    const map = mapRef.current;
    const leaflet = leafletRef.current;
    if (!map || !leaflet) return;

    const w = workerPosRef.current;
    const c = clientPosRef.current;

    if (w && c) {
      const bounds = leaflet.latLngBounds([w.lat, w.lng], [c.lat, c.lng]);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 });
      return;
    }

    const single = w ?? c;
    if (single) {
      map.setView([single.lat, single.lng], 15);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      const container = containerRef.current;
      if (!container) return;

      const leaflet = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      const initialCenter = workerPosRef.current ?? clientPosRef.current ?? { lat: 4.711, lng: -74.0721 };
      const map = leaflet.map(containerRef.current, {
        center: [initialCenter.lat, initialCenter.lng],
        zoom: 15,
        zoomControl: true,
        attributionControl: true,
      });

      leaflet
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "&copy; OpenStreetMap",
        })
        .addTo(map);

      leafletRef.current = leaflet;
      mapRef.current = map;
      setMapReady(true);
    }

    void initMap();

    return () => {
      cancelled = true;
      setMapReady(false);
      mapRef.current?.remove();
      mapRef.current = null;
      workerMarkerRef.current = null;
      clientMarkerRef.current = null;
      routeLineRef.current = null;
      leafletRef.current = null;
      fittedPointCountRef.current = 0;
    };
  }, []);

  const workerLat = workerPosition?.lat;
  const workerLng = workerPosition?.lng;
  const clientLat = clientPosition?.lat;
  const clientLng = clientPosition?.lng;

  useEffect(() => {
    const map = mapRef.current;
    const leaflet = leafletRef.current;
    if (!mapReady || !map || !leaflet) return;

    // Marcador del profesional
    if (workerLat != null && workerLng != null) {
      if (workerMarkerRef.current) {
        workerMarkerRef.current.setLatLng([workerLat, workerLng]);
        workerMarkerRef.current.setTooltipContent(safeTooltipNode(workerLabel));
      } else {
        workerMarkerRef.current = leaflet
          .marker([workerLat, workerLng], { icon: createWorkerIcon(leaflet) })
          .bindTooltip(safeTooltipNode(workerLabel), { direction: "top", offset: [0, -10] })
          .addTo(map);
      }
    } else if (workerMarkerRef.current) {
      workerMarkerRef.current.remove();
      workerMarkerRef.current = null;
    }

    // Marcador del cliente
    if (clientLat != null && clientLng != null) {
      if (clientMarkerRef.current) {
        clientMarkerRef.current.setLatLng([clientLat, clientLng]);
        clientMarkerRef.current.setTooltipContent(safeTooltipNode(clientLabel));
      } else {
        clientMarkerRef.current = leaflet
          .marker([clientLat, clientLng], { icon: createClientIcon(leaflet) })
          .bindTooltip(safeTooltipNode(clientLabel), { direction: "top", offset: [0, -10] })
          .addTo(map);
      }
    } else if (clientMarkerRef.current) {
      clientMarkerRef.current.remove();
      clientMarkerRef.current = null;
    }

    // Línea de referencia entre profesional y cliente
    if (workerLat != null && workerLng != null && clientLat != null && clientLng != null) {
      const latlngs: [number, number][] = [
        [workerLat, workerLng],
        [clientLat, clientLng],
      ];
      if (routeLineRef.current) {
        routeLineRef.current.setLatLngs(latlngs);
      } else {
        routeLineRef.current = leaflet
          .polyline(latlngs, {
            color: "#0866FF",
            weight: 3,
            opacity: 0.75,
            dashArray: "6 8",
          })
          .addTo(map);
      }
    } else if (routeLineRef.current) {
      routeLineRef.current.remove();
      routeLineRef.current = null;
    }

    // Encuadre inicial (y cuando se completa el segundo punto) sin sobreescribir el zoom manual después
    const pointCount =
      (workerLat != null && workerLng != null ? 1 : 0) +
      (clientLat != null && clientLng != null ? 1 : 0);

    if (pointCount > 0 && pointCount !== fittedPointCountRef.current) {
      fittedPointCountRef.current = pointCount;
      fitMap();
    } else if (pointCount === 0) {
      fittedPointCountRef.current = 0;
    }
  }, [mapReady, workerLat, workerLng, clientLat, clientLng, workerLabel, clientLabel, fitMap]);

  return (
    <div className={cn("relative z-0 isolate overflow-hidden bg-[#F4F7FC]", className)}>
      <div ref={containerRef} className="h-full w-full" />
      <button
        type="button"
        onClick={fitMap}
        title="Centrar mapa"
        aria-label="Centrar mapa"
        className="absolute right-2.5 top-2.5 z-[500] inline-flex items-center gap-1 rounded-full border border-[#E3E9F3] bg-white/95 px-2.5 py-1.5 text-[11px] font-semibold text-[#0B1F3A] shadow-sm backdrop-blur-xs transition hover:bg-white active:scale-95"
      >
        <LocateFixed className="size-3.5 text-[#0866FF]" aria-hidden />
        Centrar
      </button>
    </div>
  );
}
