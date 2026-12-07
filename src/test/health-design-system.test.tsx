import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

function assertSequentialHeadings(container: HTMLElement) {
  const headings = Array.from(container.querySelectorAll("h1, h2, h3, h4, h5, h6"));
  const levels = headings.map((el) => Number(el.tagName.slice(1)));
  expect(levels[0]).toBe(1);
  for (let i = 1; i < levels.length; i += 1) {
    const prev = levels[i - 1]!;
    const curr = levels[i]!;
    expect(curr - prev).toBeLessThanOrEqual(1);
  }
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("Issue #57 — Health Design System, WCAG 2.2, and multi-specialty consistency", () => {
  it("applies data-profile='health' on .workspace and preserves sequential heading hierarchy across all 4 specialties", () => {
    for (const specialty of ["physio", "medical", "nutrition", "psychology"] as const) {
      const { container } = render(
        <DemoProvider>
          <HealthWorkspace initialSpecialty={specialty} />
        </DemoProvider>,
      );
      expect(container.querySelector('.workspace[data-profile="health"]')).not.toBeNull();
      assertSequentialHeadings(container);
      cleanup();
    }
  });

  it("supports keyboard navigation (ArrowRight, ArrowLeft, Home, End) on segmented tabs in Nutrition, Physio/Medical, and Psychology", () => {
    render(
      <DemoProvider>
        <HealthWorkspace initialSpecialty="nutrition" />
      </DemoProvider>,
    );

    const newTab = screen.getByRole("tab", { name: /Novo atendimento/i });
    const historyTab = screen.getByRole("tab", { name: /Histórico de atendimentos/i });
    expect(newTab).toHaveAttribute("aria-selected", "true");
    expect(newTab).toHaveAttribute("tabindex", "0");
    expect(historyTab).toHaveAttribute("tabindex", "-1");

    newTab.focus();
    fireEvent.keyDown(newTab, { key: "ArrowRight" });
    expect(historyTab).toHaveAttribute("aria-selected", "true");
    expect(historyTab).toHaveAttribute("tabindex", "0");
    expect(historyTab).toHaveFocus();

    fireEvent.keyDown(historyTab, { key: "Home" });
    expect(newTab).toHaveAttribute("aria-selected", "true");
    expect(newTab).toHaveFocus();

    fireEvent.keyDown(newTab, { key: "End" });
    expect(historyTab).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(historyTab, { key: "ArrowLeft" });
    expect(newTab).toHaveAttribute("aria-selected", "true");
    cleanup();

    render(
      <DemoProvider>
        <HealthWorkspace initialSpecialty="physio" />
      </DemoProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Elenco Clínico$/i }));
    const allPhysioTab = screen.getByRole("tab", { name: /Todas as atletas/i });
    const overloadTab = screen.getByRole("tab", { name: /ACWR elevado/i });
    fireEvent.keyDown(allPhysioTab, { key: "End" });
    expect(overloadTab).toHaveAttribute("aria-selected", "true");
    expect(overloadTab).toHaveFocus();
    cleanup();

    render(
      <DemoProvider>
        <HealthWorkspace initialSpecialty="psychology" />
      </DemoProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Atletas$/i }));
    const allPsychTab = screen.getByRole("tab", { name: /Todas as atletas/i });
    const signalTab = screen.getByRole("tab", { name: /Escuta sugerida/i });
    fireEvent.keyDown(allPsychTab, { key: "ArrowRight" });
    expect(signalTab).toHaveAttribute("aria-selected", "true");
    expect(signalTab).toHaveFocus();
  });

  it("announces specialty switches and athlete selection via aria-live='polite'", () => {
    render(
      <DemoProvider>
        <HealthWorkspace initialSpecialty="nutrition" />
      </DemoProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Beatriz M\./ }));
    const athleteNotice = screen.getByText("Atleta selecionada: Beatriz M..");
    expect(athleteNotice).toHaveAttribute("aria-live", "polite");
    expect(athleteNotice).toHaveAttribute("role", "status");

    fireEvent.change(screen.getByLabelText("Perfil clínico ativo"), {
      target: { value: "psychology" },
    });
    const roleNotice = screen.getByText(
      "Perfil clínico ativo alterado para Psi. Mariana Costa, Psicóloga Esportiva.",
    );
    expect(roleNotice).toHaveAttribute("aria-live", "polite");

    fireEvent.click(screen.getAllByRole("button", { name: /Abrir acolhimento/ })[0]!);
    expect(screen.getByText(/Prontuário sigiloso de .* aberto\./)).toHaveAttribute(
      "aria-live",
      "polite",
    );
  });

  it("defines --profile-accent, >= 44px interactive targets, high-contrast rules, and zero px font-size in styles.css", () => {
    const stylesCss = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

    expect(stylesCss).not.toMatch(/font-size:\s*\d+(?:\.\d+)?px/);
    expect(stylesCss).toContain('.workspace[data-profile="health"]');
    expect(stylesCss).toContain("--profile-accent: var(--data)");
    expect(stylesCss).toMatch(/\.health-athlete-option\s*\{[^}]*min-height:\s*44px/);
    expect(stylesCss).toMatch(/\.health-page-tab\s*\{[^}]*min-height:\s*44px/);
    expect(stylesCss).toMatch(/\.nutrition-plan-toggle\s*\{[^}]*min-height:\s*44px/);
    expect(stylesCss).toContain(':root[data-contrast="high"] .health-page-tab.is-active');
  });
});
