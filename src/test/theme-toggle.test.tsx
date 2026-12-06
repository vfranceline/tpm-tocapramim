import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ThemeToggle } from "@/features/tpm/theme-toggle";

afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset["theme"];
});

describe("ThemeToggle", () => {
  it("uses the light theme by default and switches to dark", async () => {
    render(<ThemeToggle />);

    await waitFor(() => {
      expect(document.documentElement).toHaveAttribute("data-theme", "light");
    });

    fireEvent.click(screen.getByRole("button", { name: "Ativar tema escuro" }));

    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(localStorage.getItem("tpm-theme")).toBe("dark");
  });

  it("restores a saved dark theme and allows returning to light", async () => {
    localStorage.setItem("tpm-theme", "dark");
    render(<ThemeToggle />);

    await waitFor(() => {
      expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    });

    fireEvent.click(screen.getByRole("button", { name: "Ativar tema claro" }));

    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(localStorage.getItem("tpm-theme")).toBe("light");
  });
});
