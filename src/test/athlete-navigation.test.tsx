import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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

function renderAthlete() {
  render(
    <DemoProvider>
      <AthleteApp />
    </DemoProvider>,
  );
  const phone = document.querySelector(".phone");
  expect(phone).not.toBeNull();
  return phone as HTMLElement;
}

describe("Athlete top-bar avatar navigation", () => {
  it("renders the avatar as a button with an accessible label", () => {
    const phone = renderAthlete();
    const toolbar = phone.querySelector(".phone-toolbar");
    expect(toolbar).not.toBeNull();

    const avatar = within(toolbar as HTMLElement).getByRole("button", {
      name: /Abrir perfil de /,
    });

    expect(avatar.tagName).toBe("BUTTON");
    expect(avatar).toHaveClass("avatar");
  });

  it("navigates to identity from another tab when avatar is clicked and marks it as current", () => {
    const phone = renderAthlete();

    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));
    expect(
      within(phone).getByRole("heading", { name: "Sua energia em campo" }),
    ).toBeInTheDocument();

    const avatar = within(phone).getByRole("button", {
      name: /Abrir perfil de /,
    });
    fireEvent.click(avatar);

    expect(
      within(phone).getByRole("heading", { name: "Identidade de Saúde Esportiva Digital" }),
    ).toBeInTheDocument();
    expect(avatar).toHaveAttribute("aria-current", "page");
  });

  it("navigates to identity when avatar is activated by keyboard (Enter and Space)", () => {
    const phone = renderAthlete();

    // Enter
    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));
    const avatar = within(phone).getByRole("button", {
      name: /Abrir perfil de /,
    });
    avatar.focus();
    fireEvent.keyDown(avatar, { key: "Enter", code: "Enter" });
    fireEvent.keyUp(avatar, { key: "Enter", code: "Enter" });

    expect(
      within(phone).getByRole("heading", { name: "Identidade de Saúde Esportiva Digital" }),
    ).toBeInTheDocument();
    expect(avatar).toHaveAttribute("aria-current", "page");

    // Move away, then activate with Space
    fireEvent.click(screen.getByRole("button", { name: "Início" }));
    expect(
      within(phone).queryByRole("heading", { name: "Identidade de Saúde Esportiva Digital" }),
    ).not.toBeInTheDocument();

    const avatarAgain = within(phone).getByRole("button", {
      name: /Abrir perfil de /,
    });
    avatarAgain.focus();
    fireEvent.keyDown(avatarAgain, { key: " ", code: "Space" });
    fireEvent.keyUp(avatarAgain, { key: " ", code: "Space" });

    expect(
      within(phone).getByRole("heading", { name: "Identidade de Saúde Esportiva Digital" }),
    ).toBeInTheDocument();
    expect(avatarAgain).toHaveAttribute("aria-current", "page");
  });
});
