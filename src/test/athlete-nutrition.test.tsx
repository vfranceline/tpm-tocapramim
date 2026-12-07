import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createSeed, type DemoState } from "@/data/demo";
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

function renderAthlete() {
  return render(
    <DemoProvider>
      <AthleteApp />
    </DemoProvider>,
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("AthleteApp nutrition tab", () => {
  it("shows the five navigation slots and supportive nutrition defaults", () => {
    renderAthlete();

    const nav = screen.getByRole("navigation", { name: "Navegação da atleta" });
    const buttons = within(nav).getAllByRole("button");
    expect(buttons).toHaveLength(5);
    expect(buttons.map((button) => button.textContent?.trim())).toEqual([
      "Início",
      "Check-in",
      "Alimentação",
      "Histórico",
      "Identidade",
    ]);
    expect(within(nav).queryByRole("button", { name: "Privacidade" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));

    expect(screen.getByRole("heading", { name: "Sua energia em campo" })).toBeInTheDocument();
    expect(
      screen.getByText("Nutrir o corpo é cuidar da sua força, sem pressões."),
    ).toBeInTheDocument();
    expect(screen.getByText("1.8L / 2.5L")).toBeInTheDocument();
    expect(screen.getByText("Semana de carga alta · prioridade em reposição")).toBeInTheDocument();
    expect(screen.getByText(/Pré-treino · 60 a 90 min antes/)).toBeInTheDocument();
    expect(screen.getByText(/Durante o treino · pausas e intervalo/)).toBeInTheDocument();
    expect(screen.getByText(/Pós-treino · até 45 min após/)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Escuta do corpo ao longo do ciclo" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Suas orientações individuais aparecerão aqui")).toBeInTheDocument();
    expect(screen.getByText(/Quando Nut\. Sofia Ribeiro publicar seu plano/)).toBeInTheDocument();

    const nutritionView = document.querySelector(".athlete-nutrition");
    expect(nutritionView).not.toBeNull();
    expect(
      within(nutritionView as HTMLElement).getByText(/não substitui avaliação profissional/i),
    ).toBeInTheDocument();
    expect(nutritionView?.textContent).not.toMatch(
      /déficit calórico|déficit|kcal|calorias|emagrec|perder peso|queima|restrição/i,
    );
  });

  it("uses daily hydration totals, published plans, and cycle-specific guidance", () => {
    const seed = createSeed();
    const customState: DemoState = {
      ...seed,
      athletes: seed.athletes.map((athlete) =>
        athlete.id === "camila" ? { ...athlete, load: 96 } : athlete,
      ),
      checkIns: [
        ...seed.checkIns,
        {
          id: "checkin-cycle",
          athleteId: "camila",
          day: "Hoje",
          energy: 4,
          fatigue: 2,
          recovery: 4,
          sleep: 7.5,
          region: "",
          pain: 0,
          cycle: "Fase: Menstrual",
          cyclePhase: "Menstrual",
        },
      ],
      hydrationLogs: [
        {
          id: "hyd-old",
          athleteId: "camila",
          date: "2026-12-05T15:00:00.000Z",
          amountMl: 750,
        },
        {
          id: "hyd-1",
          athleteId: "camila",
          date: "2026-12-06T09:00:00.000Z",
          amountMl: 1200,
        },
        {
          id: "hyd-2",
          athleteId: "camila",
          date: "2026-12-06T15:00:00.000Z",
          amountMl: 900,
        },
      ],
      nutritionPlans: [
        {
          id: "plan-1",
          athleteId: "camila",
          date: "2026-12-06",
          authorName: "Nutricionista esportiva",
          title: "Reposição pós-treino em dobro",
          plan: "Incluir vitamina de frutas com aveia após treinos de dois turnos.",
          athleteQuestion: "Posso levar banana e água de coco para o vestiário?",
        },
      ],
    };
    localStorage.setItem("tpm-demo-v2", JSON.stringify(customState));

    renderAthlete();
    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));

    expect(screen.getByText("2.1L / 2.5L")).toBeInTheDocument();
    expect(screen.getByText("Ritmo equilibrado · foco em energia constante")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Fase menstrual" })).toBeInTheDocument();
    expect(screen.getByText(/ferro/i)).toBeInTheDocument();
    expect(screen.getByText("Reposição pós-treino em dobro")).toBeInTheDocument();
    expect(
      screen.getByText("Incluir vitamina de frutas com aveia após treinos de dois turnos."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Sua dúvida: Posso levar banana e água de coco para o vestiário?"),
    ).toBeInTheDocument();
    expect(screen.getByText("Nut. Sofia Ribeiro · 2026-12-06")).toBeInTheDocument();
    expect(
      screen.queryByText("Suas orientações individuais aparecerão aqui"),
    ).not.toBeInTheDocument();
  });

  it("renders a saved nutrition plan and logged hydration from demo state", () => {
    const seeded = createSeed();
    seeded.nutritionPlans.push({
      id: "plan-2",
      athleteId: "camila",
      date: "06 dez · 10:00",
      authorName: "Nut. Sofia Ribeiro",
      title: "Reposição em semana intensa",
      plan: "Incluir lanche com fruta e pão 60 min antes do treino.",
    });
    seeded.hydrationLogs.push({
      id: "hyd-3",
      athleteId: "camila",
      date: "2026-12-06T10:00:00.000Z",
      amountMl: 2100,
    });
    localStorage.setItem("tpm-demo-v2", JSON.stringify(seeded));

    renderAthlete();
    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));

    expect(screen.getByText("2.1L / 2.5L")).toBeInTheDocument();
    expect(screen.getByText("Reposição em semana intensa")).toBeInTheDocument();
    expect(
      screen.getByText("Incluir lanche com fruta e pão 60 min antes do treino."),
    ).toBeInTheDocument();
  });

  it("persists one-touch hydration, recovery adherence, and athlete questions", async () => {
    renderAthlete();
    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));

    fireEvent.click(screen.getByRole("button", { name: "+250ml" }));
    expect(screen.getByText("2.1L / 2.5L")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fiz minha reposição pós-treino" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    fireEvent.click(screen.getByRole("button", { name: "Fiz minha reposição pós-treino" }));
    expect(screen.getByRole("button", { name: "Reposição pós-treino registrada" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.change(screen.getByLabelText("Sua dúvida ou percepção"), {
      target: { value: "Senti desconforto leve após o treino." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar para a nutricionista" }));
    expect(screen.getByText("Senti desconforto leve após o treino.")).toBeInTheDocument();

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
        hydrationLogs: Array<{ athleteId: string; amountMl: number; baselineMl?: number }>;
        nutritionAdherence: Array<{ athleteId: string; completed: boolean }>;
        nutritionQuestions: Array<{ athleteId: string; message: string }>;
      };
      expect(saved.hydrationLogs).toContainEqual(
        expect.objectContaining({ athleteId: "camila", amountMl: 250, baselineMl: 1800 }),
      );
      expect(saved.nutritionAdherence).toContainEqual(
        expect.objectContaining({ athleteId: "camila", completed: true }),
      );
      expect(saved.nutritionQuestions).toContainEqual(
        expect.objectContaining({
          athleteId: "camila",
          message: "Senti desconforto leve após o treino.",
        }),
      );
    });
  });

  it("searches, selects, and persists foods separately by meal window", async () => {
    renderAthlete();
    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));

    expect(screen.getByRole("button", { name: "Uvas" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Torrada" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Granola" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Suco de laranja" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bebida isotônica" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Suco de uva" })).toBeInTheDocument();

    const banana = screen.getByRole("button", { name: "Banana" });
    expect(banana).toHaveAttribute("aria-pressed", "false");
    expect(banana.className).toContain("min-h-[44px]");
    const preTrainingFruitGroup = screen.getByRole("heading", { name: "Frutas" }).parentElement!;
    expect(
      within(preTrainingFruitGroup).getByRole("button", { name: "Banana" }),
    ).toBeInTheDocument();
    fireEvent.click(banana);
    expect(screen.getByRole("button", { name: "Banana" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Quantidade de Banana (unidade)")).toBeInTheDocument();
    expect(screen.getByText("Banana adicionado ao registro de Pré-treino.")).toHaveAttribute(
      "aria-live",
      "polite",
    );

    fireEvent.change(screen.getByLabelText("Buscar alimento"), {
      target: { value: "maçã" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Maçã" }));
    const foodSummary = screen
      .getByText("Seu registro de hoje")
      .closest(".athlete-nutrition-food-summary")!;
    expect(within(foodSummary).getByRole("button", { name: "Pré-treino" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(within(foodSummary).getByRole("button", { name: "Pós-treino" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(within(foodSummary).getByText("Banana")).toBeInTheDocument();
    expect(within(foodSummary).getByText("Maçã")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Pós-treino" }));
    fireEvent.change(screen.getByLabelText("Buscar alimento"), { target: { value: "" } });
    expect(screen.getByRole("heading", { name: "Leite e derivados" })).toBeInTheDocument();
    expect(
      within(screen.getByRole("heading", { name: "Frutas" }).parentElement!).getByRole("button", {
        name: "Banana",
      }),
    ).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("heading", { name: "Cereais, pães e tubérculos" }).parentElement!,
      ).getByRole("button", { name: "Arroz" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Banana" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Arroz" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Frango" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tofu" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bebida isotônica" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Suco de uva" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Iogurte" }));
    fireEvent.click(screen.getByRole("button", { name: "Aveia" }));
    fireEvent.change(screen.getByLabelText("Quantidade de Aveia (g)"), {
      target: { value: "30" },
    });
    expect(within(foodSummary).getByText("Iogurte")).toBeInTheDocument();
    expect(within(foodSummary).getByText("Aveia · 30 g")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Refeições do dia" }));
    expect(screen.getByRole("heading", { name: "Leguminosas" })).toBeInTheDocument();
    expect(
      within(screen.getByRole("heading", { name: "Frutas" }).parentElement!).getByRole("button", {
        name: "Banana",
      }),
    ).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("heading", { name: "Cereais, pães e tubérculos" }).parentElement!,
      ).getByRole("button", { name: "Arroz" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Feijão" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bebida isotônica" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Suco de uva" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Proteínas" })).not.toBeInTheDocument();

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
        foodLogs: Array<{
          athleteId: string;
          date: string;
          window: string;
          items: Array<{ foodId: string; quantity?: number; unit?: string }>;
        }>;
      };
      expect(saved.foodLogs).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            athleteId: "camila",
            date: new Date().toISOString().slice(0, 10),
            window: "pre-training",
            items: [
              { foodId: "banana", unit: "unidade" },
              { foodId: "apple", unit: "unidade" },
            ],
          }),
          expect.objectContaining({
            athleteId: "camila",
            window: "post-training",
            items: [
              { foodId: "yogurt", unit: "g" },
              { foodId: "oats", quantity: 30, unit: "g" },
            ],
          }),
        ]),
      );
    });

    cleanup();
    renderAthlete();
    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));
    fireEvent.click(screen.getByRole("button", { name: "Pré-treino" }));
    expect(screen.getByRole("button", { name: "Banana" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Maçã" })).toHaveAttribute("aria-pressed", "true");
    const summaryAfterReload = screen
      .getByText("Seu registro de hoje")
      .closest(".athlete-nutrition-food-summary")!;
    expect(within(summaryAfterReload).getByText("Banana")).toBeInTheDocument();
    expect(within(summaryAfterReload).getByText("Maçã")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Banana" }));
    expect(screen.getByRole("button", { name: "Banana" })).toHaveAttribute("aria-pressed", "false");
    expect(within(summaryAfterReload).queryByText("Banana")).not.toBeInTheDocument();
    expect(within(summaryAfterReload).getByText("Maçã")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pós-treino" }));
    expect(screen.getByLabelText("Quantidade de Aveia (g)")).toHaveValue(30);
    expect(within(summaryAfterReload).getByText("Aveia · 30 g")).toBeInTheDocument();
  });

  it("records breakfast, lunch, snack, dinner, and supper independently", async () => {
    renderAthlete();
    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));
    fireEvent.click(screen.getByRole("button", { name: "Refeições do dia" }));

    const meals = screen.getByRole("group", { name: "Refeição do dia" });
    expect(screen.getByRole("button", { name: "Pão francês" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Batata-doce" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lentilha" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Grão-de-bico" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Peixe" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Suco de laranja" })).toBeInTheDocument();
    for (const mealName of ["Café da manhã", "Almoço", "Lanche", "Jantar", "Ceia"]) {
      expect(within(meals).getByRole("button", { name: mealName })).toBeInTheDocument();
    }

    fireEvent.click(within(meals).getByRole("button", { name: "Lanche" }));
    fireEvent.click(screen.getByRole("button", { name: "Banana" }));
    fireEvent.change(screen.getByLabelText("Quantidade de Banana (unidade)"), {
      target: { value: "2" },
    });

    fireEvent.click(within(meals).getByRole("button", { name: "Almoço" }));
    fireEvent.click(screen.getByRole("button", { name: "Banana" }));
    fireEvent.change(screen.getByLabelText("Quantidade de Banana (unidade)"), {
      target: { value: "1" },
    });

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
        foodLogs: Array<{
          date: string;
          window: string;
          mealSlot?: string;
          items: Array<{ foodId: string; quantity?: number }>;
        }>;
      };
      expect(saved.foodLogs).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            date: new Date().toISOString().slice(0, 10),
            window: "daily",
            mealSlot: "snack",
            items: [expect.objectContaining({ foodId: "banana", quantity: 2 })],
          }),
          expect.objectContaining({
            date: new Date().toISOString().slice(0, 10),
            window: "daily",
            mealSlot: "lunch",
            items: [expect.objectContaining({ foodId: "banana", quantity: 1 })],
          }),
        ]),
      );
    });

    cleanup();
    renderAthlete();
    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));
    fireEvent.click(screen.getByRole("button", { name: "Refeições do dia" }));
    fireEvent.click(screen.getByRole("button", { name: "Lanche" }));
    expect(screen.getByRole("button", { name: "Banana" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Quantidade de Banana (unidade)")).toHaveValue(2);
    fireEvent.click(screen.getByRole("button", { name: "Almoço" }));
    expect(screen.getByLabelText("Quantidade de Banana (unidade)")).toHaveValue(1);
  });
});
