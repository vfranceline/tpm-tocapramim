import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { selectForProfile, type DemoState } from "@/data/demo";
import { HealthWorkspace } from "@/features/tpm/health";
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
});

describe("PsychologyView in /saude", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders explainable signals, hides confidential notes when switching to Fisioterapeuta, and sends only sanitized guidance to coach", async () => {
    render(
      <DemoProvider>
        <HealthWorkspace initialSpecialty="psychology" />
      </DemoProvider>,
    );

    const sidebar = document.querySelector(".sidebar") as HTMLElement;
    expect(within(sidebar).getByText("Psi. Mariana Costa")).toBeInTheDocument();
    expect(within(sidebar).getByText("Psicóloga Esportiva")).toBeInTheDocument();

    expect(
      screen.getByText(
        "Sigilo profissional ativo: notas de acolhimento ficam restritas à Psicologia Esportiva.",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Sinais emocionais pedem escuta, não rótulo\./).length).toBeGreaterThan(
      0,
    );
    expect(screen.getAllByText(/Critérios transparentes observados/).length).toBeGreaterThan(0);

    fireEvent.click(within(sidebar).getByRole("button", { name: /^Atletas$/ }));
    fireEvent.click(screen.getAllByRole("button", { name: /Abrir acompanhamento/ })[0]!);

    expect(screen.getByText(/Diário confidencial de acolhimento/)).toBeInTheDocument();

    const privateNote = "Relato sigiloso: atleta expressou receio de perder espaço após semana intensa.";
    const sanitizedText =
      "Manter previsibilidade de rotina e reduzir estímulos táticos longos nesta semana.";

    fireEvent.change(screen.getByLabelText(/Indicadores emocionais/), {
      target: { value: "Autocobrança, sono leve" },
    });
    fireEvent.change(screen.getByLabelText(/Nota sigilosa de atendimento \(somente Psicologia\)/), {
      target: { value: privateNote },
    });
    fireEvent.change(
      screen.getByLabelText(
        /Orientação socioemocional funcional para a Comissão \(opcional e sem dados clínicos\)/,
      ),
      {
        target: { value: sanitizedText },
      },
    );

    fireEvent.submit(screen.getByRole("button", { name: "Salvar atendimento" }).closest("form")!);

    expect(await screen.findByText(privateNote)).toBeInTheDocument();

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as DemoState;
      const coachView = selectForProfile(stored, "coach");
      expect(coachView.functional.some((item) => item.guidance === sanitizedText)).toBe(true);
      expect(JSON.stringify(coachView)).not.toContain(privateNote);
    });

    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    fireEvent.change(screen.getByLabelText("Perfil clínico ativo"), {
      target: { value: "physio" },
    });

    expect(within(sidebar).getByText("Dra. Helena Duarte")).toBeInTheDocument();
    expect(screen.queryByText(privateNote)).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        "Sigilo profissional ativo: notas de acolhimento ficam restritas à Psicologia Esportiva.",
      ),
    ).not.toBeInTheDocument();
  });
});
