"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { ActionState } from "@/server/shared/action-state";
import { FormFeedback } from "./form-feedback";
import { buttonClass, inputClass, labelClass, linkClass } from "./ui";
import { CampoSenha } from "@/components/campo-senha";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

export function AuthForm({ mode, action }: { mode: "login" | "signup"; action: Action }) {
  const [state, formAction, pending] = useActionState(action, null);
  const isSignup = mode === "signup";

  return (
    <form action={formAction} className="flex w-full flex-col gap-4">
      {isSignup && (
        <label className={labelClass}>
          Nome
          <input name="name" required autoComplete="name" className={inputClass} />
        </label>
      )}
      <label className={labelClass}>
        E-mail
        <input name="email" type="email" required autoComplete="email" className={inputClass} />
      </label>
      <label className={labelClass}>
        Senha
        <CampoSenha
          name="password"
          required
          minLength={8}
          autoComplete={isSignup ? "new-password" : "current-password"}
          className={inputClass}
        />
      </label>
      <FormFeedback state={state} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {isSignup ? "Criar conta" : "Entrar"}
      </button>
      <p className="text-center text-sm text-muted">
        {isSignup ? (
          <>
            Já tem conta? <Link href="/login" className={linkClass}>Entrar</Link>
          </>
        ) : (
          <>
            Primeira vez aqui? <Link href="/signup" className={linkClass}>Criar uma conta</Link>
          </>
        )}
      </p>
    </form>
  );
}
