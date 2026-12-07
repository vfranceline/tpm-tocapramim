import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  A11Y_STORAGE_KEY,
  AccessibilityMenu,
  AccessibilityProvider,
} from "@/features/tpm/accessibility";

function renderAccessibilityMenu(compact = false) {
  return render(
    <AccessibilityProvider>
      <AccessibilityMenu compact={compact} />
    </AccessibilityProvider>,
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  const root = document.documentElement;
  delete root.dataset["fontScale"];
  delete root.dataset["contrast"];
  delete root.dataset["readingFont"];
  delete root.dataset["reduceMotion"];
  root.style.removeProperty("--a11y-font-scale");
});

describe("AccessibilityControls", () => {
  it("applies default attributes and --a11y-font-scale on mount", async () => {
    renderAccessibilityMenu();

    await waitFor(() => {
      expect(document.documentElement).toHaveAttribute("data-font-scale", "100");
    });

    expect(document.documentElement).toHaveAttribute("data-contrast", "normal");
    expect(document.documentElement).toHaveAttribute("data-reading-font", "default");
    expect(document.documentElement).toHaveAttribute("data-reduce-motion", "false");
    expect(document.documentElement.style.getPropertyValue("--a11y-font-scale")).toBe("1");
  });

  it("restores saved preferences from localStorage on load", async () => {
    localStorage.setItem(
      A11Y_STORAGE_KEY,
      JSON.stringify({
        fontScale: "125",
        highContrast: true,
        cleanReadingFont: true,
        reduceMotion: true,
      }),
    );

    renderAccessibilityMenu();

    await waitFor(() => {
      expect(document.documentElement).toHaveAttribute("data-font-scale", "125");
    });

    expect(document.documentElement).toHaveAttribute("data-contrast", "high");
    expect(document.documentElement).toHaveAttribute("data-reading-font", "clean");
    expect(document.documentElement).toHaveAttribute("data-reduce-motion", "true");
    expect(document.documentElement.style.getPropertyValue("--a11y-font-scale")).toBe("1.25");
  });

  it("updates all 4 controls, persists to localStorage, and resets via Restaurar padrões", async () => {
    renderAccessibilityMenu();

    const trigger = screen.getByRole("button", { name: "Acessibilidade" });
    fireEvent.click(trigger);

    const mediumButton = await screen.findByRole("button", { name: /112\.5%/i });
    fireEvent.click(mediumButton);

    await waitFor(() => {
      expect(document.documentElement).toHaveAttribute("data-font-scale", "112.5");
    });
    expect(document.documentElement.style.getPropertyValue("--a11y-font-scale")).toBe("1.125");

    const largeButton = screen.getByRole("button", { name: /125%/i });
    fireEvent.click(largeButton);
    expect(document.documentElement).toHaveAttribute("data-font-scale", "125");
    expect(document.documentElement.style.getPropertyValue("--a11y-font-scale")).toBe("1.25");

    fireEvent.click(screen.getByRole("switch", { name: /alto contraste/i }));
    expect(document.documentElement).toHaveAttribute("data-contrast", "high");

    fireEvent.click(screen.getByRole("switch", { name: /fonte de leitura limpa/i }));
    expect(document.documentElement).toHaveAttribute("data-reading-font", "clean");

    fireEvent.click(screen.getByRole("switch", { name: /reduzir movimento/i }));
    expect(document.documentElement).toHaveAttribute("data-reduce-motion", "true");

    const stored = JSON.parse(localStorage.getItem(A11Y_STORAGE_KEY) ?? "{}");
    expect(stored).toEqual({
      fontScale: "125",
      highContrast: true,
      cleanReadingFont: true,
      reduceMotion: true,
    });

    const resetButton = screen.getByRole("button", { name: /restaurar padrões/i });
    fireEvent.click(resetButton);

    await waitFor(() => {
      expect(document.documentElement).toHaveAttribute("data-font-scale", "100");
    });
    expect(document.documentElement).toHaveAttribute("data-contrast", "normal");
    expect(document.documentElement).toHaveAttribute("data-reading-font", "default");
    expect(document.documentElement).toHaveAttribute("data-reduce-motion", "false");
    expect(document.documentElement.style.getPropertyValue("--a11y-font-scale")).toBe("1");

    const storedAfterReset = JSON.parse(localStorage.getItem(A11Y_STORAGE_KEY) ?? "{}");
    expect(storedAfterReset).toEqual({
      fontScale: "100",
      highContrast: false,
      cleanReadingFont: false,
      reduceMotion: false,
    });
  });

  it("closes the panel with Escape and returns focus to the trigger", async () => {
    renderAccessibilityMenu();

    const trigger = screen.getByRole("button", { name: "Acessibilidade" });
    trigger.focus();
    fireEvent.click(trigger);

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Preferências salvas neste dispositivo.")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(trigger).toHaveFocus();
  });

  it("opens the compact mobile menu with one activation", async () => {
    renderAccessibilityMenu(true);

    fireEvent.click(screen.getByRole("button", { name: "Acessibilidade" }));

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("keeps the compact menu and overlay inside the phone viewport", async () => {
    render(
      <AccessibilityProvider>
        <section className="phone">
          <AccessibilityMenu compact />
        </section>
      </AccessibilityProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Acessibilidade" }));

    const dialog = await screen.findByRole("dialog");
    const phone = document.querySelector(".phone");

    expect(dialog.closest(".phone")).toBe(phone);
    expect(dialog).toHaveClass("absolute", "inset-x-0", "bottom-0", "top-[39px]");
    expect(dialog).not.toHaveClass("inset-0");
    expect(phone?.querySelector('div[data-state="open"]:not([role="dialog"])')).toHaveClass(
      "absolute",
      "inset-x-0",
      "bottom-0",
      "top-[39px]",
    );
  });
});

describe("Accessibility CSS scale and modes", () => {
  const stylesCss = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

  it("removes fixed px font-size declarations and scales html/body via --a11y-font-scale", () => {
    expect(stylesCss).not.toMatch(/font-size:\s*\d+(?:\.\d+)?px/);
    expect(stylesCss).toMatch(
      /html\s*\{[^}]*font-size:\s*calc\(16px \* var\(--a11y-font-scale, 1\)\)/,
    );
    expect(stylesCss).toMatch(/body\s*\{[^}]*font-size:\s*1rem/);
  });

  it("defines high contrast, clean reading font, and reduced motion CSS rules", () => {
    expect(stylesCss).toContain('[data-contrast="high"]');
    expect(stylesCss).toContain("outline: 3px solid var(--primary);");
    expect(stylesCss).toContain('[data-reading-font="clean"]');
    expect(stylesCss).toContain('font-family: "DM Sans", system-ui, sans-serif;');
    expect(stylesCss).toContain('[data-reduce-motion="true"]');
  });
});
