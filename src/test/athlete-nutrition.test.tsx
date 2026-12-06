import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSeed } from "@/data/demo";
import { AthleteApp } from "@/features/tpm/athlete";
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

function renderAthlete() {
  return render(
    <DemoProvider>
      <AthleteApp />
    </DemoProvider>,
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("AthleteApp nutrition tab", () => {
  it("renders 5 slots in .bottom-nav in the expected order and opens Alimentação", () => {
    renderAthlete();

    const nav = screen.getByRole("navigation", { name: "Navegação da atleta" });
    const buttons = nav.querySelectorAll("button");
    expect(buttons).toHaveLength(5);
    expect(Array.from(buttons).map((btn) => btn.textContent?.trim())).toEqual([
      "Início",
      "Check-in",
      "Alimentação",
      "Histórico",
      "Identidade",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));

    expect(screen.getByRole("heading", { name: "Sua energia em campo" })).toBeInTheDocument();
    expect(screen.getByText("1.8L / 2.5L")).toBeInTheDocument();
    expect(screen.getByText("Semana de carga alta · prioridade em reposição")).toBeInTheDocument();
    expect(screen.getByText(/Pré-treino · 60 a 90 min antes/)).toBeInTheDocument();
    expect(screen.getByText(/Pós-treino · até 45 min após/)).toBeInTheDocument();
    expect(
      screen.getByText(/Ainda não há um plano individual publicado por Nut\. Sofia Ribeiro/),
    ).toBeInTheDocument();
    const nutritionPanel = document.querySelector(".athlete-nutrition");
    expect(nutritionPanel).not.toBeNull();
    expect(nutritionPanel?.textContent).toMatch(
      /O TPM identifica padrões e apoia decisões\. Não substitui avaliação profissional\./,
    );
    expect(nutritionPanel?.textContent).not.toMatch(/déficit|kcal|calorias|emagrec|peso/i);
  });

  it("displays published nutrition plans and logged hydration from demo state", () => {
    const seeded = createSeed();
    seeded.nutritionPlans.push({
      id: "plan-1",
      athleteId: "camila",
      date: "06 dez · 10:00",
      authorName: "Nut. Sofia Ribeiro",
      title: "Reposição em semana intensa",
      plan: "Incluir lanche com fruta e pão 60 min antes do treino.",
    });
    seeded.hydrationLogs.push({
      id: "hyd-1",
      athleteId: "camila",
      date: "2026-12-06T10:00:00.000Z",
      amountMl: 2100,
    });
    localStorage.setItem("tpm-demo-v2", JSON.stringify(seeded));

    renderAthlete();
    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));

    expect(screen.getByText("2.1L / 2.5L")).toBeInTheDocument();
    expect(screen.getByText("Reposição em semana intensa")).toBeInTheDocument();
    expect(
      screen.getByText("Incluir lanche com fruta e pão 60 min antes do treino."),
    ).toBeInTheDocument();
  });
});
