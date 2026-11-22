"use client";

import { useId, useRef, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

type ActionButtonProps = Omit<React.ComponentProps<typeof Button>, "onClick" | "action"> & {
  /** Server Action ya enlazada con sus argumentos (`action.bind(null, id)`). */
  action: () => Promise<{ error?: string }>;
  confirmMessage?: string;
  successMessage?: string;
  pendingLabel?: string;
};

export function ActionButton({
  action,
  confirmMessage,
  successMessage,
  pendingLabel,
  children,
  disabled,
  ...props
}: ActionButtonProps) {
  const [pending, startTransition] = useTransition();

  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  function submit() {
    dialog.current?.close();
    startTransition(async () => {
      const { error } = await action();
      if (error) toast.error(error);
      else if (successMessage) toast.success(successMessage);
    });
  }

  return (
    <>
      {confirmMessage && (
        <dialog ref={dialog} aria-labelledby={titleId} className="fixed inset-0 m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-3xl border border-brand-border bg-white p-6 text-brand-navy shadow-xl backdrop:bg-brand-navy/45">
          <h2 id={titleId} className="mb-5 text-lg font-semibold">{confirmMessage}</h2>
          <div className="grid gap-3">
            <Button type="button" variant={props.variant === "destructive" ? "destructive" : "default"} onClick={submit}>{children}</Button>
            <Button type="button" autoFocus variant="outline" onClick={() => dialog.current?.close()}>Volver</Button>
          </div>
        </dialog>
      )}
    <Button {...props} onClick={() => confirmMessage ? dialog.current?.showModal() : submit()} disabled={disabled || pending}>
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
    </>
  );
}
