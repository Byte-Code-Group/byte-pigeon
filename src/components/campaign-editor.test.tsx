import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CampaignEditor } from "./campaign-editor";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const initial = { senderId: "s1", name: "", subject: "", preheader: "", html: "", text: "" };
const senders = [
  { id: "s1", name: "Loja", email: "news@acme.com" },
  { id: "s2", name: "Ofertas", email: "deals@acme.com" },
];

function setup(save = vi.fn().mockResolvedValue({ ok: true })) {
  const view = render(<CampaignEditor initial={initial} senders={senders} save={save} nextHref="/next" />);
  return { save, ...view };
}

describe("CampaignEditor", () => {
  beforeEach(() => push.mockClear());

  it("saves everything before moving to the next step", async () => {
    const { save } = setup();
    await userEvent.click(screen.getByRole("combobox", { name: /Remetente/ }));
    await userEvent.click(within(screen.getByRole("listbox", { hidden: true })).getByRole("option", { name: /Ofertas/, hidden: true }));
    await userEvent.type(screen.getByLabelText("Nome da campanha"), "Verão");
    await userEvent.type(screen.getByLabelText("Assunto"), "Chegou");
    await userEvent.type(screen.getByLabelText("Texto de apoio"), "Frete");
    await userEvent.type(screen.getByLabelText("Texto"), "Oi");
    await userEvent.click(screen.getByRole("button", { name: "Escolher lista" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/next"));
    expect(save).toHaveBeenLastCalledWith({
      senderId: "s2", name: "Verão", subject: "Chegou", preheader: "Frete", html: "", text: "Oi",
    });
    expect(screen.getByText("6 de 50 caracteres")).toBeInTheDocument();
  });

  it("autosaves while typing", async () => {
    const { save } = setup();
    await userEvent.type(screen.getByLabelText("Assunto"), "Oi");
    await waitFor(() => expect(save).toHaveBeenCalledWith({ ...initial, subject: "Oi" }), { timeout: 2000 });
    expect(await screen.findByText("Rascunho salvo")).toBeInTheDocument();
  });

  it("saves the last keystrokes when leaving the page", async () => {
    const { save, unmount } = setup();
    await userEvent.type(screen.getByLabelText("Assunto"), "Oi");
    unmount();
    expect(save).toHaveBeenCalledWith({ ...initial, subject: "Oi" });
  });

  it("stays on the page and retries when saving fails", async () => {
    const { save } = setup(vi.fn().mockResolvedValueOnce({ ok: false, error: "Sem conexão" }).mockResolvedValue({ ok: true }));
    await userEvent.type(screen.getByLabelText("Assunto"), "O");
    await userEvent.click(screen.getByRole("button", { name: "Escolher lista" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sem conexão");
    expect(push).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Escolher lista" }));
    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(save).toHaveBeenLastCalledWith({ ...initial, subject: "O" });
  });
});
