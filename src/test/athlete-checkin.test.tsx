import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DemoState } from "@/data/demo";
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

function openCheckInFlow() {
  fireEvent.click(screen.getByRole("button", { name: /fazer check-in de hoje/i }));
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("AthleteApp check-in stepper", () => {
  it("navigates across the 3 steps while preserving form state and expandable observations", () => {
    renderAthlete();
    openCheckInFlow();

    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Como você acordou?" })).toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText("Quer contar algo sobre sua disposição?"),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Como está sua disposição?: 5" }));
    fireEvent.click(screen.getByRole("button", { name: "Quanto cansaço você sente?: 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Como está sua recuperação?: 4" }));

    const toggleButtons = screen.getAllByRole("button", { name: /\+ adicionar observação/i });
    expect(toggleButtons).toHaveLength(3);
    expect(toggleButtons[0]).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggleButtons[0]!);
    expect(
      screen.getByRole("button", { name: /ocultar observação sobre disposição/i }),
    ).toHaveAttribute("aria-expanded", "true");

    const energyTextarea = screen.getByPlaceholderText("Quer contar algo sobre sua disposição?");
    fireEvent.change(energyTextarea, { target: { value: "Dormi bem e acordei disposta." } });

    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));

    expect(screen.getByText("2/3")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sinais do corpo" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));

    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Como está sua disposição?: 5" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Quanto cansaço você sente?: 2" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Como está sua recuperação?: 4" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByPlaceholderText("Quer contar algo sobre sua disposição?")).toHaveValue(
      "Dormi bem e acordei disposta.",
    );
  });

  it("validates sleep hours and minutes before advancing to step 2", () => {
    renderAthlete();
    openCheckInFlow();

    fireEvent.click(screen.getByText("Informar sono manualmente"));

    const hoursInput = screen.getByLabelText("Horas");
    const minutesInput = screen.getByLabelText("Minutos");

    fireEvent.change(hoursInput, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));

    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/horas entre 0 e 24/i);
    expect(hoursInput).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(hoursInput, { target: { value: "7" } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    fireEvent.change(minutesInput, { target: { value: "75" } });
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));

    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/minutos entre 0 e 59/i);
    expect(minutesInput).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(minutesInput, { target: { value: "30" } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    fireEvent.change(hoursInput, { target: { value: "24" } });
    fireEvent.change(minutesInput, { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));

    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/informe 0 minutos/i);

    fireEvent.click(screen.getByRole("button", { name: /sincronizar sono/i }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    expect(screen.getByText("2/3")).toBeInTheDocument();
  });

  it("supports multi-region selection, intensity sliders, and clearing via Sem desconforto", () => {
    renderAthlete();
    openCheckInFlow();
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));

    const rightThigh = screen.getByRole("button", { name: "coxa direita" });
    const knee = screen.getByRole("button", { name: "joelho" });
    const noDiscomfort = screen.getByRole("button", { name: "Sem desconforto" });

    fireEvent.click(rightThigh);
    fireEvent.click(knee);

    expect(rightThigh).toHaveAttribute("aria-pressed", "true");
    expect(knee).toHaveAttribute("aria-pressed", "true");
    expect(noDiscomfort).toHaveAttribute("aria-pressed", "false");

    const kneeSlider = screen.getByLabelText(/intensidade · joelho/i);
    fireEvent.change(kneeSlider, { target: { value: "7" } });
    expect(kneeSlider).toHaveValue("7");

    fireEvent.click(noDiscomfort);
    expect(noDiscomfort).toHaveAttribute("aria-pressed", "true");
    expect(rightThigh).toHaveAttribute("aria-pressed", "false");
    expect(knee).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByLabelText(/intensidade · joelho/i)).not.toBeInTheDocument();

    fireEvent.click(rightThigh);
    fireEvent.click(screen.getByRole("button", { name: "outra" }));
    fireEvent.change(screen.getByLabelText("Especifique a região"), {
      target: { value: "panturrilha" },
    });

    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    expect(screen.getByText("3/3")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Ciclo menstrual (opcional)" })).toBeInTheDocument();
  });

  it("associates #cycle-phase label and submits without cycle data when skipping", async () => {
    renderAthlete();
    openCheckInFlow();
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));

    expect(screen.getByText("Só você vê. Você escolhe com quem compartilhar.")).toBeInTheDocument();

    const cycleSelect = screen.getByLabelText(/fase do ciclo/i);
    expect(cycleSelect).toHaveAttribute("id", "cycle-phase");
    fireEvent.change(cycleSelect, { target: { value: "Folicular" } });
    fireEvent.click(screen.getByLabelText("Cólicas"));

    fireEvent.click(screen.getByRole("button", { name: /pular e enviar check-in/i }));

    expect(screen.getByRole("heading", { name: "Check-in registrado." })).toBeInTheDocument();

    await waitFor(() => {
      const raw = localStorage.getItem("tpm-demo-v2");
      expect(raw).toBeTruthy();
      const saved = JSON.parse(raw!) as DemoState;
      const latest = saved.checkIns.at(-1);
      expect(latest?.day).toBe("Hoje");
      expect(latest?.cycle).toBe("");
      expect(latest?.cyclePhase).toBe("");
      expect(latest?.cycleSymptoms).toEqual([]);
      expect(latest?.cycleIntensity).toBeUndefined();
      expect(latest?.hormonalFatigueImpact).toBeUndefined();
      expect(latest?.cycleOther).toBe("");
    });
  });

  it("records optional hormonal fatigue impact with aria-pressed and aria-live announcements", async () => {
    renderAthlete();
    openCheckInFlow();
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));

    const moderateBtn = screen.getByRole("button", { name: "Moderado" });
    const noneBtn = screen.getByRole("button", { name: "Nenhum" });
    expect(moderateBtn).toHaveAttribute("aria-pressed", "false");
    expect(noneBtn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(moderateBtn);
    expect(moderateBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Impacto do ciclo na fadiga: Moderado.")).toHaveAttribute(
      "aria-live",
      "polite",
    );

    // Clicking again clears optional selection
    fireEvent.click(moderateBtn);
    expect(moderateBtn).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("Seleção de impacto do ciclo removida.")).toHaveAttribute(
      "aria-live",
      "polite",
    );

    // Select Intenso and submit
    const intenseBtn = screen.getByRole("button", { name: "Intenso" });
    fireEvent.click(intenseBtn);
    expect(intenseBtn).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: /^enviar check-in$/i }));

    expect(
      await screen.findByRole("heading", { name: "Check-in registrado." }),
    ).toBeInTheDocument();

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as DemoState;
      const latest = saved.checkIns.at(-1);
      expect(latest?.hormonalFatigueImpact).toBe(3);
      expect(latest?.cycle).toContain("Impacto na fadiga: Intenso");
    });

    // After check-in, Camila (who has sustained high fatigue in seed) now sees the care card
    fireEvent.click(screen.getByRole("button", { name: /^Voltar ao início$/ }));
    expect(
      screen.getByRole("article", { name: "Cuidado com fadiga no ciclo" }),
    ).toBeInTheDocument();
  });

  it("resets all check-in fields, steps, and observations for a clean second check-in", () => {
    renderAthlete();
    openCheckInFlow();

    fireEvent.click(screen.getByRole("button", { name: "Como está sua disposição?: 1" }));
    const toggleButtons = screen.getAllByRole("button", { name: /\+ adicionar observação/i });
    fireEvent.click(toggleButtons[0]!);
    fireEvent.change(screen.getByPlaceholderText("Quer contar algo sobre sua disposição?"), {
      target: { value: "Observação do primeiro check-in" },
    });

    fireEvent.click(screen.getByText("Informar sono manualmente"));
    fireEvent.change(screen.getByLabelText("Horas"), { target: { value: "8" } });
    fireEvent.change(screen.getByLabelText("Minutos"), { target: { value: "15" } });

    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    fireEvent.click(screen.getByRole("button", { name: "coxa direita" }));
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));

    fireEvent.change(screen.getByLabelText(/fase do ciclo/i), { target: { value: "Lútea" } });
    fireEvent.click(screen.getByRole("button", { name: /^enviar check-in$/i }));

    expect(screen.getByRole("heading", { name: "Check-in registrado." })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Voltar ao início" }));
    openCheckInFlow();

    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Como você acordou?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Como está sua disposição?: 3" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Quanto cansaço você sente?: 4" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Como está sua recuperação?: 2" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen.queryByPlaceholderText("Quer contar algo sobre sua disposição?"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("5h40")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    expect(screen.getByRole("button", { name: "Sem desconforto" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "coxa direita" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    expect(screen.getByLabelText(/fase do ciclo/i)).toHaveValue("");

    fireEvent.click(screen.getByRole("button", { name: /^enviar check-in$/i }));
    expect(screen.getByRole("heading", { name: "Check-in registrado." })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Check-in" }));
    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Como você acordou?" })).toBeInTheDocument();
  });

  it("uses the 0-10 intensity scale pattern for menstrual symptoms", async () => {
    renderAthlete();
    openCheckInFlow();
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));
    fireEvent.click(screen.getByRole("button", { name: /continuar/i }));

    expect(screen.queryByLabelText(/intensidade dos sintomas/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Cólicas"));

    const intensitySlider = screen.getByLabelText(/intensidade dos sintomas/i);
    expect(intensitySlider).toHaveAttribute("id", "cycle-intensity");
    expect(intensitySlider).toHaveAttribute("min", "0");
    expect(intensitySlider).toHaveAttribute("max", "10");
    expect(intensitySlider).toHaveAttribute("step", "1");
    expect(intensitySlider).toHaveValue("4");
    expect(screen.getByText("4/10")).toBeInTheDocument();

    fireEvent.change(intensitySlider, { target: { value: "7" } });
    expect(intensitySlider).toHaveValue("7");
    expect(screen.getByText("7/10")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^enviar check-in$/i }));
    expect(
      await screen.findByRole("heading", { name: "Check-in registrado." }),
    ).toBeInTheDocument();

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as DemoState;
      const latest = saved.checkIns.at(-1);
      expect(latest?.cycleIntensity).toBe(7);
      expect(latest?.cycle).toContain("Intensidade: 7/10");
    });
  });
});
