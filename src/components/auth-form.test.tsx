import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AuthForm } from "./auth-form";

describe("AuthForm", () => {
  it("asks for name only on sign up", () => {
    const { rerender } = render(<AuthForm mode="signup" action={vi.fn()} />);
    expect(screen.getByLabelText(/nome/i)).toBeInTheDocument();

    rerender(<AuthForm mode="login" action={vi.fn()} />);
    expect(screen.queryByLabelText(/nome/i)).not.toBeInTheDocument();
  });

  it("submits credentials and shows errors", async () => {
    const action = vi.fn().mockResolvedValue({ ok: false, error: "E-mail ou senha não conferem." });
    render(<AuthForm mode="login" action={action} />);

    await userEvent.type(screen.getByLabelText(/e-mail/i), "ana@example.com");
    await userEvent.type(screen.getByLabelText(/senha/i, { selector: "input" }), "secret123");
    await userEvent.click(screen.getByRole("button", { name: /entrar/i }));

    const formData: FormData = action.mock.calls[0][1];
    expect(formData.get("email")).toBe("ana@example.com");
    expect(formData.get("password")).toBe("secret123");
    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha não conferem.");
  });

  it("links to the other mode", () => {
    render(<AuthForm mode="login" action={vi.fn()} />);
    expect(screen.getByRole("link", { name: /criar uma conta/i })).toHaveAttribute("href", "/signup");
  });
});
