import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AthleteApp } from "@/features/tpm/athlete";
import { CoachWorkspace } from "@/features/tpm/coach";
import { HealthWorkspace } from "@/features/tpm/health";
import { DemoProvider } from "@/features/tpm/store";
import { createSeed, updateCycleConsent } from "@/data/demo";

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

  it("shows non-diagnostic hormonal fatigue care card in athlete home/history with shortcut to LGPD privacy", () => {
    render(
      <DemoProvider>
        <AthleteApp />
      </DemoProvider>,
    );

    fireEvent.change(screen.getByLabelText("Selecionar atleta da demonstração"), {
      target: { value: "dandara" },
    });

    const homeCard = screen.getByRole("article", { name: "Cuidado com fadiga no ciclo" });
    expect(homeCard).toBeInTheDocument();
    expect(within(homeCard).getByText(/não constitui diagnóstico médico/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Histórico" }));
    expect(
      screen.getByRole("article", { name: "Cuidado com fadiga no ciclo" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Revisar permissões em Privacidade e LGPD/i }),
    );
    expect(screen.getByRole("heading", { name: "Privacidade" })).toBeInTheDocument();
    expect(screen.getByText("Aba Privacidade selecionada.")).toHaveAttribute("aria-live", "polite");
    expect(screen.getByRole("button", { name: "Voltar ao histórico" })).toBeInTheDocument();
  });

  it("enforces cycle consent, access logging, and immediate revocation across health and coach views", async () => {
    // 1. Without consent: Health shows LockedCycle and never displays hormonal fatigue signal
    render(
      <DemoProvider>
        <HealthWorkspace initialSpecialty="physio" />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /^Elenco Clínico$/i }));
    const viewButtons = screen.getAllByRole("button", { name: /Ver ficha da atleta/i });
    fireEvent.click(viewButtons[3]!); // Dandara L.

    expect(screen.getByText("Sem autorização da atleta")).toBeInTheDocument();
    expect(screen.queryByText("Fadiga associada ao ciclo hormonal")).not.toBeInTheDocument();
    cleanup();

    // 2. With consent for medicalPhysio, psychology, and nutrition: signal displays and accessLog records
    let consented = createSeed();
    consented = updateCycleConsent(consented, "dandara", "medicalPhysio", true);
    consented = updateCycleConsent(consented, "dandara", "psychology", true);
    consented = updateCycleConsent(consented, "dandara", "nutrition", true);
    localStorage.setItem("tpm-demo-v2", JSON.stringify(consented));

    render(
      <DemoProvider>
        <HealthWorkspace initialSpecialty="physio" />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /^Elenco Clínico$/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /Ver ficha da atleta/i })[3]!);

    expect(await screen.findByText("Fadiga associada ao ciclo hormonal")).toBeInTheDocument();
    expect(screen.getByText(/não constitui diagnóstico médico/i)).toBeInTheDocument();

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
        accessLog: Array<{ athleteId: string; dataViewed: string }>;
      };
      expect(saved.accessLog).toContainEqual(
        expect.objectContaining({
          athleteId: "dandara",
          dataViewed: expect.stringContaining("Sinal de fadiga associada ao ciclo de Dandara L."),
        }),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

    // Check Psychology and Nutrition too
    fireEvent.change(screen.getByLabelText("Perfil clínico ativo"), {
      target: { value: "psychology" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Atletas$/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /Abrir acompanhamento/i })[3]!);
    expect(await screen.findByText("Fadiga associada ao ciclo hormonal")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

    fireEvent.change(screen.getByLabelText("Perfil clínico ativo"), {
      target: { value: "nutrition" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Dandara L\./i }));
    expect(await screen.findByText("Fadiga associada ao ciclo hormonal")).toBeInTheDocument();
    cleanup();

    // 3. Coach never sees hormonal fatigue signals even when all consents are active
    render(
      <DemoProvider>
        <CoachWorkspace />
      </DemoProvider>,
    );
    expect(screen.queryByText("Fadiga associada ao ciclo hormonal")).not.toBeInTheDocument();
    expect(screen.queryByText(/ciclo menstrual/i)).not.toBeInTheDocument();
    cleanup();

    // 4. Revoking consent removes the signal immediately from Health
    const revoked = updateCycleConsent(consented, "dandara", "medicalPhysio", false);
    localStorage.setItem("tpm-demo-v2", JSON.stringify(revoked));

    render(
      <DemoProvider>
        <HealthWorkspace initialSpecialty="physio" />
      </DemoProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Elenco Clínico$/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /Ver ficha da atleta/i })[3]!);
    expect(screen.getByText("Sem autorização da atleta")).toBeInTheDocument();
    expect(screen.queryByText("Fadiga associada ao ciclo hormonal")).not.toBeInTheDocument();
  });
});
