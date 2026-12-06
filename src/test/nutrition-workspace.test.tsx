import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RouterProvider } from "@tanstack/react-router";
import { afterEach, describe, expect, it } from "vitest";

import { getRouter } from "@/router";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("nutrition workspace", () => {
  it("keeps each atendimento attached to the selected athlete", async () => {
    const router = getRouter();
    await router.navigate({ to: "/saude" });
    render(<RouterProvider router={router} />);
    await waitFor(() => expect(localStorage.getItem("tpm-demo-v2")).not.toBeNull());

    fireEvent.change(screen.getByLabelText("Perfil clínico ativo"), {
      target: { value: "nutrition" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Beatriz M\./ }));

    fireEvent.change(screen.getByLabelText("Foco do atendimento"), {
      target: { value: "Consulta de retorno" },
    });
    fireEvent.change(screen.getByLabelText("Orientações e combinados"), {
      target: { value: "Combinar lanche pré-treino e hidratação." },
    });
    fireEvent.change(screen.getByLabelText("Volume (ml)"), {
      target: { value: "600" },
    });
    fireEvent.change(screen.getByLabelText("Observação"), {
      target: { value: "Após o treino" },
    });
    fireEvent.submit(screen.getByRole("button", { name: "Salvar atendimento" }).closest("form")!);

    await waitFor(() => {
      const state = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
        nutritionPlans: Array<{ athleteId: string; title: string }>;
        hydrationLogs: Array<{ athleteId: string; amountMl: number; note?: string }>;
      };
      expect(state.nutritionPlans).toContainEqual(
        expect.objectContaining({ athleteId: "beatriz", title: "Consulta de retorno" }),
      );
      expect(state.hydrationLogs).toContainEqual(
        expect.objectContaining({
          athleteId: "beatriz",
          amountMl: 600,
          note: "Após o treino",
        }),
      );
    });

    expect(await screen.findByText("Consulta de retorno")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Camila S\./ }));
    expect(screen.queryByText("Consulta de retorno")).not.toBeInTheDocument();
  });
});
