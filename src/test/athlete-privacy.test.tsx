import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PrivacyTab } from "@/features/tpm/athlete";
import { DemoProvider } from "@/features/tpm/store";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("Athlete privacy", () => {
  it("renders the privacy matrix without a runtime ReferenceError", () => {
    expect(() =>
      render(
        <DemoProvider>
          <PrivacyTab />
        </DemoProvider>,
      ),
    ).not.toThrow();

    expect(screen.getByRole("heading", { name: "Privacidade" })).toBeInTheDocument();
    expect(screen.getByText("Comissão técnica")).toBeInTheDocument();
  });
});
