import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

    const stored = JSON.parse(localStorage.getItem("tpm-demo-v1") ?? "{}") as {
      accessLog?: { athleteId: string; viewer: string }[];
    };
    expect(
      stored.accessLog?.some(
        (entry) => entry.athleteId === "dandara" && entry.viewer.includes("Marcos Lima"),
      ),
    ).toBe(true);
  });
});
