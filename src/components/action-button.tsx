"use client";

import { useActionState } from "react";
import type { ActionState } from "@/server/shared/action-state";
import { FormFeedback } from "./form-feedback";
import { Icon } from "./icon";
import { buttonClass, secondaryButtonClass } from "./ui";

interface Props {
  action: (state: ActionState) => Promise<ActionState>;
  children: React.ReactNode;
  /** Label while the action runs. */
  busy: string;
  variant?: "primary" | "secondary";
  disabled?: boolean;
}

export function ActionButton({ action, children, busy, variant = "primary", disabled = false }: Props) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-4">
      <button
        type="submit"
        disabled={disabled || pending}
        className={variant === "primary" ? buttonClass : secondaryButtonClass}
      >
        {pending ? (
          <>
            <Icon name="clock" />
            {busy}
          </>
        ) : (
          children
        )}
      </button>
      <FormFeedback state={state} />
    </form>
  );
}
