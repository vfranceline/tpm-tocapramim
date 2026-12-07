import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeed } from "@/data/demo";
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
});

describe("HealthWorkspace", () => {
  beforeEach(() => {
    localStorage.clear();
    const seed = createSeed();
    localStorage.setItem(
      "tpm-demo-v2",
      JSON.stringify({
        ...seed,
        alerts: [
          {
            id: "seed-alert-camila",
            athleteId: "camila",
            region: "coxa direita",
            consecutive: 3,
            loadIncrease: 24,
            sleepAverage: 5.67,
            isNew: true,
            resolved: false,
          },
          {
            id: "seed-alert-dandara",
            athleteId: "dandara",
            region: "posterior da coxa",
            consecutive: 3,
            loadIncrease: 12,
            sleepAverage: 5.6,
            isNew: true,
            resolved: false,
          },
        ],
      }),
    );
  });

  it("displays real athlete number/position, dynamic region history, and re-enables providencia form on edit", () => {
    render(
      <DemoProvider>
        <HealthWorkspace />
      </DemoProvider>,
    );

    expect(screen.getByText("#07 · Meio-campista")).toBeInTheDocument();
    expect(screen.getByText("#11 · Ponta")).toBeInTheDocument();
    expect(screen.queryByText(/Jogadora A/i)).not.toBeInTheDocument();

    const alertButtons = screen.getAllByRole("button", { name: /Ver alerta/i });
    fireEvent.click(alertButtons[0]!);

    expect(screen.getByText("posterior da coxa")).toBeInTheDocument();
    expect(screen.getByText("Sem lesão prévia registrada na região")).toBeInTheDocument();

    const noteInput = screen.getByLabelText("Nota do atendimento");
    fireEvent.change(noteInput, { target: { value: "Avaliação inicial registrada." } });

    const submitButton = screen.getByRole("button", { name: /Salvar providência/i });
    fireEvent.click(submitButton);

    expect(screen.getByRole("button", { name: /Providência salva/i })).toBeDisabled();

    fireEvent.change(noteInput, { target: { value: "Avaliação atualizada." } });
    expect(screen.getByRole("button", { name: /Salvar providência/i })).toBeEnabled();
  });

  it("shows logged athlete foods in the nutrition context", async () => {
    const seed = createSeed();
    seed.foodLogs.push({
      id: "food-camila",
      athleteId: "camila",
      date: new Date().toISOString().slice(0, 10),
      window: "pre-training",
      items: [{ foodId: "banana", quantity: 1, unit: "unidade" }],
    });
    localStorage.setItem("tpm-demo-v2", JSON.stringify(seed));

    render(
      <DemoProvider>
        <HealthWorkspace initialSpecialty="nutrition" />
      </DemoProvider>,
    );

    expect(await screen.findByText("Alimentação registrada")).toBeInTheDocument();
    expect(screen.getByText("Banana · 1 unidade")).toBeInTheDocument();
    expect(screen.getByText("Pré-treino")).toBeInTheDocument();
  });

  it("logs real athleteId in accessLog and syncs ClinicalRecordForm when opening Beatriz M. or Dandara L.", () => {
    render(
      <DemoProvider>
        <HealthWorkspace />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /^Elenco Clínico$/i }));

    const viewButtons = screen.getAllByRole("button", { name: /Ver ficha da atleta/i });
    fireEvent.click(viewButtons[1]!);

    fireEvent.click(screen.getByRole("button", { name: /Novo registro/i }));
    const statusSelect = screen.getByLabelText("Status");
    expect((statusSelect as HTMLSelectElement).value).toBe("Estável");

    const stored = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
      accessLog?: { athleteId: string }[];
    };
    expect(stored.accessLog?.some((entry) => entry.athleteId === "beatriz")).toBe(true);
  });

  it("displays pain triage by region, ACWR badges, and enforces medicalPhysio cycle consent lock", () => {
    const seed = createSeed();
    const camilaLastCheck = seed.checkIns.filter((c) => c.athleteId === "camila").at(-1)!;
    camilaLastCheck.cycle = "Fase lútea · cólica leve";
    localStorage.setItem("tpm-demo-v2", JSON.stringify(seed));

    render(
      <DemoProvider>
        <HealthWorkspace initialSpecialty="medical" />
      </DemoProvider>,
    );

    expect(screen.getByText("Triagem de dor por região")).toBeInTheDocument();
    expect(screen.getByText(/1\.47/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Elenco Clínico$/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /Ver ficha da atleta/i })[0]!);

    expect(screen.getByText("Lesão muscular na coxa direita")).toBeInTheDocument();
    expect(screen.getByText("Sem autorização da atleta")).toBeInTheDocument();
    expect(screen.queryByText("Fase lútea · cólica leve")).not.toBeInTheDocument();

    cleanup();

    const consentedSeed = createSeed();
    consentedSeed.checkIns.filter((c) => c.athleteId === "camila").at(-1)!.cycle =
      "Fase lútea · cólica leve";
    consentedSeed.consents = consentedSeed.consents.map((c) =>
      c.athleteId === "camila" ? { ...c, cycle: { ...c.cycle, medicalPhysio: true } } : c,
    );
    localStorage.setItem("tpm-demo-v2", JSON.stringify(consentedSeed));

    render(
      <DemoProvider>
        <HealthWorkspace initialSpecialty="physio" />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /^Elenco Clínico$/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /Ver ficha da atleta/i })[0]!);

    expect(screen.queryByText("Sem autorização da atleta")).not.toBeInTheDocument();
    expect(screen.getAllByText("Fase lútea · cólica leve").length).toBeGreaterThan(0);
  });

  it("opens load report from Relatórios de Carga and shows accessible alert when popup is blocked", () => {
    const writeSpy = vi.fn();
    const closeSpy = vi.fn();
    const openSpy = vi
      .spyOn(window, "open")
      .mockReturnValueOnce(null)
      .mockReturnValueOnce({
        opener: {},
        document: { write: writeSpy, close: closeSpy },
      } as unknown as Window);

    render(
      <DemoProvider>
        <HealthWorkspace />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /^Relatórios de Carga$/i }));
    const reportButtons = screen.getAllByRole("button", { name: /Abrir relatório em nova aba/i });

    fireEvent.click(reportButtons[0]!);
    expect(screen.getByRole("alert")).toHaveTextContent(/bloqueada pelo navegador/i);

    fireEvent.click(reportButtons[0]!);
    expect(writeSpy).toHaveBeenCalledTimes(1);
    expect(writeSpy.mock.calls[0]?.[0]).toContain("Histórico de lesões");
    expect(writeSpy.mock.calls[0]?.[0]).toContain("ACWR (Aguda / Crônica)");
    expect(closeSpy).toHaveBeenCalledTimes(1);

    openSpy.mockRestore();
  });
});
