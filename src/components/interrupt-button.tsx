"use client";

import { useRef } from "react";
import type { ActionState } from "@/server/shared/action-state";
import { ActionButton } from "./action-button";
import { formatPeople } from "./format";
import { panelTitleClass, secondaryButtonClass } from "./ui";

interface Props {
  action: (state: ActionState) => Promise<ActionState>;
  received: number;
  remaining: number;
}

export function InterruptButton({ action, received, remaining }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" className={secondaryButtonClass} onClick={() => dialog.current?.showModal()}>
        Interromper envio
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="interrupt-title"
        className="m-auto max-w-md rounded-xl border bg-panel p-6 text-ink backdrop:bg-black/50"
      >
        <h2 id="interrupt-title" className={panelTitleClass}>Interromper o envio?</h2>
        <p className="mt-2 text-sm text-muted">
          Já receberam: {formatPeople(received)}. Ainda não receberam: {formatPeople(remaining)}. Quem já
          recebeu continua com o e-mail. Você pode continuar o envio depois.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className={secondaryButtonClass} onClick={() => dialog.current?.close()}>
            Continuar enviando
          </button>
          <ActionButton action={action} busy="Interrompendo">Interromper</ActionButton>
        </div>
      </dialog>
    </>
  );
}
