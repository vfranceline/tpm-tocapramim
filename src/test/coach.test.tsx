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

    expect(screen.getByRole("progressbar", { name: /Carga relativa de 105%/i })).toHaveStyle({
      "--load-width": "75%",
    });
    expect(screen.getByRole("progressbar", { name: /Carga relativa de 135%/i })).toHaveStyle({
      "--load-width": "96%",
    });
    expect(screen.getByRole("progressbar", { name: /Carga relativa de 210%/i })).toHaveStyle({
      "--load-width": "100%",
    });
    expect(screen.getByText("3 atletas")).toBeInTheDocument();
  });

  it("logs access with real athleteId when clicking Ver atleta in alerts tab", () => {
    const seed = createSeed();
    const athletes = seed.athletes.map((athlete) =>
      athlete.id === "camila" ? { ...athlete, status: "Estável" as const } : athlete,
    );
    localStorage.setItem(
      "tpm-demo-v2",
      JSON.stringify({
        ...seed,
        athletes,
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
    fireEvent.click(screen.getAllByRole("button", { name: /Ver atleta/i })[0]!);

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
    expect(screen.getByText(/Carga da semana \(%\) · Exibindo 15 de 15 atletas/)).toHaveAttribute(
      "aria-live",
      "polite",
    );
    fireEvent.click(screen.getByRole("button", { name: "Status funcional" }));
    expect(screen.getByText(/Status funcional · Exibindo 15 de 15 atletas/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver resumo em tabela" }));
    const statusTable = screen.getByRole("table", {
      name: "Status funcional no elenco exibido",
    });
    const attentionRow = within(statusTable).getByRole("row", { name: /Atenção/ });
    expect(within(attentionRow).getByText("20%")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Disponibilidade esportiva" }));
    expect(
      screen.getByText(/Disponibilidade esportiva · Exibindo 15 de 15 atletas/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("table", { name: "Disponibilidade esportiva no elenco exibido" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Filtrar por status" }), {
      target: { value: "Atenção" },
    });
    expect(screen.getByText(/Exibindo 3 de 15 atletas/)).toBeInTheDocument();
  });

  it("shows filtered chart summary, handles an empty filter, and audits table drill-down", () => {
    const seed = createSeed();
    localStorage.setItem(
      "tpm-demo-v1",
      JSON.stringify({
        ...seed,
        athletes: seed.athletes.map((athlete) => ({ ...athlete, status: "Estável" as const })),
      }),
    );

    render(
      <DemoProvider>
        <CoachWorkspace />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ver resumo em tabela" }));
    const table = screen.getByRole("table", {
      name: "Resumo da carga da semana por atleta",
    });
    expect(within(table).getByText(`${seed.athletes[0]!.load}%`)).toBeInTheDocument();

    fireEvent.click(
      within(table).getByRole("button", {
        name: new RegExp(seed.athletes[0]!.name),
      }),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Um olhar para a atleta")).toBeInTheDocument();
    const stored = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
      accessLog?: { athleteId: string; event: string }[];
    };
    expect(
      stored.accessLog?.some(
        (entry) => entry.athleteId === seed.athletes[0]!.id && entry.event === "viewed",
      ),
    ).toBe(true);

    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.change(screen.getByRole("combobox", { name: "Filtrar por status" }), {
      target: { value: "Atenção" },
    });
    expect(
      within(screen.getByRole("region", { name: "Parâmetros funcionais do elenco" })).getByText(
        "Nenhuma atleta com este status.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Exibindo 0 de 15 atletas/)).toBeInTheDocument();
  });

  it("opens drawer with athlete name when clicking status badge in roster", () => {
    render(
      <DemoProvider>
        <CoachWorkspace />
      </DemoProvider>,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: /Status Atenção — abrir Um olhar para a atleta de Camila S\./i,
      }),
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText("Um olhar para a atleta")).toBeInTheDocument();
    expect(within(dialog).getByText("Camila S.")).toBeInTheDocument();
  });

  it("opens drawer when clicking status badge in alerts tab", () => {
    const seed = createSeed();
    localStorage.setItem(
      "tpm-demo-v2",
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
    fireEvent.click(
      screen.getByRole("button", {
        name: /Status .* abrir Um olhar para a atleta de Dandara L\./i,
      }),
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText("Dandara L.")).toBeInTheDocument();
  });

  it("status badge inside drawer has no role button", () => {
    render(
      <DemoProvider>
        <CoachWorkspace />
      </DemoProvider>,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: /Status Atenção — abrir Um olhar para a atleta de Camila S\./i,
      }),
    );
    const dialog = screen.getByRole("dialog");
    const badge = within(dialog).getByText("Atenção");
    expect(badge.tagName.toLowerCase()).toBe("span");
    expect(badge.closest("button")).toBeNull();
  });

  it("status badges have aria-haspopup dialog and distinct aria-labels", () => {
    render(
      <DemoProvider>
        <CoachWorkspace />
      </DemoProvider>,
    );
    const statusButtons = screen.getAllByRole("button", {
      name: /abrir Um olhar para a atleta de/i,
    });
    expect(statusButtons.length).toBeGreaterThan(0);
    const labels = statusButtons.map((button) => button.getAttribute("aria-label") || "");
    expect(new Set(labels).size).toBe(labels.length);
    for (const button of statusButtons) {
      expect(button.getAttribute("aria-haspopup")).toBe("dialog");
    }
  });

  it("logs accessLog via StatusBadge clicks in overview and alerts", () => {
    const seed = createSeed();
    localStorage.setItem(
      "tpm-demo-v2",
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

    fireEvent.click(
      screen.getByRole("button", {
        name: /Status Atenção — abrir Um olhar para a atleta de Camila S\./i,
      }),
    );
    let stored = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
      accessLog?: { athleteId: string; viewer: string; event: string }[];
    };
    expect(
      stored.accessLog?.some(
        (entry) =>
          entry.athleteId === "camila" &&
          entry.viewer === "Marcos Lima · Comissão técnica" &&
          entry.event === "viewed",
      ),
    ).toBe(true);

    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: /Alertas/i }));
    fireEvent.click(
      screen.getByRole("button", {
        name: /Status .* abrir Um olhar para a atleta de Dandara L\./i,
      }),
    );
    stored = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
      accessLog?: { athleteId: string; viewer: string; event: string }[];
    };
    expect(
      stored.accessLog?.some(
        (entry) =>
          entry.athleteId === "dandara" &&
          entry.viewer === "Marcos Lima · Comissão técnica" &&
          entry.event === "viewed",
      ),
    ).toBe(true);
  });
});
