import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Bell, LayoutDashboard } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { AthleteApp } from "@/features/tpm/athlete";
import { CoachWorkspace } from "@/features/tpm/coach";
import { Workspace } from "@/features/tpm/shared";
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

describe("Issue #17 — Skip link, touch targets, and aria-live landmarks", () => {
  it("renders a skip link targeting #main-content in AthleteApp and focuses #main-content", () => {
    render(
      <DemoProvider>
        <AthleteApp />
      </DemoProvider>,
    );

    const skipLink = screen.getByRole("link", { name: /pular para o conteúdo principal/i });
    expect(skipLink).toHaveAttribute("href", "#main-content");
    expect(skipLink).toHaveClass("skip-link");

    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main-content");
    expect(main).toHaveAttribute("tabindex", "-1");

    main.focus();
    expect(main).toHaveFocus();
  });

  it("renders skip link and #main-content in CoachWorkspace and announces sidebar tab changes", () => {
    render(
      <DemoProvider>
        <CoachWorkspace />
      </DemoProvider>,
    );

    const skipLink = screen.getByRole("link", { name: /pular para o conteúdo principal/i });
    expect(skipLink).toHaveAttribute("href", "#main-content");

    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main-content");
    expect(main).toHaveAttribute("tabindex", "-1");

    fireEvent.click(screen.getByRole("button", { name: /alertas/i }));
    const announcement = screen.getByText("Aba Alertas selecionada.");
    expect(announcement).toHaveAttribute("aria-live", "polite");
    expect(announcement).toHaveAttribute("role", "status");
  });

  it("renders skip link and #main-content in Workspace for medical-physio profile", () => {
    const setTab = vi.fn();
    render(
      <DemoProvider>
        <Workspace
          profile="medical-physio"
          tab="overview"
          setTab={setTab}
          tabs={[
            { id: "overview", label: "Visão geral", icon: LayoutDashboard },
            { id: "alerts", label: "Alertas", icon: Bell, count: 2 },
          ]}
        >
          <div>Conteúdo clínico</div>
        </Workspace>
      </DemoProvider>,
    );

    expect(screen.getByRole("link", { name: /pular para o conteúdo principal/i })).toHaveAttribute(
      "href",
      "#main-content",
    );
    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main-content");
    expect(main).toHaveAttribute("tabindex", "-1");
  });

  it("ensures Button size='sm' and Sheet/Dialog close buttons meet 44x44px target classes and accessible names", () => {
    const { rerender } = render(<Button size="sm">Ação compacta</Button>);

    const smallButton = screen.getByRole("button", { name: "Ação compacta" });
    expect(smallButton).toHaveClass("min-h-11", "min-w-11");

    rerender(
      <Sheet open>
        <SheetContent>
          <SheetTitle>Painel lateral</SheetTitle>
          <SheetDescription>Descrição do painel</SheetDescription>
        </SheetContent>
      </Sheet>,
    );
    const sheetClose = screen.getByRole("button", { name: "Fechar" });
    expect(sheetClose).toHaveClass("min-h-11", "min-w-11");

    rerender(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Confirmar ação</DialogTitle>
          <DialogDescription>Descrição do diálogo</DialogDescription>
        </DialogContent>
      </Dialog>,
    );
    const dialogClose = screen.getByRole("button", { name: "Fechar" });
    expect(dialogClose).toHaveClass("min-h-11", "min-w-11");
  });

  it("announces tab changes, check-in submission, nutrition question, and share revocation via aria-live='polite'", async () => {
    render(
      <DemoProvider>
        <AthleteApp />
      </DemoProvider>,
    );

    // 1. Bottom-nav tab switch announcement
    fireEvent.click(screen.getByRole("button", { name: "Histórico" }));
    const tabAnnouncement = screen.getByText("Aba Histórico selecionada.");
    expect(tabAnnouncement).toHaveAttribute("aria-live", "polite");

    // 2. Nutrition question submission announcement
    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));
    const nutritionInput = screen.getByPlaceholderText("Escreva sua dúvida ou percepção");
    fireEvent.change(nutritionInput, { target: { value: "Posso tomar isotônico no intervalo?" } });
    fireEvent.click(screen.getByRole("button", { name: /enviar para a nutricionista/i }));
    const questionAnnouncement = screen.getByText("Dúvida enviada para a nutricionista.");
    expect(questionAnnouncement).toHaveAttribute("aria-live", "polite");

    // 3. Check-in submission announcement
    fireEvent.click(screen.getByRole("button", { name: "Check-in" }));
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    fireEvent.click(screen.getByRole("button", { name: /^enviar check-in$/i }));

    const successHeading = await screen.findByRole("heading", { name: "Check-in registrado." });
    expect(successHeading.closest('[role="status"]')).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText("Check-in registrado com sucesso.")).toHaveAttribute(
      "aria-live",
      "polite",
    );

    // 4. Club share creation and revocation announcement
    fireEvent.click(screen.getByRole("button", { name: "Identidade" }));
    fireEvent.click(screen.getByRole("button", { name: /compartilhar com novo clube/i }));
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirmar acesso/i }));

    const shareSection = document.querySelector(".phone-content") as HTMLElement;
    const revokeBtn = await within(shareSection).findByRole("button", { name: /revogar/i });
    fireEvent.click(revokeBtn);

    const revokeAnnouncement = await within(shareSection).findByText(
      /Acesso de Atlântico FC revogado\./i,
    );
    expect(revokeAnnouncement).toHaveAttribute("aria-live", "polite");
  });

  it("defines >= 44px touch target rules and skip-link styling in styles.css without px font-size", () => {
    const stylesCss = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

    expect(stylesCss).not.toMatch(/font-size:\s*\d+(?:\.\d+)?px/);
    expect(stylesCss).toMatch(/\.skip-link\s*\{[^}]*min-height:\s*44px/);
    expect(stylesCss).toMatch(/\.bottom-nav\s+\.bottom-item\s*\{[^}]*min-height:\s*44px/);
    expect(stylesCss).toMatch(/\.checkin-observation-toggle\s*\{[^}]*min-height:\s*44px/);
    expect(stylesCss).toMatch(/\.cycle-symptom-option\s*\{[^}]*min-height:\s*44px/);
    expect(stylesCss).toMatch(/\.regions\s+\.region-chip\s*\{[^}]*min-height:\s*44px/);
    expect(stylesCss).toMatch(/\.range\s*\{[^}]*min-height:\s*44px/);
    expect(stylesCss).toMatch(/\.club-share-actions\s+button\s*\{[^}]*min-height:\s*44px/);
  });
});
