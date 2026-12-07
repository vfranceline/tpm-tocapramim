import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AthleteApp } from "@/features/tpm/athlete";
import { CoachWorkspace } from "@/features/tpm/coach";
import { buildCycleFatigueSummary } from "@/features/tpm/shared";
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

describe("buildCycleFatigueSummary", () => {
  it("groups fatigue and recovery averages across canonical cycle phases and unrecorded checks", () => {
    const summary = buildCycleFatigueSummary([
      { fatigue: 4, recovery: 2, cycle: "Fase: Menstrual", cyclePhase: "Menstrual" },
      { fatigue: 2, recovery: 4, cycle: "Fase: Menstrual", cyclePhase: "Menstrual" },
      { fatigue: 2, recovery: 5, cycle: "Fase: Folicular", cyclePhase: "Folicular" },
      { fatigue: 3, recovery: 4, cycle: "Fase: Ovulatória", cyclePhase: "Ovulatória" },
      { fatigue: 5, recovery: 1, cycle: "Fase: Lútea", cyclePhase: "Lútea" },
      { fatigue: 3, recovery: 3, cycle: "", cyclePhase: "" },
      {
        fatigue: 1,
        recovery: 5,
        cycle: "Fase: Não sei / prefiro não informar",
        cyclePhase: "Não sei / prefiro não informar",
      },
    ]);

    expect(summary.hasInformedPhase).toBe(true);
    expect(summary.totalInformed).toBe(5);
    expect(summary.buckets).toEqual([
      {
        phase: "Menstrual",
        shortLabel: "Menstrual",
        count: 2,
        fatigueAvg: 3,
        recoveryAvg: 3,
      },
      {
        phase: "Folicular",
        shortLabel: "Folicular",
        count: 1,
        fatigueAvg: 2,
        recoveryAvg: 5,
      },
      {
        phase: "Ovulatória",
        shortLabel: "Ovulatória",
        count: 1,
        fatigueAvg: 3,
        recoveryAvg: 4,
      },
      {
        phase: "Lútea",
        shortLabel: "Lútea",
        count: 1,
        fatigueAvg: 5,
        recoveryAvg: 1,
      },
      {
        phase: "Não informada",
        shortLabel: "Não inf.",
        count: 2,
        fatigueAvg: 2,
        recoveryAvg: 4,
      },
    ]);
  });

  it("reports empty state when no check-in has an informed cycle phase", () => {
    const summary = buildCycleFatigueSummary([
      { fatigue: 3, recovery: 2, cycle: "", cyclePhase: "" },
      {
        fatigue: 4,
        recovery: 2,
        cycle: "Fase: Não sei / prefiro não informar",
        cyclePhase: "Não sei / prefiro não informar",
      },
    ]);

    expect(summary.hasInformedPhase).toBe(false);
    expect(summary.totalInformed).toBe(0);
  });
});

describe("CycleFatigueChart in AthleteApp history tab", () => {
  it("shows a non-pressuring empty state with optional check-in shortcut when athlete has no cycle phases", () => {
    render(
      <DemoProvider>
        <AthleteApp />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Histórico" }));

    const chartRegion = screen.getByRole("region", {
      name: "Fadiga e recuperação por fase do ciclo",
    });
    expect(chartRegion).toBeInTheDocument();
    expect(
      within(chartRegion).getByText(/Você ainda não registrou fases do ciclo/i),
    ).toBeInTheDocument();

    const optionalCta = within(chartRegion).getByRole("button", {
      name: /Registrar no check-in \(opcional\)/i,
    });
    fireEvent.click(optionalCta);

    expect(screen.getByRole("heading", { name: "Como você acordou?" })).toBeInTheDocument();
  });

  it("renders chart, non-color legend, accessible summary table, and non-diagnostic disclaimer for seeded phases", () => {
    render(
      <DemoProvider>
        <AthleteApp />
      </DemoProvider>,
    );

    fireEvent.change(screen.getByLabelText("Selecionar atleta da demonstração"), {
      target: { value: "dandara" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Histórico" }));

    const chartRegion = screen.getByRole("region", {
      name: "Fadiga e recuperação por fase do ciclo",
    });

    expect(
      within(chartRegion).getByRole("img", {
        name: /Gráfico de fadiga média e recuperação média por fase do ciclo/i,
      }),
    ).toBeInTheDocument();
    expect(within(chartRegion).getByText(/Fadiga média \(1–5\)/i)).toBeInTheDocument();
    expect(within(chartRegion).getByText(/Recuperação média \(1–5\)/i)).toBeInTheDocument();
    expect(
      within(chartRegion).getByText(/não prevê lesões nem substitui avaliação profissional/i),
    ).toBeInTheDocument();

    const summaryToggle = within(chartRegion).getByText("Ver dados em tabela");
    fireEvent.click(summaryToggle);

    const table = within(chartRegion).getByRole("table", {
      name: /Médias de fadiga e recuperação por fase do ciclo/i,
    });
    const luteaRow = within(table).getByRole("row", { name: /Lútea/i });
    expect(within(luteaRow).getByText("3")).toBeInTheDocument();
    expect(within(luteaRow).getByText("4,0")).toBeInTheDocument();
    expect(within(luteaRow).getByText("1,0")).toBeInTheDocument();
  });

  it("masks cycle chart, table, and sensitive phase labels immediately when LGPD toggle is activated", () => {
    render(
      <DemoProvider>
        <AthleteApp />
      </DemoProvider>,
    );

    fireEvent.change(screen.getByLabelText("Selecionar atleta da demonstração"), {
      target: { value: "dandara" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Histórico" }));

    const chartRegion = screen.getByRole("region", {
      name: "Fadiga e recuperação por fase do ciclo",
    });
    const privacyToggle = within(chartRegion).getByRole("button", {
      name: "Ocultar dados do ciclo",
    });
    expect(privacyToggle).toHaveAttribute("aria-pressed", "false");
    expect(privacyToggle).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(privacyToggle);

    const revealToggle = within(chartRegion).getByRole("button", {
      name: "Mostrar dados do ciclo",
    });
    expect(revealToggle).toHaveAttribute("aria-pressed", "true");
    expect(revealToggle).toHaveAttribute("aria-expanded", "false");
    expect(within(chartRegion).getByText(/Dados do ciclo ocultos na tela/i)).toBeInTheDocument();
    expect(
      within(chartRegion).queryByRole("img", {
        name: /Gráfico de fadiga média e recuperação média por fase do ciclo/i,
      }),
    ).not.toBeInTheDocument();
    expect(within(chartRegion).queryByText("Ver dados em tabela")).not.toBeInTheDocument();
    expect(screen.getByText(/Último registro do ciclo: oculto na tela\./i)).toBeInTheDocument();
    expect(screen.getByText("Dados do ciclo ocultos na tela.")).toHaveAttribute(
      "aria-live",
      "polite",
    );

    fireEvent.click(revealToggle);
    expect(
      within(chartRegion).getByRole("img", {
        name: /Gráfico de fadiga média e recuperação média por fase do ciclo/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Dados do ciclo visíveis na tela.")).toHaveAttribute(
      "aria-live",
      "polite",
    );
  });

  it("never exposes CycleFatigueChart in the coach workspace", () => {
    render(
      <DemoProvider>
        <CoachWorkspace />
      </DemoProvider>,
    );

    expect(
      screen.queryByRole("region", { name: "Fadiga e recuperação por fase do ciclo" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Ocultar dados do ciclo/i }),
    ).not.toBeInTheDocument();
  });
});
