"use client";

import { Check, Clock, DollarSign } from "lucide-react";
import { useActionState, useState } from "react";

import { FieldError, FormAlert } from "@/components/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CURRENCY, formatCurrency } from "@/lib/format";
import { submitProposal } from "@/lib/proposals/actions";
import type { ProposalFormState } from "@/lib/proposals/schemas";

type Defaults = { price?: number; etaMinutes?: number | null; message?: string | null };

export function ProposalForm({ requestId, defaults }: { requestId: string; defaults?: Defaults }) {
  const [state, formAction, pending] = useActionState<ProposalFormState, FormData>(
    submitProposal,
    {},
  );
  const errors = state.fieldErrors;
  const values = state.values;
  const [eta, setEta] = useState(String(values?.etaMinutes ?? defaults?.etaMinutes ?? ""));

  const [price, setPrice] = useState<number | "">(
    values?.price ? Number(values.price) : defaults?.price ?? "",
  );

  // TODO: conectar Supabase cuando exista una tarifa de comisión por orden.
  const netEarnings = typeof price === "number" && price > 0 ? Math.round(price * 0.85) : null;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border-2 border-[#0866FF]/20 bg-white p-5 shadow-xs transition-all">
      <div className="flex items-center justify-between border-b border-[#E3E9F3] pb-3">
        <h3 className="text-sm font-bold text-[#0B1F3A]">
          {defaults ? "Modificar tu cotización" : "Envía tu cotización"}
        </h3>
        <span className="rounded-full bg-[#EEF3FC] px-2.5 py-0.5 text-[11px] font-semibold text-[#0866FF]">
          Comisión de ejemplo 15%
        </span>
      </div>

      <form action={formAction} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="requestId" value={requestId} />
        {state.error && <FormAlert variant="error">{state.error}</FormAlert>}

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="price" className="text-xs font-medium text-[#5B6B82]">
              Tu precio propuesto ({CURRENCY})
            </Label>
            {netEarnings != null && (
              <span className="text-xs font-semibold text-[#12805C]">
                Neto estimado: {formatCurrency(netEarnings)}
              </span>
            )}
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#5B6B82]">
              <DollarSign className="size-4" />
            </span>
            <Input
              id="price"
              name="price"
              type="number"
              inputMode="numeric"
              min={1}
              step="1000"
              placeholder="Ej.: 65000"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value ? Number(e.target.value) : "")}
              aria-invalid={Boolean(errors?.price)}
              aria-describedby="price-error"
              className="h-11 rounded-xl border-[#E3E9F3] bg-[#F4F7FC] pl-9 font-semibold text-[#0B1F3A] focus:bg-white"
            />
          </div>
          <FieldError id="price-error" messages={errors?.price} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="etaMinutes" className="text-xs font-medium text-[#5B6B82]">
            Tiempo estimado de llegada (minutos)
          </Label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#5B6B82]">
              <Clock className="size-4" />
            </span>
            <Input
              id="etaMinutes"
              name="etaMinutes"
              type="number"
              inputMode="numeric"
              min={5}
              step="5"
              placeholder="Ej.: 25"
              value={eta}
          onChange={(event) => setEta(event.target.value)}
              aria-invalid={Boolean(errors?.etaMinutes)}
              aria-describedby="etaMinutes-error"
              className="h-11 rounded-xl border-[#E3E9F3] bg-[#F4F7FC] pl-9 text-sm text-[#0B1F3A] focus:bg-white"
            />
          </div>
          <FieldError id="etaMinutes-error" messages={errors?.etaMinutes} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="message" className="text-xs font-medium text-[#5B6B82]">
            Mensaje para el cliente (opcional)
          </Label>
          <Textarea
            id="message"
            name="message"
            rows={2}
            maxLength={1000}
            placeholder="Ej.: Llevo repuestos para atender la solicitud hoy mismo."
            defaultValue={values?.message ?? defaults?.message ?? undefined}
            aria-invalid={Boolean(errors?.message)}
            aria-describedby="message-error"
            className="rounded-xl border-[#E3E9F3] bg-[#F4F7FC] text-sm text-[#0B1F3A] focus:bg-white"
          />
          <FieldError id="message-error" messages={errors?.message} />
        </div>

        <button
          type="submit"
          disabled={pending}
          className="mt-1 flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0866FF] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0A4FCC] active:scale-[0.99] disabled:opacity-60"
        >
          <Check className="size-4 stroke-[2.5]" />
          {pending
            ? "Enviando cotización…"
            : defaults
              ? "Actualizar cotización"
              : "Enviar cotización al cliente"}
        </button>
      </form>
    </div>
  );
}
