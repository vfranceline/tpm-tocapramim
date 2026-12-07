import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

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

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("Athlete privacy", () => {
  it("opens privacy inside the athlete app and logs specialty-specific cycle consent", async () => {
    render(
      <DemoProvider>
        <AthleteApp />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Identidade" }));
    const trigger = screen.getByRole("button", { name: "Privacidade e LGPD" });
    expect(trigger).toHaveClass("identity-privacy-button");
    fireEvent.click(trigger);

    const phone = document.querySelector(".phone");
    expect(phone).not.toBeNull();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      within(phone as HTMLElement).getByRole("heading", { name: "Privacidade" }),
    ).toBeInTheDocument();
    expect(within(phone as HTMLElement).getByText("Check-in físico e sono")).toBeInTheDocument();
    expect(within(phone as HTMLElement).getByText("Ciclo menstrual")).toBeInTheDocument();
    expect(within(phone as HTMLElement).getByText("Lesões e condutas médicas")).toBeInTheDocument();
    expect(
      within(phone as HTMLElement).getByText("Acolhimento psicológico e nutrição"),
    ).toBeInTheDocument();
    expect(within(phone as HTMLElement).queryByRole("table")).not.toBeInTheDocument();
    expect(within(phone as HTMLElement).getByText("Nunca")).toBeInTheDocument();

    fireEvent.click(
      within(phone as HTMLElement).getByRole("switch", {
        name: "Autorizar ciclo menstrual para Nutrição Esportiva",
      }),
    );

    expect(
      await within(phone as HTMLElement).findByText(
        "Ciclo menstrual para Nutrição Esportiva: autorizado.",
      ),
    ).toHaveAttribute("aria-live", "polite");

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
        consents: Array<{ athleteId: string; cycle: Record<string, boolean> }>;
        accessLog: Array<{ event: string; dataViewed: string }>;
      };
      expect(saved.consents.find((consent) => consent.athleteId === "camila")?.cycle).toMatchObject(
        {
          medicalPhysio: false,
          psychology: false,
          nutrition: true,
        },
      );
      expect(saved.accessLog).toContainEqual(
        expect.objectContaining({
          event: "consent",
          dataViewed: "Autorização de ciclo para Nutrição Esportiva: concedida",
        }),
      );
    });
  });

  it("keeps the privacy matrix inside the phone frame without a wide table", () => {
    render(
      <DemoProvider>
        <AthleteApp />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Identidade" }));
    fireEvent.click(screen.getByRole("button", { name: "Privacidade e LGPD" }));
    const phone = document.querySelector(".phone");
    expect(phone).not.toBeNull();
    expect(
      within(phone as HTMLElement).getByRole("heading", { name: "Privacidade" }),
    ).toBeInTheDocument();
    expect(phone?.querySelectorAll(".privacy-category-card")).toHaveLength(4);
    expect(within(phone as HTMLElement).queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voltar à identidade" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Voltar à identidade" }));
    expect(
      within(phone as HTMLElement).getByRole("heading", {
        name: "Identidade de Saúde Esportiva Digital",
      }),
    ).toBeInTheDocument();
  });
});
