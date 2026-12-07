import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { RouterProvider } from "@tanstack/react-router";
import { afterEach, describe, expect, it } from "vitest";

import { getRouter } from "@/router";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("health workspace multidisciplinary selector", () => {
  it("preserves the 3 macro profiles on the entry page", async () => {
    const router = getRouter();
    await router.navigate({ to: "/" });
    render(<RouterProvider router={router} />);

    expect(await screen.findByRole("link", { name: "Entrar como Atleta" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Entrar como Comissão Técnica" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Entrar como Profissional de Saúde" }),
    ).toBeInTheDocument();
  });

  it("switches sidebar persona, contextual tabs, and LGPD visibility via #health-role", async () => {
    const router = getRouter();
    await router.navigate({ to: "/saude" });
    render(<RouterProvider router={router} />);
    await waitFor(() => expect(localStorage.getItem("tpm-demo-v2")).not.toBeNull());

    const sidebar = document.querySelector(".sidebar") as HTMLElement;
    expect(within(sidebar).getByText("Dra. Helena Duarte")).toBeInTheDocument();
    expect(within(sidebar).getByText("Fisioterapeuta")).toBeInTheDocument();
    expect(within(sidebar).getByRole("button", { name: /Triagem e Alertas/ })).toBeInTheDocument();
    expect(within(sidebar).getByRole("button", { name: /Elenco Clínico/ })).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("button", { name: /Relatórios de Carga/ }),
    ).toBeInTheDocument();

    const selector = screen.getByLabelText("Perfil clínico ativo");

    fireEvent.change(selector, { target: { value: "medical" } });
    expect(within(sidebar).getByText("Dr. Rafael Mendes")).toBeInTheDocument();
    expect(within(sidebar).getByText("Médico Esportivo")).toBeInTheDocument();
    expect(within(sidebar).getByRole("button", { name: /Triagem e Alertas/ })).toBeInTheDocument();
    expect(within(sidebar).getByRole("button", { name: /Elenco Clínico/ })).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("button", { name: /Relatórios de Carga/ }),
    ).toBeInTheDocument();

    fireEvent.change(selector, { target: { value: "psychology" } });
    expect(within(sidebar).getByText("Psi. Mariana Costa")).toBeInTheDocument();
    expect(within(sidebar).getByText("Psicóloga Esportiva")).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("button", { name: /Sinais e Acolhimento/ }),
    ).toBeInTheDocument();
    expect(within(sidebar).getByRole("button", { name: /Atletas/ })).toBeInTheDocument();
    expect(within(sidebar).queryByRole("button", { name: /^Alertas/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: /Abrir acolhimento/ })[0]!);
    fireEvent.change(screen.getByLabelText(/Indicadores emocionais/), {
      target: { value: "Confiança pré-jogo" },
    });
    fireEvent.change(screen.getByLabelText(/Nota sigilosa de atendimento/), {
      target: { value: "Escuta sigilosa exclusiva da psicologia" },
    });
    fireEvent.submit(screen.getByRole("button", { name: "Salvar atendimento" }).closest("form")!);
    expect(await screen.findByText("Escuta sigilosa exclusiva da psicologia")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

    fireEvent.change(selector, { target: { value: "nutrition" } });
    expect(within(sidebar).getByText("Nut. Sofia Ribeiro")).toBeInTheDocument();
    expect(within(sidebar).getByText("Nutricionista Esportiva")).toBeInTheDocument();
    expect(within(sidebar).getByRole("button", { name: /Atendimentos/ })).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("button", { name: /Hidratação e check-ins/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Escuta sigilosa exclusiva da psicologia")).not.toBeInTheDocument();

    fireEvent.change(selector, { target: { value: "physio" } });
    expect(within(sidebar).getByText("Dra. Helena Duarte")).toBeInTheDocument();
    expect(screen.queryByText("Escuta sigilosa exclusiva da psicologia")).not.toBeInTheDocument();
  });

  it("logs access and saves providencias with the active clinical professional", async () => {
    const router = getRouter();
    await router.navigate({ to: "/saude", search: { especialidade: "medical" } });
    render(<RouterProvider router={router} />);
    await waitFor(() => expect(localStorage.getItem("tpm-demo-v2")).not.toBeNull());

    const sidebar = document.querySelector(".sidebar") as HTMLElement;
    expect(within(sidebar).getByText("Dr. Rafael Mendes")).toBeInTheDocument();

    fireEvent.click(within(sidebar).getByRole("button", { name: /Elenco Clínico/ }));
    fireEvent.click(screen.getAllByRole("button", { name: /Ver ficha da atleta/ })[0]!);

    await waitFor(() => {
      const state = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
        accessLog: Array<{ viewer: string; dataViewed: string }>;
      };
      expect(state.accessLog).toContainEqual(
        expect.objectContaining({
          viewer: "Dr. Rafael Mendes · Médico Esportivo",
        }),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    fireEvent.click(within(sidebar).getByRole("button", { name: /Triagem e Alertas/ }));
    fireEvent.click(screen.getAllByRole("button", { name: /Ver alerta/ })[0]!);
    fireEvent.change(screen.getByLabelText("Nota do atendimento"), {
      target: { value: "Avaliação médica registrada com redução preventiva de carga." },
    });
    fireEvent.submit(screen.getByRole("button", { name: "Salvar providência" }).closest("form")!);

    await waitFor(() => {
      const state = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
        providencias: Array<{ authorName: string; note: string }>;
      };
      expect(state.providencias).toContainEqual(
        expect.objectContaining({
          authorName: "Dr. Rafael Mendes",
          note: "Avaliação médica registrada com redução preventiva de carga.",
        }),
      );
    });
  });

  it("supports ?especialidade= deep-linking and safe fallback to Fisioterapeuta", async () => {
    const router = getRouter();
    await router.navigate({ to: "/saude", search: { especialidade: "psychology" } });
    render(<RouterProvider router={router} />);

    const sidebar = document.querySelector(".sidebar") as HTMLElement;
    expect(await within(sidebar).findByText("Psi. Mariana Costa")).toBeInTheDocument();
    expect(within(sidebar).getByText("Psicóloga Esportiva")).toBeInTheDocument();

    cleanup();

    const fallbackRouter = getRouter();
    await fallbackRouter.navigate({
      to: "/saude",
      search: { especialidade: "desconhecida" as never },
    });
    render(<RouterProvider router={fallbackRouter} />);

    const fallbackSidebar = document.querySelector(".sidebar") as HTMLElement;
    expect(await within(fallbackSidebar).findByText("Dra. Helena Duarte")).toBeInTheDocument();
    expect(within(fallbackSidebar).getByText("Fisioterapeuta")).toBeInTheDocument();
  });
});
