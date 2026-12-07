"use client";

import { MapPin, Navigation, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { LiveMap } from "@/components/tracking/live-map";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

type WorkerCoords = { lat: number; lng: number } | null;

const MIN_SEND_INTERVAL_MS = 8_000;
const FALLBACK_POLL_MS = 15_000;

interface Props {
  requestId: string;
  /** Coordenadas de destino (dirección del cliente) si están disponibles. */
  clientLat?: number | null;
  clientLng?: number | null;
  clientAddress: string;
}

/**
 * Componente para el PROFESIONAL.
 * - Pide permiso de GPS.
 * - Publica su posición en `tracking_locations` con throttling (mín. cada 8 s) mientras esté activo.
 * - Muestra mapa interactivo y botones directos a Google Maps / Waze hacia el cliente.
 */
export function WorkerTracker({ requestId, clientLat, clientLng, clientAddress }: Props) {
  const [sharing, setSharing] = useState(false);
  const [coords, setCoords] = useState<WorkerCoords>(null);
  const [error, setError] = useState<string | null>(null);
  const [showNav, setShowNav] = useState(false);
  const watchIdRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSentAtRef = useRef(0);

  const supabase = useMemo(() => createClient(), []);

  const clearLocalWatchers = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const pushLocation = useCallback(
    async (lat: number, lng: number, force = false) => {
      const now = Date.now();
      if (!force && now - lastSentAtRef.current < MIN_SEND_INTERVAL_MS) return;
      lastSentAtRef.current = now;

      const { error: upsertError } = await supabase.from("tracking_locations").upsert(
        { request_id: requestId, worker_latitude: lat, worker_longitude: lng },
        { onConflict: "request_id" },
      );

      if (upsertError) {
        console.error("WorkerTracker upsert error:", upsertError);
        setError("No se pudo actualizar tu ubicación. Verificando conexión…");
      } else {
        setError(null);
      }
    },
    [requestId, supabase],
  );

  const startSharing = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setError("Tu dispositivo no soporta geolocalización.");
      return;
    }

    clearLocalWatchers();
    lastSentAtRef.current = 0;
    setError(null);
    setSharing(true);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setCoords({ lat, lng });
        void pushLocation(lat, lng);
      },
      (err) => {
        clearLocalWatchers();
        setSharing(false);
        setError(
          err.code === 1
            ? "Permiso de ubicación denegado."
            : err.code === 2
              ? "No pudimos determinar tu ubicación actual."
              : "Tiempo de espera agotado al obtener tu ubicación.",
        );
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 15_000 },
    );

    // Respaldo cada 15 s si watchPosition no dispara eventos en dispositivos en reposo
    intervalRef.current = setInterval(() => {
      if (Date.now() - lastSentAtRef.current < FALLBACK_POLL_MS - 1_000) return;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude: lat, longitude: lng } = pos.coords;
          setCoords({ lat, lng });
          void pushLocation(lat, lng, true);
        },
        (err) => {
          console.warn("Geolocation fallback:", err.message);
        },
        { enableHighAccuracy: true, maximumAge: 10_000, timeout: 15_000 },
      );
    }, FALLBACK_POLL_MS);
  }, [clearLocalWatchers, pushLocation]);

  const stopSharing = useCallback(async () => {
    clearLocalWatchers();
    setSharing(false);
    setCoords(null);
    const { error: deleteError } = await supabase
      .from("tracking_locations")
      .delete()
      .eq("request_id", requestId);
    if (deleteError) {
      console.error("WorkerTracker delete error:", deleteError);
    }
  }, [clearLocalWatchers, requestId, supabase]);

  // Limpiar watchers locales al desmontar (sin borrar el registro en BD para respetar Strict Mode)
  useEffect(() => clearLocalWatchers, [clearLocalWatchers]);

  const clientPosition =
    clientLat != null && clientLng != null ? { lat: clientLat, lng: clientLng } : null;

  // URLs de navegación hacia el cliente
  const destination =
    clientLat != null && clientLng != null
      ? `${clientLat},${clientLng}`
      : encodeURIComponent(clientAddress);

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;
  const wazeUrl =
    clientLat != null && clientLng != null
      ? `https://waze.com/ul?ll=${clientLat},${clientLng}&navigate=yes`
      : `https://waze.com/ul?q=${encodeURIComponent(clientAddress)}&navigate=yes`;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#EAF2FF] bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-full bg-[#EAF2FF]">
          <Navigation className="size-4 text-[#0165F0]" aria-hidden />
        </span>
        <div>
          <p className="text-sm font-semibold text-[#062244]">Ubicación en tiempo real</p>
          <p className="text-xs text-[#5B6B7F]">El cliente verá por dónde vas</p>
        </div>
        {sharing && (
          <span className="ml-auto flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
            <span className="size-1.5 animate-pulse rounded-full bg-green-500" />
            Compartiendo
          </span>
        )}
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {!sharing ? (
        <Button
          type="button"
          onClick={startSharing}
          className="h-10 rounded-full bg-[#0165F0] text-white hover:brightness-95"
        >
          <MapPin className="size-4" aria-hidden />
          Compartir mi ubicación al cliente
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => void stopSharing()}
          className="h-10 rounded-full border-destructive text-destructive hover:bg-destructive/5"
        >
          <X className="size-4" aria-hidden />
          Dejar de compartir
        </Button>
      )}

      {/* Navegación hacia el cliente */}
      <div className="border-t border-[#EAF2FF] pt-3">
        <p className="mb-2 text-xs font-medium text-[#5B6B7F]">Cómo llegar al cliente</p>
        {!showNav ? (
          <Button
            type="button"
            variant="outline"
            className="h-9 w-full rounded-full text-sm"
            onClick={() => setShowNav(true)}
          >
            <Navigation className="size-4" aria-hidden />
            Ver ruta al cliente
          </Button>
        ) : (
          <div className="flex flex-col gap-2">
            {coords || clientPosition ? (
              <div className="overflow-hidden rounded-xl border border-[#EAF2FF]">
                <LiveMap
                  workerPosition={coords}
                  clientPosition={clientPosition}
                  workerLabel="Tu ubicación"
                  clientLabel={clientAddress}
                  className="h-52 w-full"
                />
                <p className="px-3 py-1.5 text-[10px] text-[#5B6B7F]">
                  {coords ? "Ruta desde tu posición GPS actual." : "Destino del cliente."}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#EAF2FF] bg-[#F4F7FC] px-3 py-2.5 text-xs text-[#5B6B7F]">
                Destino: <span className="font-medium text-[#0B1F3A]">{clientAddress}</span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-full border border-[#EAF2FF] bg-white px-3 py-2 text-xs font-semibold text-[#062244] shadow-xs transition hover:bg-[#F3F6FA]"
              >
                <span aria-hidden>🗺️</span> Google Maps
              </a>
              <a
                href={wazeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-full border border-[#EAF2FF] bg-white px-3 py-2 text-xs font-semibold text-[#062244] shadow-xs transition hover:bg-[#F3F6FA]"
              >
                <span aria-hidden>🚗</span> Waze
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
