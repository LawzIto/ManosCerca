"use client";

import { Check, LoaderCircle, LocateFixed, MapPinCheck } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";

import { FieldError, FormAlert } from "@/components/form-message";
import { type Coordinates, useGeolocation } from "@/hooks/use-geolocation";
import { updateWorkArea } from "@/lib/profile/actions";
import { type ProfileFormState, WORK_RADIUS_OPTIONS } from "@/lib/profile/schemas";

export function WorkAreaForm({
  defaults,
}: {
  defaults: (Coordinates & { radiusKm: number }) | null;
}) {
  const [state, formAction, pending] = useActionState<ProfileFormState, FormData>(
    updateWorkArea,
    {},
  );
  const [coords, setCoords] = useState<Coordinates | null>(defaults);
  const [selectedRadius, setSelectedRadius] = useState<number>(defaults?.radiusKm ?? 10);
  const { locate, locating, error: geoError } = useGeolocation(setCoords);

  const located =
    coords != null &&
    (coords.latitude !== defaults?.latitude || coords.longitude !== defaults?.longitude);

  useEffect(() => {
    if (state.success) toast.success(state.success);
  }, [state]);

  const locationError = state.fieldErrors?.latitude ?? state.fieldErrors?.longitude;

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state.error && <FormAlert variant="error">{state.error}</FormAlert>}

      <div className="flex flex-col gap-2.5">
        {coords && (
          <>
            <input type="hidden" name="latitude" value={coords.latitude} />
            <input type="hidden" name="longitude" value={coords.longitude} />
          </>
        )}

        <button
          type="button"
          onClick={locate}
          disabled={locating}
          className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#0866FF] bg-white px-4 text-xs font-semibold text-[#0866FF] transition-colors hover:bg-[#EEF3FC] active:scale-[0.99] disabled:opacity-60"
        >
          {locating ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : coords ? (
            <MapPinCheck className="size-4 text-[#12805C]" />
          ) : (
            <LocateFixed className="size-4 text-[#0866FF]" />
          )}
          {coords ? "Actualizar a mi posición GPS actual" : "Obtener mi posición GPS actual"}
        </button>

        <p className="text-center text-xs text-[#5B6B82]">
          {geoError ??
            (located
              ? "Ubicación detectada. Guarda para aplicarla al radar."
              : coords
                ? "Punto central activo guardado. Tu ubicación exacta es privada."
                : "Usa el lugar desde donde sueles salir a trabajar.")}
        </p>
        <FieldError id="location-error" messages={locationError} />
      </div>

      {/* Selector de Radio en km */}
      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs font-bold uppercase tracking-wider text-[#0B1F3A]">
          Radio de Cobertura
        </legend>
        <div className="flex flex-wrap gap-2">
          {WORK_RADIUS_OPTIONS.map((km) => {
            const isChecked = selectedRadius === km;

            return (
              <label key={km} className="cursor-pointer select-none">
                <input
                  type="radio"
                  name="radiusKm"
                  value={km}
                  checked={isChecked}
                  onChange={() => setSelectedRadius(km)}
                  className="sr-only"
                />
                <span
                  className={`inline-flex h-10 items-center justify-center rounded-full border px-4 text-xs font-semibold transition-all active:scale-95 ${
                    isChecked
                      ? "border-[#0866FF] bg-[#0866FF] text-white shadow-xs"
                      : "border-[#E3E9F3] bg-white text-[#5B6B82] hover:border-[#0866FF]/30 hover:text-[#0B1F3A]"
                  }`}
                >
                  {km} km
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={pending || !coords}
        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0866FF] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0A4FCC] active:scale-[0.99] disabled:opacity-60"
      >
        <Check className="size-4 stroke-[2.5]" />
        {pending ? "Guardando…" : `Guardar zona (${selectedRadius} km)`}
      </button>
    </form>
  );
}
