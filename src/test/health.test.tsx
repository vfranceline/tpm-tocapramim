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
      "tpm-demo-v1",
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

  it("logs real athleteId in accessLog and syncs ClinicalRecordForm when opening Beatriz M. or Dandara L.", () => {
    render(
      <DemoProvider>
        <HealthWorkspace />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /^Atletas$/i }));

    const viewButtons = screen.getAllByRole("button", { name: /Ver ficha da atleta/i });
    fireEvent.click(viewButtons[1]!);

    fireEvent.click(screen.getByRole("button", { name: /Novo registro/i }));
    const statusSelect = screen.getByLabelText("Status");
    expect((statusSelect as HTMLSelectElement).value).toBe("Estável");

    const stored = JSON.parse(localStorage.getItem("tpm-demo-v1") ?? "{}") as {
      accessLog?: { athleteId: string }[];
    };
    expect(stored.accessLog?.some((entry) => entry.athleteId === "beatriz")).toBe(true);
  });
});
