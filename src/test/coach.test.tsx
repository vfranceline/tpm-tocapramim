import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeed } from "@/data/demo";
import { CoachWorkspace } from "@/features/tpm/coach";
import { DemoProvider } from "@/features/tpm/store";

afterEach(() => {
  cleanup();
});

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...props }: { children: ReactNode; to?: string }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
  ClientOnly: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

describe("CoachWorkspace", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders dynamic --load-width for arbitrary load values and dynamic roster counts", () => {
    const seed = createSeed();
    const customState = {
      ...seed,
      athletes: [
        { ...seed.athletes[0]!, load: 105 },
        { ...seed.athletes[1]!, load: 135 },
        { ...seed.athletes[2]!, load: 210 },
      ],
    };
    localStorage.setItem("tpm-demo-v1", JSON.stringify(customState));

    render(
      <DemoProvider>
        <CoachWorkspace />
      </DemoProvider>,
    );

    const bar105 = screen.getByRole("progressbar", { name: /Carga relativa de 105%/i });
    expect(bar105).toHaveStyle({ "--load-width": "75%" });

    const bar135 = screen.getByRole("progressbar", { name: /Carga relativa de 135%/i });
    expect(bar135).toHaveStyle({ "--load-width": "96%" });

    const bar210 = screen.getByRole("progressbar", { name: /Carga relativa de 210%/i });
    expect(bar210).toHaveStyle({ "--load-width": "100%" });

    expect(screen.getByText("3 atletas")).toBeInTheDocument();
    expect(screen.getByText("3 de 3 atletas · Base Sub-20")).toBeInTheDocument();
  });

  it("logs access with real athleteId when clicking Ver atleta in the alerts tab", () => {
    const seed = createSeed();
    localStorage.setItem(
      "tpm-demo-v1",
      JSON.stringify({
        ...seed,
        alerts: [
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

    render(
      <DemoProvider>
        <CoachWorkspace />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Alertas/i }));

    const viewButtons = screen.getAllByRole("button", { name: /Ver atleta/i });
    fireEvent.click(viewButtons[0]!);

    const stored = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
      accessLog?: { athleteId: string; viewer: string }[];
    };
    expect(
      stored.accessLog?.some(
        (entry) => entry.athleteId === "dandara" && entry.viewer.includes("Marcos Lima"),
      ),
    ).toBe(true);
  });

  it("switches chart parameters and announces the filtered roster count", () => {
    render(
      <DemoProvider>
        <CoachWorkspace />
      </DemoProvider>,
    );

    expect(
      screen.getByRole("region", { name: "Parâmetros funcionais do elenco" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Carga da semana \(%\) · Exibindo 4 de 4 atletas/)).toHaveAttribute(
      "aria-live",
      "polite",
    );

    fireEvent.click(screen.getByRole("button", { name: "Status funcional" }));
    expect(screen.getByText(/Status funcional · Exibindo 4 de 4 atletas/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Disponibilidade esportiva" }));
    expect(
      screen.getByText(/Disponibilidade esportiva · Exibindo 4 de 4 atletas/),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Filtrar por status" }), {
      target: { value: "Atenção" },
    });
    expect(screen.getByText(/Exibindo 1 de 4 atletas/)).toBeInTheDocument();
  });

  it("shows filtered chart summary, handles an empty filter, and audits table drill-down", () => {
    const seed = createSeed();
    const customState = {
      ...seed,
      athletes: seed.athletes.map((athlete) => ({ ...athlete, status: "Estável" as const })),
    };
    localStorage.setItem("tpm-demo-v1", JSON.stringify(customState));

    render(
      <DemoProvider>
        <CoachWorkspace />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ver resumo em tabela" }));
    expect(
      screen.getByRole("table", { name: "Resumo da carga da semana por atleta" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("table", { name: "Resumo da carga da semana por atleta" })).getByText(
        `${seed.athletes[0]!.load}%`,
      ),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Filtrar por status" }), {
      target: { value: "Atenção" },
    });
    expect(
      within(screen.getByRole("region", { name: "Parâmetros funcionais do elenco" })).getByText(
        "Nenhuma atleta com este status.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Exibindo 0 de 4 atletas/)).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Filtrar por status" }), {
      target: { value: "all" },
    });

    fireEvent.click(
      within(screen.getByRole("table", { name: "Resumo da carga da semana por atleta" })).getByRole(
        "button",
        { name: new RegExp(seed.athletes[0]!.name) },
      ),
    );
    expect(screen.getByText("Um olhar para a atleta")).toBeInTheDocument();

    const stored = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
      accessLog?: { athleteId: string; event: string }[];
    };
    expect(
      stored.accessLog?.some(
        (entry) => entry.athleteId === seed.athletes[0]!.id && entry.event === "viewed",
      ),
    ).toBe(true);
  });
});
