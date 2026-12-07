import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Bell,
  Check,
  Droplets,
  FileText,
  HeartPulse,
  LockKeyhole,
  Users,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDemo } from "./store";
import {
  Workspace,
  PageHeading,
  HormonalFatigueSignalPanel,
  LockedCycle,
  type WorkspaceUser,
} from "./shared";
import {
  FOOD_CATALOG,
  FOOD_MEAL_SLOTS,
  evaluatePsychologySignals,
  hasNutritionCycleConsent,
  selectForProfile,
  type Athlete,
  type FoodLog,
  type FoodWindow,
  type HealthSpecialtyKey,
  type NutritionAdherence,
  type NutritionPlan,
  type NutritionQuestion,
} from "@/data/demo";
import { MedicalPhysioView } from "./medical-physio";
import { PsychologyView } from "./psychology";
import { analyzeTpmCheckIn } from "@/lib/tpm-api";

type HealthSpecialtyConfig = {
  key: HealthSpecialtyKey;
  selectLabel: string;
  sidebarLabel: string;
  authorSpecialty: string;
  defaultTab: string;
  persona: WorkspaceUser;
  tabs: Array<{ id: string; label: string; icon: LucideIcon }>;
};

export const HEALTH_SPECIALTIES: Record<HealthSpecialtyKey, HealthSpecialtyConfig> = {
  physio: {
    key: "physio",
    authorSpecialty: "Fisioterapia",
    selectLabel: "Fisioterapeuta",
    sidebarLabel: "Cuidado e acompanhamento",
    defaultTab: "alerts",
    persona: {
      name: "Dra. Helena Duarte",
      role: "Fisioterapeuta",
      initials: "HD",
    },
    tabs: [
      { id: "alerts", label: "Triagem e Alertas", icon: Bell },
      { id: "athletes", label: "Elenco Clínico", icon: Users },
      { id: "reports", label: "Relatórios de Carga", icon: FileText },
    ],
  },
  medical: {
    key: "medical",
    authorSpecialty: "Medicina esportiva",
    selectLabel: "Médico / Médica",
    sidebarLabel: "Acompanhamento médico",
    defaultTab: "alerts",
    persona: {
      name: "Dr. Rafael Mendes",
      role: "Médico Esportivo",
      initials: "RM",
    },
    tabs: [
      { id: "alerts", label: "Triagem e Alertas", icon: Bell },
      { id: "athletes", label: "Elenco Clínico", icon: Users },
      { id: "reports", label: "Relatórios de Carga", icon: FileText },
    ],
  },
  nutrition: {
    key: "nutrition",
    authorSpecialty: "Nutrição esportiva",
    selectLabel: "Nutricionista",
    sidebarLabel: "Nutrição esportiva",
    defaultTab: "care",
    persona: {
      name: "Nut. Sofia Ribeiro",
      role: "Nutricionista Esportiva",
      initials: "SR",
    },
    tabs: [
      { id: "care", label: "Atendimentos", icon: Utensils },
      { id: "hydration", label: "Hidratação e check-ins", icon: Droplets },
    ],
  },
  psychology: {
    key: "psychology",
    authorSpecialty: "Psicologia esportiva",
    selectLabel: "Psicólogo / Psicóloga",
    sidebarLabel: "Psicologia esportiva",
    defaultTab: "signals",
    persona: {
      name: "Psi. Mariana Costa",
      role: "Psicóloga Esportiva",
      initials: "MC",
    },
    tabs: [
      { id: "signals", label: "Sinais e Acolhimento", icon: HeartPulse },
      { id: "athletes", label: "Atletas", icon: Users },
    ],
  },
};

const SPECIALTY_ORDER: HealthSpecialtyKey[] = ["physio", "medical", "nutrition", "psychology"];

function isHealthSpecialtyKey(value: string): value is HealthSpecialtyKey {
  return (
    value === "physio" || value === "medical" || value === "psychology" || value === "nutrition"
  );
}

export function HealthWorkspace({
  initialSpecialty = "physio",
}: {
  initialSpecialty?: HealthSpecialtyKey;
}) {
  const { state } = useDemo();
  const navigate = useNavigate();
  const [prevInitialSpecialty, setPrevInitialSpecialty] = useState(initialSpecialty);
  const [specialty, setSpecialty] = useState<HealthSpecialtyKey>(initialSpecialty);
  const [tab, setTab] = useState(() => HEALTH_SPECIALTIES[initialSpecialty].defaultTab);
  const [selectedId, setSelectedId] = useState("");
  const [selectedAthlete, setSelectedAthlete] = useState<Athlete | null>(null);
  const [roleAnnouncement, setRoleAnnouncement] = useState("");

  if (initialSpecialty !== prevInitialSpecialty) {
    setPrevInitialSpecialty(initialSpecialty);
    if (initialSpecialty !== specialty) {
      setSpecialty(initialSpecialty);
      setTab(HEALTH_SPECIALTIES[initialSpecialty].defaultTab);
      setSelectedId("");
      setSelectedAthlete(null);
    }
  }

  const activeConfig = HEALTH_SPECIALTIES[specialty];
  const isClinical = specialty === "physio" || specialty === "medical";
  const clinicalAlertCount = isClinical
    ? selectForProfile(state, "health", { specialty }).alerts.filter((a) => a.isNew).length
    : 0;
  const psychologySignalCount =
    specialty === "psychology"
      ? (() => {
          const psychView = selectForProfile(state, "health", { specialty: "psychology" });
          return psychView.athletes.filter(
            (athlete) => evaluatePsychologySignals(psychView.checkIns, athlete.id) !== null,
          ).length;
        })()
      : 0;
  const workspaceTabs = activeConfig.tabs.map((item) =>
    item.id === "alerts"
      ? { ...item, count: clinicalAlertCount }
      : item.id === "signals"
        ? { ...item, count: psychologySignalCount }
        : item,
  );

  function handleSpecialtyChange(next: HealthSpecialtyKey) {
    const nextConfig = HEALTH_SPECIALTIES[next];
    setSpecialty(next);
    setTab(nextConfig.defaultTab);
    setSelectedId("");
    setSelectedAthlete(null);
    setRoleAnnouncement(
      `Perfil clínico ativo alterado para ${nextConfig.persona.name}, ${nextConfig.persona.role}.`,
    );
    void navigate({
      to: "/saude",
      search: { especialidade: next },
      replace: true,
    });
  }

  function handleTabChange(nextTab: string) {
    setTab(nextTab);
    setSelectedId("");
  }

  return (
    <Workspace
      profile="medical-physio"
      tab={tab}
      setTab={handleTabChange}
      tabs={workspaceTabs}
      user={activeConfig.persona}
      sidebarLabel={activeConfig.sidebarLabel}
      profileLabel={activeConfig.persona.role}
      alertCount={isClinical ? clinicalAlertCount : psychologySignalCount}
    >
      <div className="health-role-bar">
        <label htmlFor="health-role">
          <span>Perfil clínico ativo</span>
          <select
            id="health-role"
            className="input"
            value={specialty}
            onChange={(event) => {
              const next = event.target.value;
              if (isHealthSpecialtyKey(next)) {
                handleSpecialtyChange(next);
              }
            }}
          >
            {SPECIALTY_ORDER.map((key) => (
              <option key={key} value={key}>
                {HEALTH_SPECIALTIES[key].selectLabel}
              </option>
            ))}
          </select>
        </label>
        <p className="sr-only" role="status" aria-live="polite">
          {roleAnnouncement}
        </p>
      </div>

      {isClinical && (
        <MedicalPhysioView
          specialty={specialty}
          persona={activeConfig.persona}
          authorSpecialty={activeConfig.authorSpecialty}
          tab={tab}
          setTab={handleTabChange}
          selectedId={selectedId}
          setSelectedId={setSelectedId}
          selectedAthlete={selectedAthlete}
          setSelectedAthlete={setSelectedAthlete}
        />
      )}

      {specialty === "psychology" && <PsychologyView persona={activeConfig.persona} tab={tab} />}

      {specialty === "nutrition" && <NutritionWorkspace persona={activeConfig.persona} tab={tab} />}
    </Workspace>
  );
}

type NutritionAiDraftBlock =
  | { type: "heading"; content: string[] }
  | { type: "ul"; content: string[] }
  | { type: "p"; content: string[] };

function parseNutritionAiDraft(text: string): NutritionAiDraftBlock[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: NutritionAiDraftBlock[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];

  const flushParagraph = () => {
    const content = paragraph.join(" ").trim();
    if (content) blocks.push({ type: "p", content: [content] });
    paragraph = [];
  };
  const flushList = () => {
    if (list.length) blocks.push({ type: "ul", content: [...list] });
    list = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      flushParagraph();
      continue;
    }

    const headingMatch = line.match(/^(?:#{1,6}\s+)?\*\*(.+?)\*\*:?\s*$/);
    const bulletMatch = line.match(/^[-*]\s+(.*)$/);
    const numberedMatch = line.match(/^\d+[.)]\s+(.*)$/);

    if (headingMatch) {
      flushList();
      flushParagraph();
      blocks.push({ type: "heading", content: [(headingMatch[1] ?? "").trim()] });
      continue;
    }

    if (bulletMatch || numberedMatch) {
      flushParagraph();
      list.push((bulletMatch?.[1] ?? numberedMatch?.[1] ?? "").trim());
      continue;
    }

    const inlineHeading = line.match(/^\*\*(.+?)\*\*:?\s+(.+)$/);
    if (inlineHeading) {
      flushList();
      flushParagraph();
      blocks.push({ type: "heading", content: [(inlineHeading[1] ?? "").trim()] });
      const inlineBody = (inlineHeading[2] ?? "").trim();
      if (inlineBody) {
        blocks.push({ type: "p", content: [inlineBody] });
      }
      continue;
    }

    flushList();
    paragraph.push(line);
  }

  flushList();
  flushParagraph();
  return blocks;
}

function renderInlineNutritionMarkdown(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  if (parts.length === 0) return text;
  return parts.map((part, index) => {
    const bold = part.match(/^\*\*(.+)\*\*$/);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    return <span key={index}>{part}</span>;
  });
}

function NutritionAiDraftPreview({ text }: { text: string }) {
  const blocks = parseNutritionAiDraft(text);
  return (
    <div className="nutrition-ai-draft-preview" aria-label="Sugestão gerada pela IA">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          return (
            <p key={index} className="ai-section-title">
              {renderInlineNutritionMarkdown(block.content[0] ?? "")}
            </p>
          );
        }
        if (block.type === "ul") {
          return (
            <ul key={index}>
              {block.content.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInlineNutritionMarkdown(item)}</li>
              ))}
            </ul>
          );
        }
        return <p key={index}>{renderInlineNutritionMarkdown(block.content[0] ?? "")}</p>;
      })}
    </div>
  );
}

function formatStoredDate(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "Data não informada";
  return value;
}

function formatStoredDateTime(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "Data não informada";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "Data não informada" : parsed.toLocaleString("pt-BR");
}

function formatStoredVolume(value: unknown): string | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return null;
  return value.toLocaleString("pt-BR");
}

function nutritionPlanKey(plan: NutritionPlan, index: number): string {
  return typeof plan?.id === "string" && plan.id
    ? plan.id
    : `nutrition-plan-${index}-${typeof plan?.date === "string" ? plan.date : "sem-data"}`;
}

function normalizeNutritionText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n/g, "\n").trim();
}

function getCheckInMetricTone(value: number): "good" | "moderate" | "alert" {
  if (value >= 4) return "good";
  if (value === 3) return "moderate";
  return "alert";
}

function NutritionWorkspace({ persona, tab }: { persona: WorkspaceUser; tab: string }) {
  const { state, addNutritionPlan, addHydrationLog, logAccess } = useDemo();
  const [planTitle, setPlanTitle] = useState("");
  const [planText, setPlanText] = useState("");
  const [athleteQuestion, setAthleteQuestion] = useState("");
  const [planDate, setPlanDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [hydration, setHydration] = useState("");
  const [hydrationNote, setHydrationNote] = useState("");
  const [selectedNutritionAthleteId, setSelectedNutritionAthleteId] = useState<string | null>(null);
  const view = selectForProfile(state, "health", {
    specialty: "nutrition",
    athleteId: selectedNutritionAthleteId ?? "camila",
  });
  const [showAllNutritionCheckIns, setShowAllNutritionCheckIns] = useState(false);
  const [aiDraft, setAiDraft] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isEditingDraft, setIsEditingDraft] = useState(false);
  const [aiApplied, setAiApplied] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [nutritionTab, setNutritionTab] = useState<"novo" | "historico">("novo");
  const [expandedPlans, setExpandedPlans] = useState<Record<string, boolean>>({});
  const [aiHighlighted, setAiHighlighted] = useState(false);
  const aiBlockRef = useRef<HTMLDivElement | null>(null);
  const aiHighlightTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (aiHighlightTimer.current !== null) window.clearTimeout(aiHighlightTimer.current);
    },
    [],
  );

  function focusAiSuggestionCard() {
    const target = aiBlockRef.current;
    if (!target) return;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    target.scrollIntoView?.({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    setAiHighlighted(true);
    if (aiHighlightTimer.current !== null) window.clearTimeout(aiHighlightTimer.current);
    aiHighlightTimer.current = window.setTimeout(() => {
      setAiHighlighted(false);
      aiHighlightTimer.current = null;
    }, 1600);
  }

  const today = new Date().toISOString().slice(0, 10);
  const viewerStamp = `${persona.name} · ${persona.role}`;
  const selectedNutritionAthlete =
    view.athletes.find((athlete) => athlete.id === selectedNutritionAthleteId) ?? view.athletes[0];
  const athleteId = selectedNutritionAthlete?.id;
  const nutritionCheckIns = [...view.checkIns]
    .filter((check) => check.athleteId === athleteId)
    .reverse();
  const nutritionPlans = view.nutritionPlans.filter((plan) => plan.athleteId === athleteId);
  const hydrationLogs = view.hydrationLogs.filter((log) => log.athleteId === athleteId);
  const nutritionQuestions = view.nutritionQuestions.filter(
    (question) => question.athleteId === athleteId,
  );
  const nutritionAdherence = view.nutritionAdherence.filter((item) => item.athleteId === athleteId);
  const nutritionFoodLogs = view.foodLogs.filter((item) => item.athleteId === athleteId);
  const cycleGranted = view.consents.some(
    (consent) => consent.athleteId === athleteId && consent.cycle.nutrition,
  );
  const activeHormonalSignal =
    athleteId && cycleGranted
      ? view.hormonalFatigueSignals.find((signal) => signal.athleteId === athleteId)
      : undefined;
  const lastCycleLogKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!cycleGranted || !selectedNutritionAthlete || !athleteId) {
      lastCycleLogKeyRef.current = null;
      return;
    }
    const key = `${athleteId}:${Boolean(activeHormonalSignal)}`;
    if (lastCycleLogKeyRef.current === key) return;
    lastCycleLogKeyRef.current = key;
    logAccess(
      {
        viewer: viewerStamp,
        dataViewed: activeHormonalSignal
          ? `Registro do ciclo e sinal de fadiga associada ao ciclo de ${selectedNutritionAthlete.name}`
          : `Registro do ciclo de ${selectedNutritionAthlete.name}`,
        event: "viewed",
      },
      athleteId,
    );
  }, [
    activeHormonalSignal,
    athleteId,
    cycleGranted,
    logAccess,
    selectedNutritionAthlete,
    viewerStamp,
  ]);
  const visibleNutritionCheckIns = showAllNutritionCheckIns
    ? nutritionCheckIns
    : nutritionCheckIns.slice(0, 4);
  const latestCheckIn = nutritionCheckIns[0];

  async function generateNutritionAiSuggestion() {
    if (!selectedNutritionAthlete || !athleteId) return;
    setAiLoading(true);
    setAiError(null);
    setIsEditingDraft(false);
    setAiApplied(false);
    try {
      const canUseCycle = hasNutritionCycleConsent(state, athleteId);
      const latest = latestCheckIn as
        | (typeof latestCheckIn & {
            pain?: number;
            sleep?: number;
            fatigue?: number;
            cyclePhase?: string;
          })
        | undefined;
      const latestFull = [...state.checkIns].reverse().find((c) => c.athleteId === athleteId);
      const cyclePhase = canUseCycle
        ? (latestFull?.cyclePhase ??
          latestFull?.cycle ??
          latest?.cyclePhase ??
          latest?.cycle ??
          "não informada")
        : "não informada (sem consentimento)";
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 20000);
      let data;
      try {
        data = await analyzeTpmCheckIn(
          {
            atleta: selectedNutritionAthlete.name,
            horas_sono: latestFull?.sleep ?? latest?.sleep ?? 7,
            dor_muscular: latestFull?.pain ?? latest?.pain ?? 0,
            fase_ciclo: cyclePhase,
          },
          { signal: controller.signal },
        );
      } finally {
        window.clearTimeout(timeout);
      }
      setAiDraft(data.rascunho_ia || "Sem sugestão retornada.");
      setIsEditingDraft(false);
      setAiApplied(false);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAiError(
          "A IA demorou para responder (tempo limite de 20s). Verifique se a API está disponível e tente novamente.",
        );
      } else {
        setAiError(
          err instanceof Error ? err.message : "Não foi possível gerar a sugestão com IA.",
        );
      }
    } finally {
      setAiLoading(false);
    }
  }

  function handleSaveNutritionAttendance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!athleteId) {
      setSaveStatus("error");
      setSaveMessage("Selecione uma atleta antes de salvar o atendimento.");
      return;
    }

    const trimmedTitle = planTitle.trim();
    const trimmedPlan = planText.trim();
    const trimmedQuestion = athleteQuestion.trim();
    const trimmedHydrationNote = hydrationNote.trim();
    const hydrationValue = hydration.trim() ? Number(hydration) : null;

    if (!planDate) {
      setSaveStatus("error");
      setSaveMessage("Informe a data do atendimento.");
      return;
    }
    const attendanceDate = new Date(`${planDate}T12:00:00`);
    if (Number.isNaN(attendanceDate.getTime())) {
      setSaveStatus("error");
      setSaveMessage("Informe uma data de atendimento válida.");
      return;
    }
    if (!trimmedTitle) {
      setSaveStatus("error");
      setSaveMessage("Preencha o foco do atendimento.");
      return;
    }
    if (!trimmedPlan) {
      setSaveStatus("error");
      setSaveMessage("Preencha as orientações e combinados antes de salvar.");
      return;
    }
    if (hydrationValue !== null && (!Number.isFinite(hydrationValue) || hydrationValue <= 0)) {
      setSaveStatus("error");
      setSaveMessage("Informe um volume de hidratação válido (maior que zero).");
      return;
    }

    setSaveStatus("saving");
    setSaveMessage(null);
    try {
      if (hydrationValue !== null) {
        addHydrationLog(
          {
            date: attendanceDate.toISOString(),
            amountMl: Math.round(hydrationValue),
            ...(trimmedHydrationNote ? { note: trimmedHydrationNote } : {}),
          },
          athleteId,
        );
      }
      addNutritionPlan(
        {
          date: planDate,
          authorName: persona.name || "Nut. Sofia Ribeiro",
          title: trimmedTitle,
          plan: trimmedPlan,
          ...(trimmedQuestion ? { athleteQuestion: trimmedQuestion } : {}),
          ...(hydrationValue !== null
            ? {
                hydrationVolumeMl: Math.round(hydrationValue),
                ...(trimmedHydrationNote ? { hydrationNote: trimmedHydrationNote } : {}),
              }
            : {}),
          ...(aiApplied && aiDraft?.trim() ? { aiSuggestion: aiDraft.trim() } : {}),
        },
        athleteId,
      );
      setPlanTitle("");
      setPlanText("");
      setAthleteQuestion("");
      setPlanDate(today);
      setHydration("");
      setHydrationNote("");
      setAiDraft(null);
      setIsEditingDraft(false);
      setAiApplied(false);
      setSaveStatus("success");
      setSaveMessage("Atendimento salvo com sucesso.");
    } catch (error) {
      console.error("Falha ao salvar atendimento nutricional:", error);
      setSaveStatus("error");
      setSaveMessage("Não foi possível salvar o atendimento. Tente novamente.");
    }
  }

  const rosterSection = (
    <section className="nutrition-roster" aria-labelledby="nutrition-roster-title">
      <div className="nutrition-roster-heading">
        <h2 id="nutrition-roster-title">Selecione uma atleta</h2>
      </div>
      {view.athletes.length > 0 ? (
        <div className="nutrition-roster-list">
          {view.athletes.map((athlete) => (
            <Button
              key={athlete.id}
              type="button"
              variant="outline"
              className={`nutrition-athlete-option ${athlete.id === athleteId ? "selected" : ""}`}
              aria-pressed={athlete.id === athleteId}
              onClick={() => {
                setSelectedNutritionAthleteId(athlete.id);
                setShowAllNutritionCheckIns(false);
                setAiDraft(null);
                setAiError(null);
                setIsEditingDraft(false);
                setAiApplied(false);
                setSaveStatus("idle");
                setSaveMessage(null);
                logAccess(
                  {
                    viewer: viewerStamp,
                    dataViewed: `Prontuário nutricional de ${athlete.name}`,
                    event: "viewed",
                  },
                  athlete.id,
                );
                if (
                  state.consents.some(
                    (consent) => consent.athleteId === athlete.id && consent.cycle.nutrition,
                  )
                ) {
                  const hasSignal = view.hormonalFatigueSignals.some(
                    (signal) => signal.athleteId === athlete.id,
                  );
                  lastCycleLogKeyRef.current = `${athlete.id}:${hasSignal}`;
                  logAccess(
                    {
                      viewer: viewerStamp,
                      dataViewed: hasSignal
                        ? `Registro do ciclo e sinal de fadiga associada ao ciclo de ${athlete.name}`
                        : `Registro do ciclo de ${athlete.name}`,
                      event: "viewed",
                    },
                    athlete.id,
                  );
                }
              }}
            >
              <span className="nutrition-athlete-avatar">{athlete.initials}</span>
              <span className="nutrition-athlete-option-copy">
                <strong>{athlete.name}</strong>
                <small>
                  #{athlete.number} · {athlete.position}
                </small>
              </span>
              <ArrowRight size={16} />
            </Button>
          ))}
        </div>
      ) : (
        <div className="nutrition-history-empty">
          Nenhuma atleta disponível para acompanhamento.
        </div>
      )}
    </section>
  );

  if (tab === "hydration") {
    return (
      <>
        <PageHeading
          title="Hidratação e check-ins"
          description="Histórico hídrico e check-ins recentes."
        />
        {rosterSection}
        {selectedNutritionAthlete && athleteId ? (
          <>
            <section className="panel nutrition-athlete-summary">
              <span className="nutrition-athlete-avatar large">
                {selectedNutritionAthlete.initials}
              </span>
              <div>
                <h2>{selectedNutritionAthlete.name}</h2>
                <p>
                  #{selectedNutritionAthlete.number} · {selectedNutritionAthlete.position}
                </p>
              </div>
              <div className="nutrition-athlete-last-checkin">
                <span>Último check-in</span>
                {latestCheckIn ? (
                  <strong>
                    {latestCheckIn.day} · disposição {latestCheckIn.energy}/5 · recuperação{" "}
                    {latestCheckIn.recovery}/5
                  </strong>
                ) : (
                  <strong>Ainda sem check-ins registrados</strong>
                )}
              </div>
            </section>
            <div className="nutrition-workspace">
              <section
                className="panel nutrition-checkins-section"
                aria-labelledby="nutrition-hydration-checkins-title"
              >
                <div className="nutrition-section-heading">
                  <h2 id="nutrition-hydration-checkins-title">Check-ins</h2>
                </div>
                {nutritionCheckIns.length ? (
                  <div className="nutrition-checkins-list">
                    {nutritionCheckIns.map((check) => (
                      <article className="nutrition-checkin" key={check.id}>
                        <div className="nutrition-checkin-date">
                          <strong>{check.day}</strong>
                          {check.hydrationMl !== undefined && (
                            <span>
                              <Droplets size={14} />
                              {check.hydrationMl} ml
                            </span>
                          )}
                        </div>
                        <div className="nutrition-checkin-metrics">
                          <span>
                            <small>Disposição</small>
                            <strong>{check.energy}/5</strong>
                          </span>
                          <span>
                            <small>Recuperação</small>
                            <strong>{check.recovery}/5</strong>
                          </span>
                        </div>
                        {check.nutritionQuestion && (
                          <p className="nutrition-checkin-question">
                            <Utensils size={15} />
                            <span>{check.nutritionQuestion}</span>
                          </p>
                        )}
                        {check.cycle && cycleGranted && (
                          <p className="health-checkin-cycle">Ciclo compartilhado: {check.cycle}</p>
                        )}
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="nutrition-history-empty">Ainda sem check-ins.</p>
                )}
              </section>
              <section className="panel nutrition-history" aria-labelledby="hydration-only-title">
                <div className="nutrition-section-heading">
                  <h2 id="hydration-only-title">Hidratação registrada</h2>
                  <Droplets size={18} />
                </div>
                {hydrationLogs.length ? (
                  <ul className="hydration-history-list">
                    {[...hydrationLogs].reverse().map((log) => (
                      <li key={log.id}>
                        <span>
                          <Droplets size={15} />
                          {formatStoredVolume(log.amountMl) ?? "0"} ml
                        </span>
                        <div>
                          <time dateTime={log.date}>{formatStoredDateTime(log.date)}</time>
                          {log.note && <small>{log.note}</small>}
                          {log.baselineMl ? (
                            <small>Referência inicial: {log.baselineMl} ml</small>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="nutrition-history-empty">Nenhum volume registrado.</p>
                )}
              </section>
            </div>
            <NutritionAthleteActivity
              athleteId={athleteId}
              questions={nutritionQuestions}
              adherence={nutritionAdherence}
              foodLogs={nutritionFoodLogs}
            />
            {cycleGranted ? (
              <div>
                <section className="panel nutrition-cycle-note">
                  <LockKeyhole size={17} />
                  <p>
                    Dados do ciclo compartilhados voluntariamente por{" "}
                    {selectedNutritionAthlete.name}. Use somente como contexto da conversa
                    nutricional.
                  </p>
                </section>
                {activeHormonalSignal && (
                  <HormonalFatigueSignalPanel signal={activeHormonalSignal} />
                )}
              </div>
            ) : (
              <LockedCycle />
            )}
          </>
        ) : null}
      </>
    );
  }

  return (
    <>
      <PageHeading
        title="Atendimentos nutricionais"
        description="Prontuário individual e acordos por encontro."
      />
      {rosterSection}
      {selectedNutritionAthlete && athleteId ? (
        <>
          <section className="panel nutrition-athlete-summary">
            <span className="nutrition-athlete-avatar large">
              {selectedNutritionAthlete.initials}
            </span>
            <div>
              <h2>{selectedNutritionAthlete.name}</h2>
              <p>
                #{selectedNutritionAthlete.number} · {selectedNutritionAthlete.position}
              </p>
            </div>
            <div className="nutrition-athlete-last-checkin">
              <span>Último check-in</span>
              {latestCheckIn ? (
                <strong>
                  {latestCheckIn.day} · disposição {latestCheckIn.energy}/5 · recuperação{" "}
                  {latestCheckIn.recovery}/5
                </strong>
              ) : (
                <strong>Ainda sem check-ins registrados</strong>
              )}
            </div>
          </section>
          <div className="nutrition-page-tabs" role="tablist" aria-label="Seções da nutrição">
            <button
              type="button"
              role="tab"
              aria-selected={nutritionTab === "novo"}
              className={`nutrition-page-tab${nutritionTab === "novo" ? " is-active" : ""}`}
              onClick={() => setNutritionTab("novo")}
            >
              <span>Novo atendimento</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={nutritionTab === "historico"}
              className={`nutrition-page-tab${nutritionTab === "historico" ? " is-active" : ""}`}
              onClick={() => setNutritionTab("historico")}
            >
              <span>Histórico de atendimentos</span>
              <span className="nutrition-page-tab-badge">{nutritionPlans.length}</span>
            </button>
          </div>
          {nutritionTab === "novo" ? (
            <div className="nutrition-workspace">
              <div className="nutrition-session-column">
                <section className="panel nutrition-session-form">
                  <div className="nutrition-section-heading nutrition-session-heading">
                    <h2>Registrar atendimento</h2>
                    <Button
                      type="button"
                      variant="outline"
                      className="nutrition-ai-shortcut"
                      onClick={focusAiSuggestionCard}
                    >
                      ✨ Sugestão de prontuário com IA
                    </Button>
                  </div>
                  <form
                    noValidate
                    onChange={() => {
                      if (saveStatus !== "idle") {
                        setSaveStatus("idle");
                        setSaveMessage(null);
                      }
                    }}
                    onSubmit={handleSaveNutritionAttendance}
                  >
                    <label className="field">
                      <span>Data do atendimento</span>
                      <input
                        className="input"
                        type="date"
                        value={planDate}
                        onChange={(event) => setPlanDate(event.target.value)}
                        required
                      />
                    </label>
                    <label className="field">
                      <span>Foco do atendimento</span>
                      <input
                        className="input"
                        value={planTitle}
                        onChange={(event) => setPlanTitle(event.target.value)}
                        placeholder="Ex.: Estratégia para semana de jogos"
                        required
                      />
                    </label>
                    <label className="field">
                      <span>Orientações e combinados</span>
                      <textarea
                        className="input"
                        value={planText}
                        onChange={(event) => setPlanText(event.target.value)}
                        placeholder="Registre os pontos combinados com a atleta."
                        rows={4}
                        required
                      />
                    </label>
                    <label className="field">
                      <span>
                        Dúvida ou relato da atleta <small>(opcional)</small>
                      </span>
                      <textarea
                        className="input"
                        value={athleteQuestion}
                        onChange={(event) => setAthleteQuestion(event.target.value)}
                        rows={2}
                      />
                    </label>
                    <fieldset className="nutrition-hydration-fields">
                      <legend>
                        <Droplets size={16} />
                        Hidratação discutida na consulta
                        <small>Opcional</small>
                      </legend>
                      <div className="nutrition-hydration-inputs">
                        <label className="field">
                          <span>Volume (ml)</span>
                          <input
                            className="input"
                            type="number"
                            min="1"
                            step="50"
                            value={hydration}
                            onChange={(event) => setHydration(event.target.value)}
                          />
                        </label>
                        <label className="field">
                          <span>Observação</span>
                          <input
                            className="input"
                            value={hydrationNote}
                            onChange={(event) => setHydrationNote(event.target.value)}
                          />
                        </label>
                      </div>
                    </fieldset>
                    <div
                      ref={aiBlockRef}
                      className={`nutrition-ai-block${aiHighlighted ? " is-highlighted" : ""}`}
                    >
                      <div className="nutrition-ai-block-head">
                        <h3>Sugestões com IA</h3>
                        <Button
                          type="button"
                          variant="outline"
                          className="app-outline-button nutrition-ai-generate"
                          onClick={() => void generateNutritionAiSuggestion()}
                          disabled={aiLoading || !selectedNutritionAthlete}
                        >
                          {aiLoading ? "Gerando..." : "✨ Gerar sugestão com IA"}
                        </Button>
                      </div>

                      {aiError ? (
                        <p className="nutri-error" role="alert">
                          {aiError}
                        </p>
                      ) : null}

                      {aiDraft ? (
                        <div className="nutrition-ai-draft">
                          <div className="nutrition-ai-draft-head">
                            <strong className="nutrition-ai-draft-title">
                              Sugestão gerada (rascunho)
                            </strong>
                            {isEditingDraft ? (
                              <span className="nutrition-ai-status is-editing">Editando</span>
                            ) : aiApplied ? (
                              <span className="nutrition-ai-status is-applied">Aplicado</span>
                            ) : (
                              <span className="nutrition-ai-status is-pending">
                                Aguardando revisão
                              </span>
                            )}
                          </div>

                          {isEditingDraft ? (
                            <textarea
                              className="input nutrition-ai-draft-text"
                              value={aiDraft}
                              onChange={(e) => {
                                setAiDraft(e.target.value);
                                setAiApplied(false);
                              }}
                              rows={10}
                              aria-label="Editar sugestão da IA"
                            />
                          ) : (
                            <NutritionAiDraftPreview text={aiDraft} />
                          )}

                          <div className="nutrition-ai-draft-actions">
                            <Button
                              type="button"
                              variant="outline"
                              className="app-outline-button"
                              onClick={() => {
                                setPlanText(aiDraft);
                                if (!planTitle.trim())
                                  setPlanTitle("Plano nutricional sugerido (IA)");
                                setAiApplied(true);
                              }}
                            >
                              Aplicar ao atendimento
                            </Button>
                            <Button
                              type="button"
                              variant={isEditingDraft ? "default" : "outline"}
                              className={isEditingDraft ? undefined : "app-outline-button"}
                              onClick={() => setIsEditingDraft((current) => !current)}
                            >
                              {isEditingDraft ? "Concluir edição" : "Editar"}
                            </Button>
                          </div>
                          <p className="nutrition-ai-disclaimer">
                            Sugestão gerada por IA — revisão obrigatória pela nutricionista antes de
                            publicar.
                          </p>
                        </div>
                      ) : (
                        <p className="muted small">Nenhuma sugestão gerada.</p>
                      )}
                    </div>

                    {saveMessage ? (
                      <p
                        className={`nutrition-ai-feedback ${saveStatus === "error" ? "is-error" : "is-success"}`}
                        role={saveStatus === "error" ? "alert" : "status"}
                        aria-live="polite"
                      >
                        {saveMessage}
                      </p>
                    ) : null}
                    <Button type="submit" disabled={saveStatus === "saving"}>
                      {saveStatus === "saving" ? "Salvando..." : "Salvar atendimento"}
                    </Button>
                  </form>
                </section>
              </div>
              <aside className="nutrition-context-column">
                <section
                  className="panel nutrition-checkins-section"
                  aria-labelledby="nutrition-checkins-title"
                >
                  <div className="nutrition-section-heading nutrition-checkins-heading">
                    <h2 id="nutrition-checkins-title">Check-ins</h2>
                    {nutritionCheckIns.length > 4 && (
                      <Button
                        type="button"
                        variant="outline"
                        className="nutrition-checkins-toggle"
                        onClick={() => setShowAllNutritionCheckIns((visible) => !visible)}
                      >
                        {showAllNutritionCheckIns ? "Menos" : "Todos"}
                      </Button>
                    )}
                  </div>
                  {visibleNutritionCheckIns.length ? (
                    <div className="nutrition-checkins-list">
                      {visibleNutritionCheckIns.map((check) => {
                        const energyTone = getCheckInMetricTone(check.energy);
                        const recoveryTone = getCheckInMetricTone(check.recovery);
                        const energyPct = `${(check.energy / 5) * 100}%`;
                        const recoveryPct = `${(check.recovery / 5) * 100}%`;
                        return (
                          <article className="nutrition-checkin" key={check.id}>
                            <div className="nutrition-checkin-date">
                              <span className="nutrition-checkin-date-badge">{check.day}</span>
                              {check.hydrationMl !== undefined && (
                                <span className="nutrition-checkin-sleep">
                                  <Droplets size={14} />
                                  {check.hydrationMl} ml
                                </span>
                              )}
                            </div>
                            <div className="nutrition-checkin-metrics">
                              <div className={`nutrition-checkin-metric is-${energyTone}`}>
                                <div className="nutrition-checkin-metric-head">
                                  <small>Disposição</small>
                                  <strong className="nutrition-metric-pill">
                                    {check.energy}/5
                                  </strong>
                                </div>
                                <div className="nutrition-metric-bar" aria-hidden="true">
                                  <span style={{ width: energyPct }} />
                                </div>
                              </div>
                              <div className={`nutrition-checkin-metric is-${recoveryTone}`}>
                                <div className="nutrition-checkin-metric-head">
                                  <small>Recuperação</small>
                                  <strong className="nutrition-metric-pill">
                                    {check.recovery}/5
                                  </strong>
                                </div>
                                <div className="nutrition-metric-bar" aria-hidden="true">
                                  <span style={{ width: recoveryPct }} />
                                </div>
                              </div>
                            </div>
                            {check.nutritionQuestion && (
                              <p className="nutrition-checkin-question">
                                <Utensils size={15} />
                                <span>{check.nutritionQuestion}</span>
                              </p>
                            )}
                            {check.cycle && cycleGranted && (
                              <p className="health-checkin-cycle">
                                Ciclo compartilhado: {check.cycle}
                              </p>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="nutrition-history-empty">Ainda sem check-ins.</p>
                  )}
                </section>
                <section
                  className="panel nutrition-history"
                  aria-labelledby="hydration-history-title"
                >
                  <div className="nutrition-section-heading">
                    <h2 id="hydration-history-title">Hidratação recente</h2>
                    <Droplets size={18} />
                  </div>
                  {hydrationLogs.length ? (
                    <ul className="hydration-history-list">
                      {[...hydrationLogs]
                        .reverse()
                        .slice(0, 5)
                        .map((log) => (
                          <li key={log.id}>
                            <span>
                              <Droplets size={15} />
                              {formatStoredVolume(log.amountMl) ?? "0"} ml
                            </span>
                            <div>
                              <time dateTime={log.date}>{formatStoredDateTime(log.date)}</time>
                              {log.note && <small>{log.note}</small>}
                              {log.baselineMl ? (
                                <small>Referência inicial: {log.baselineMl} ml</small>
                              ) : null}
                            </div>
                          </li>
                        ))}
                    </ul>
                  ) : (
                    <p className="nutrition-history-empty">Nenhum volume registrado.</p>
                  )}
                </section>
                <NutritionAthleteActivity
                  athleteId={athleteId}
                  questions={nutritionQuestions}
                  adherence={nutritionAdherence}
                  foodLogs={nutritionFoodLogs}
                />
              </aside>
            </div>
          ) : (
            <section
              className="panel nutrition-history nutrition-history-tab"
              aria-labelledby="nutrition-plans-title"
            >
              <div className="nutrition-section-heading">
                <h2 id="nutrition-plans-title">Atendimentos anteriores</h2>
                <span className="nutrition-history-count">{nutritionPlans.length}</span>
              </div>
              {nutritionPlans.length ? (
                <div className="nutrition-history-list">
                  {[...nutritionPlans].reverse().map((plan: NutritionPlan, index) => {
                    const planKey = nutritionPlanKey(plan, index);
                    const hydrationVolume = formatStoredVolume(plan?.hydrationVolumeMl);
                    const athleteQuestion = normalizeNutritionText(plan?.athleteQuestion);
                    const hydrationNote = normalizeNutritionText(plan?.hydrationNote);
                    const aiSuggestion = normalizeNutritionText(plan?.aiSuggestion);
                    const planTextValue = normalizeNutritionText(plan?.plan);
                    const authorName =
                      typeof plan?.authorName === "string" && plan.authorName.trim()
                        ? plan.authorName
                        : "Nut. Sofia Ribeiro";
                    const title =
                      typeof plan?.title === "string" && plan.title.trim()
                        ? plan.title
                        : "Atendimento nutricional";
                    const isSameAsAi =
                      Boolean(aiSuggestion) &&
                      Boolean(planTextValue) &&
                      aiSuggestion === planTextValue;
                    const showAiBlock = Boolean(aiSuggestion) && !isSameAsAi;
                    const mainText = planTextValue || aiSuggestion;
                    const hasDetails =
                      mainText.length > 220 ||
                      athleteQuestion.length > 0 ||
                      Boolean(hydrationVolume) ||
                      showAiBlock;
                    const expanded = Boolean(expandedPlans[planKey]) || !hasDetails;
                    const previewText =
                      mainText.length > 220 ? `${mainText.slice(0, 220).trimEnd()}...` : mainText;

                    return (
                      <article className="nutrition-plan" key={planKey}>
                        <div className="nutrition-plan-top">
                          <div className="nutrition-plan-meta">
                            <time>{formatStoredDate(plan?.date)}</time>
                            <strong>{title}</strong>
                            <small>{authorName}</small>
                          </div>
                          <div className="nutrition-plan-badges">
                            {aiSuggestion ? (
                              <span className="nutrition-plan-ai-badge">
                                Sugestão da IA aplicada
                              </span>
                            ) : null}
                          </div>
                        </div>

                        {athleteQuestion && (
                          <p className="nutrition-plan-question">
                            <span>Dúvida/relato</span>
                            {athleteQuestion}
                          </p>
                        )}

                        {mainText ? (
                          <div className="nutrition-plan-content">
                            <span className="nutrition-plan-content-label">
                              {isSameAsAi ? "Plano nutricional" : "Orientações e combinados"}
                            </span>
                            {expanded ? (
                              <NutritionAiDraftPreview text={mainText} />
                            ) : (
                              <p className="nutrition-plan-preview">{previewText}</p>
                            )}
                          </div>
                        ) : null}

                        {showAiBlock && expanded ? (
                          <div className="nutrition-plan-content">
                            <span className="nutrition-plan-content-label">
                              Sugestão da IA aplicada
                            </span>
                            <NutritionAiDraftPreview text={aiSuggestion} />
                          </div>
                        ) : null}

                        {expanded && hydrationVolume && (
                          <p className="nutrition-plan-hydration">
                            <span>Hidratação</span>
                            {hydrationVolume} ml
                            {hydrationNote ? ` · ${hydrationNote}` : ""}
                          </p>
                        )}

                        {hasDetails ? (
                          <button
                            type="button"
                            className="nutrition-plan-toggle"
                            onClick={() =>
                              setExpandedPlans((current) => ({
                                ...current,
                                [planKey]: !current[planKey],
                              }))
                            }
                          >
                            {expanded ? "Recolher" : "Ver plano completo"}
                          </button>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="nutrition-history-empty">
                  Nenhum atendimento registrado para esta atleta.
                </p>
              )}
            </section>
          )}
          {cycleGranted ? (
            <div>
              <section className="panel nutrition-cycle-note">
                <LockKeyhole size={17} />
                <p>
                  Dados do ciclo compartilhados voluntariamente por {selectedNutritionAthlete.name}.
                  Use somente como contexto da conversa nutricional.
                </p>
              </section>
              {activeHormonalSignal && <HormonalFatigueSignalPanel signal={activeHormonalSignal} />}
            </div>
          ) : (
            <LockedCycle />
          )}
        </>
      ) : null}
    </>
  );
}

function NutritionAthleteActivity({
  athleteId,
  questions,
  adherence,
  foodLogs,
}: {
  athleteId: string;
  questions: NutritionQuestion[];
  adherence: NutritionAdherence[];
  foodLogs: FoodLog[];
}) {
  const { replyNutritionQuestion } = useDemo();
  const [replies, setReplies] = useState<Record<string, string>>({});
  const adherenceLabels: Record<NutritionAdherence["window"], string> = {
    recovery: "Reposição pós-treino",
    "pre-training": "Refeição pré-treino",
    "post-training": "Refeição pós-treino",
  };
  const foodWindowLabels: Record<FoodWindow, string> = {
    "pre-training": "Pré-treino",
    "post-training": "Pós-treino",
    daily: "Refeições do dia",
  };

  return (
    <section className="panel nutrition-athlete-activity">
      <div className="nutrition-section-heading">
        <h2>Adesão e dúvidas da atleta</h2>
      </div>
      <div className="nutrition-athlete-food-logs">
        <h3>Alimentação registrada</h3>
        {foodLogs.length ? (
          [...foodLogs]
            .sort((a, b) => b.date.localeCompare(a.date))
            .slice(0, 5)
            .map((log) => {
              return (
                <article key={log.id}>
                  <strong>
                    {FOOD_MEAL_SLOTS.find((meal) => meal.id === log.mealSlot)?.label ??
                      foodWindowLabels[log.window]}
                  </strong>
                  <time dateTime={log.date}>{log.date}</time>
                  <ul>
                    {log.items.map((item) => {
                      const catalogFood = FOOD_CATALOG.find((food) => food.id === item.foodId);
                      const name = catalogFood?.name ?? item.foodId;
                      const unit = catalogFood?.unit ?? item.unit ?? "porção";
                      return (
                        <li key={item.foodId}>
                          {name}
                          {item.quantity ? ` · ${item.quantity} ${unit}` : ""}
                        </li>
                      );
                    })}
                    {log.customItem && <li>{log.customItem}</li>}
                  </ul>
                </article>
              );
            })
        ) : (
          <p className="nutrition-history-empty">Ainda sem alimentos registrados.</p>
        )}
      </div>
      <div className="nutrition-athlete-adherence">
        <h3>Janelas de recuperação</h3>
        {adherence.length ? (
          [...adherence].reverse().map((item) => (
            <p key={item.id}>
              <span>{adherenceLabels[item.window]}</span>
              <strong>{item.completed ? "Concluída" : "Não marcada"}</strong>
              <time dateTime={item.date}>{item.date}</time>
            </p>
          ))
        ) : (
          <p className="nutrition-history-empty">Ainda sem registros de adesão.</p>
        )}
      </div>
      <div className="nutrition-athlete-questions">
        <h3>Dúvidas e percepções</h3>
        {questions.length ? (
          [...questions].reverse().map((question) => (
            <article key={question.id}>
              <time dateTime={question.date}>{formatStoredDateTime(question.date)}</time>
              <p>{question.message}</p>
              {question.reply ? (
                <p className="nutrition-athlete-answer">
                  <strong>{question.responderName ?? "Nut. Sofia Ribeiro"}:</strong>{" "}
                  {question.reply}
                </p>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    replyNutritionQuestion(question.id, replies[question.id] ?? "", athleteId);
                    setReplies((current) => ({ ...current, [question.id]: "" }));
                  }}
                >
                  <label className="field" htmlFor={`nutrition-reply-${question.id}`}>
                    <span>Resposta para a atleta</span>
                    <input
                      id={`nutrition-reply-${question.id}`}
                      className="input"
                      value={replies[question.id] ?? ""}
                      onChange={(event) =>
                        setReplies((current) => ({
                          ...current,
                          [question.id]: event.target.value,
                        }))
                      }
                      placeholder="Escreva uma orientação acolhedora"
                      required
                    />
                  </label>
                  <Button type="submit" disabled={!(replies[question.id] ?? "").trim()}>
                    Enviar resposta
                  </Button>
                </form>
              )}
            </article>
          ))
        ) : (
          <p className="nutrition-history-empty">Ainda não há dúvidas enviadas.</p>
        )}
      </div>
    </section>
  );
}
