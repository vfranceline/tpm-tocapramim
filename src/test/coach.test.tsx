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
    // Keep only dandara as alert-status to isolate this test
    const athletes = seed.athletes.map((a) =>
      a.id === "camila" ? { ...a, status: "Estável" as const } : a,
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

  it("opens drawer with athlete name when clicking status badge in roster", () => {
    render(
      <DemoProvider>
        <CoachWorkspace />
      </DemoProvider>,
    );
    const statusBtn = screen.getByRole("button", {
      name: /Status Atenção — abrir Um olhar para a atleta de Camila S\./i,
    });
    fireEvent.click(statusBtn);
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
    const statusBtn = screen.getByRole("button", {
      name: /Status .* abrir Um olhar para a atleta de Dandara L\./i,
    });
    fireEvent.click(statusBtn);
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
    const statusBtn = screen.getByRole("button", {
      name: /Status Atenção — abrir Um olhar para a atleta de Camila S\./i,
    });
    fireEvent.click(statusBtn);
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
    const statusButtons = screen.getAllByRole("button", { name: /abrir Um olhar para a atleta de/i });
    expect(statusButtons.length).toBeGreaterThan(0);
    const labels = statusButtons.map((b) => b.getAttribute("aria-label") || "");
    expect(new Set(labels).size).toBe(labels.length);
    for (const btn of statusButtons) {
      expect(btn.getAttribute("aria-haspopup")).toBe("dialog");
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
    // overview
    fireEvent.click(
      screen.getByRole("button", {
        name: /Status Atenção — abrir Um olhar para a atleta de Camila S\./i,
      }),
    );
    let stored = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as any;
    expect(
      stored.accessLog?.some(
        (e: any) =>
          e.athleteId === "camila" &&
          e.viewer === "Marcos Lima · Comissão técnica" &&
          e.event === "viewed",
      ),
    ).toBe(true);
    // close
    fireEvent.keyDown(document, { key: "Escape" });
    // alerts
    fireEvent.click(screen.getByRole("button", { name: /Alertas/i }));
    fireEvent.click(
      screen.getByRole("button", {
        name: /Status .* abrir Um olhar para a atleta de Dandara L\./i,
      }),
    );
    stored = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as any;
    expect(
      stored.accessLog?.some(
        (e: any) =>
          e.athleteId === "dandara" &&
          e.viewer === "Marcos Lima · Comissão técnica" &&
          e.event === "viewed",
      ),
    ).toBe(true);
  });
});
