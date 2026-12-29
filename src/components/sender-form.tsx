"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { ActionState } from "@/server/shared/action-state";
import { FormFeedback } from "./form-feedback";
import { buttonClass, inputClass, labelClass, linkClass } from "./ui";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

export function SenderForm({ action, verifiedDomains }: { action: Action; verifiedDomains: string[] }) {
  const [state, formAction, pending] = useActionState(action, null);
  const disabled = verifiedDomains.length === 0;

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {disabled ? (
        <p className="text-sm text-muted">
          Antes, você precisa <Link href="/domains" className={linkClass}>verificar um domínio</Link>.
        </p>
      ) : (
        <p className="text-sm text-muted">Domínios verificados: {verifiedDomains.join(", ")}</p>
      )}
      <div className="grid gap-3 sm:grid-cols-[2fr_2fr_auto] sm:items-end">
        <label className={labelClass}>
          E-mail
          <input name="email" type="email" required placeholder="novidades@suaempresa.com.br" className={inputClass} />
        </label>
        <label className={labelClass}>
          Nome que aparece
          <input name="name" required placeholder="Sua Empresa" className={inputClass} />
        </label>
        <button type="submit" disabled={disabled || pending} className={buttonClass}>
          Cadastrar remetente
        </button>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}
