"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServices } from "@/server/services";
import { authErrorMessage } from "@/server/auth/error-message";
import { allow } from "@/server/auth/rate-limit";
import { toActionError, type ActionState } from "@/server/shared/action-state";

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "");
}

// Better Auth only limits its HTTP routes; these actions call it directly.
const WINDOW_MS = 15 * 60_000;
const TOO_MANY: ActionState = { ok: false, error: "Muitas tentativas. Espere alguns minutos e tente de novo." };

/** The proxy appends the real IP last; earlier entries are written by the client. */
async function clientIp() {
  return (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
}

async function run(fn: () => Promise<unknown>): Promise<ActionState> {
  try {
    await fn();
  } catch (error) {
    if (error instanceof APIError) return { ok: false, error: authErrorMessage(error.body?.code) };
    return toActionError(error);
  }
  redirect("/campaigns");
}

export async function signUp(_: ActionState, formData: FormData): Promise<ActionState> {
  if (!allow(`signup:${await clientIp()}`, 10, WINDOW_MS)) return TOO_MANY;
  return run(async () =>
    getServices().auth.api.signUpEmail({
      body: {
        name: field(formData, "name"),
        email: field(formData, "email"),
        password: field(formData, "password"),
      },
      headers: await headers(),
    }),
  );
}

export async function signIn(_: ActionState, formData: FormData): Promise<ActionState> {
  const email = field(formData, "email").trim().toLowerCase();
  const ip = await clientIp();
  if (!allow(`login:${ip}:${email}`, 8, WINDOW_MS) || !allow(`login:${ip}`, 30, WINDOW_MS)) return TOO_MANY;
  return run(async () =>
    getServices().auth.api.signInEmail({
      body: { email: field(formData, "email"), password: field(formData, "password") },
      headers: await headers(),
    }),
  );
}

export async function signOut() {
  await getServices().auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
