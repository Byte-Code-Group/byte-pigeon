const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha não conferem.",
  INVALID_EMAIL: "Confira o e-mail.",
  PASSWORD_TOO_SHORT: "A senha precisa ter pelo menos 8 caracteres.",
  PASSWORD_TOO_LONG: "Essa senha é longa demais.",
  USER_ALREADY_EXISTS: "Já existe uma conta com esse e-mail.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com esse e-mail.",
};

/** Portuguese message for a Better Auth error code. */
export function authErrorMessage(code: string | undefined): string {
  return MESSAGES[code ?? ""] ?? "Não deu para entrar. Tente de novo.";
}
