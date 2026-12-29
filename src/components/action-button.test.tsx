import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ActionButton } from "./action-button";

it("runs the action and shows its result", async () => {
  const action = vi.fn().mockResolvedValue({ ok: true, message: "Teste enviado." });
  render(<ActionButton action={action} busy="Enviando">Enviar teste para mim</ActionButton>);

  await userEvent.click(screen.getByRole("button", { name: "Enviar teste para mim" }));

  expect(action).toHaveBeenCalledOnce();
  expect(await screen.findByRole("status")).toHaveTextContent("Teste enviado.");
});

it("does nothing while disabled", async () => {
  const action = vi.fn();
  render(<ActionButton action={action} busy="Enviando" disabled>Enviar para 2 pessoas</ActionButton>);
  await userEvent.click(screen.getByRole("button"));
  expect(action).not.toHaveBeenCalled();
});
