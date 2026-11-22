import { MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

interface ClientAddressCardProps {
  requestId: string;
  clientName?: string | null;
  clientRating?: number | null;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
}

function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 10 && digits.startsWith("3") ? `57${digits}` : digits;
}

export async function ClientAddressCard({
  requestId,
  clientName,
  clientRating,
  address,
  latitude,
  longitude,
}: ClientAddressCardProps) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_request_contact", { p_request_id: requestId });
  const contact = data?.[0];

  const displayName = contact?.full_name || clientName || "Cliente";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");

  const wazeUrl = latitude && longitude
    ? `https://waze.com/ul?ll=${latitude},${longitude}&navigate=yes`
    : `https://waze.com/ul?q=${encodeURIComponent(address)}&navigate=yes`;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#E3E9F3] bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        {/* Avatar e Info Cliente */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#EEF3FC] text-sm font-bold text-[#0866FF]">
            {initials || "CL"}
          </div>
          <div className="flex flex-col min-w-0">
            <h4 className="truncate text-sm font-bold text-[#0B1F3A]">{displayName}</h4>
            <span className="text-xs text-[#5B6B82]">
              {clientRating && clientRating > 0 ? `★ ${clientRating.toFixed(1)} · ` : ""}
              Cliente verificado
            </span>
          </div>
        </div>

        {/* Botones de Contacto Directo (44x44px táctiles) */}
        {contact?.phone && (
          <div className="flex items-center gap-2">
            <a
              href={`tel:${contact.phone}`}
              title="Llamar al cliente"
              className="flex size-11 items-center justify-center rounded-xl bg-[#EEF3FC] text-[#0866FF] transition-transform active:scale-95"
            >
              <Phone className="size-5" />
            </a>
            <a
              href={`https://wa.me/${whatsappNumber(contact.phone)}`}
              target="_blank"
              rel="noopener noreferrer"
              title="Enviar WhatsApp"
              className="flex size-11 items-center justify-center rounded-xl bg-[#E3F6EE] text-[#12805C] transition-transform active:scale-95"
            >
              <MessageCircle className="size-5" />
            </a>
          </div>
        )}
      </div>

      {/* Caja de Dirección con Botón de Navegación */}
      <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F4F7FC] px-3 py-2 text-xs">
        <div className="flex items-center gap-2 truncate text-[#0B1F3A]">
          <MapPin className="size-4 shrink-0 text-[#0866FF]" />
          <span className="truncate font-medium">{address}</span>
        </div>
        <a
          href={wazeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#0866FF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0866FF] hover:bg-[#EEF3FC] transition-colors"
        >
          <Navigation className="size-3" />
          Waze
        </a>
      </div>
    </div>
  );
}
