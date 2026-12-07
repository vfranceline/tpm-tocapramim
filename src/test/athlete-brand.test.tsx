import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AthleteApp } from "@/features/tpm/athlete";
import { Header } from "@/features/tpm/shared";
import { DemoProvider } from "@/features/tpm/store";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...props }: { children: ReactNode; to?: string }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
  ClientOnly: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState({}, "", "/");
});

describe("Brand navigation", () => {
  it("returns to the athlete home tab without leaving /atleta", () => {
    window.history.replaceState({}, "", "/atleta");
    render(
      <DemoProvider>
        <AthleteApp />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Histórico" }));
    fireEvent.click(screen.getByRole("button", { name: "Voltar ao início da atleta" }));

    expect(window.location.pathname).toBe("/atleta");
    expect(screen.getByRole("heading", { name: /olá,/i })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Aba Início selecionada.");
  });

  it("keeps the global header brand linked to the general home page", () => {
    render(<Header />);

    expect(screen.getByRole("link", { name: "TPM — Toca Pra Mim — início" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
