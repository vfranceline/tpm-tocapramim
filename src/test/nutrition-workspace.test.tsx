import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RouterProvider } from "@tanstack/react-router";
import { afterEach, describe, expect, it } from "vitest";

import { createSeed } from "@/data/demo";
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

    expect(screen.getByText("Atendimento salvo com sucesso.")).toBeInTheDocument();
    expect(screen.getByLabelText("Foco do atendimento")).toHaveValue("");
    expect(screen.getByLabelText("Orientações e combinados")).toHaveValue("");

    fireEvent.click(screen.getByRole("tab", { name: /Histórico de atendimentos/ }));
    expect(await screen.findByText("Consulta de retorno")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Novo atendimento/ }));
    fireEvent.click(screen.getByRole("button", { name: /Camila S\./ }));
    fireEvent.click(screen.getByRole("tab", { name: /Histórico de atendimentos/ }));
    expect(screen.queryByText("Consulta de retorno")).not.toBeInTheDocument();
  });

  it("saves an atendimento even when crypto.randomUUID is unavailable", async () => {
    const randomUUID = globalThis.crypto?.randomUUID;
    const restore = () => {
      if (randomUUID) {
        Object.defineProperty(globalThis.crypto, "randomUUID", {
          value: randomUUID,
          configurable: true,
          writable: true,
        });
      }
    };
    if (globalThis.crypto) {
      Object.defineProperty(globalThis.crypto, "randomUUID", {
        value: undefined,
        configurable: true,
        writable: true,
      });
    }

    try {
      const router = getRouter();
      await router.navigate({ to: "/saude" });
      render(<RouterProvider router={router} />);
      await waitFor(() => expect(localStorage.getItem("tpm-demo-v2")).not.toBeNull());

      fireEvent.change(screen.getByLabelText("Perfil clínico ativo"), {
        target: { value: "nutrition" },
      });
      fireEvent.click(screen.getByRole("button", { name: /Beatriz M\./ }));

      fireEvent.change(screen.getByLabelText("Foco do atendimento"), {
        target: { value: "Atendimento sem randomUUID" },
      });
      fireEvent.change(screen.getByLabelText("Orientações e combinados"), {
        target: { value: "Manter hidratação e lanche pré-treino." },
      });
      fireEvent.submit(
        screen.getByRole("button", { name: "Salvar atendimento" }).closest("form")!,
      );

      expect(screen.getByText("Atendimento salvo com sucesso.")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("tab", { name: /Histórico de atendimentos/ }));
      expect(await screen.findByText("Atendimento sem randomUUID")).toBeInTheDocument();

      const state = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
        nutritionPlans: Array<{ id: string; title: string }>;
      };
      expect(state.nutritionPlans).toContainEqual(
        expect.objectContaining({ title: "Atendimento sem randomUUID" }),
      );
    } finally {
      restore();
    }
  });

  it("highlights the AI card from the attendance header shortcut", async () => {
    const router = getRouter();
    await router.navigate({ to: "/saude" });
    render(<RouterProvider router={router} />);
    await waitFor(() => expect(localStorage.getItem("tpm-demo-v2")).not.toBeNull());

    fireEvent.change(screen.getByLabelText("Perfil clínico ativo"), {
      target: { value: "nutrition" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Sugestão de prontuário com IA/ }),
    );

    expect(document.querySelector(".nutrition-ai-block")).toHaveClass("is-highlighted");
    expect(screen.getByText("Sugestões com IA")).toBeInTheDocument();
  });

  it("shows athlete questions to nutrition and persists the nutritionist's reply", async () => {
    const seed = createSeed();
    seed.nutritionQuestions.push({
      id: "question-beatriz",
      athleteId: "beatriz",
      date: "2026-12-06T12:00:00.000Z",
      message: "Tenho uma dúvida sobre a refeição pós-treino.",
    });
    localStorage.setItem("tpm-demo-v2", JSON.stringify(seed));

    const router = getRouter();
    await router.navigate({ to: "/saude" });
    render(<RouterProvider router={router} />);

    fireEvent.change(await screen.findByLabelText("Perfil clínico ativo"), {
      target: { value: "nutrition" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Beatriz M\./ }));
    expect(
      await screen.findByText("Tenho uma dúvida sobre a refeição pós-treino."),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Resposta para a atleta"), {
      target: { value: "Vamos ajustar juntas na próxima consulta." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar resposta" }));

    expect(screen.getByText(/Vamos ajustar juntas na próxima consulta/)).toBeInTheDocument();
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
        nutritionQuestions: Array<{ id: string; reply?: string }>;
      };
      expect(saved.nutritionQuestions).toContainEqual(
        expect.objectContaining({
          id: "question-beatriz",
          reply: "Vamos ajustar juntas na próxima consulta.",
        }),
      );
    });
  });
});
