import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Activity,
  AlertTriangle,
  Check,
  CircleCheck,
  Droplets,
  Info,
  LockKeyhole,
  Moon,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { PageHeading, StatusBadge, NutritionDraftGrid, LockedCycle } from "./shared";
import { useDemo } from "./store";
import { createId } from "@/lib/id";
import {
  hasNutritionCycleConsent,
  NUTRITIONIST_NAME,
  NUTRITIONIST_ROLE,
  type Athlete,
  type NutritionDraft,
  type NutritionWeekPlan,
  type NutritionWeekPhase,
} from "@/data/demo";

type Tab = "acompanhamento" | "planos";
const WEEK_PHASES: Array<{ key: NutritionWeekPhase; label: string }> = [
  { key: "treino_regenerativo", label: "Treino regenerativo" },
  { key: "carga_intensa", label: "Carga intensa" },
  { key: "pre_jogo", label: "Pré-jogo" },
  { key: "jogo_pos_jogo", label: "Jogo / Pós-jogo" },
];

function phaseLabel(phase: NutritionWeekPhase) {
  return WEEK_PHASES.find((item) => item.key === phase)?.label ?? phase;
}

function redsTone(risk: NutritionWeekPlan["redsRisk"]) {
  if (risk === "Alto") return "pink";
  if (risk === "Atenção") return "amber";
  return "green";
}

function formatMl(value: number) {
  return `${value.toLocaleString("pt-BR")} ml`;
}

export function NutritionView({
  activeTab,
  onTabChange,
  onlyPriorityAlerts = false,
}: {
  activeTab?: Tab;
  onTabChange?: (tab: Tab) => void;
  onlyPriorityAlerts?: boolean;
} = {}) {
  const { state, approveNutrition, publishNutritionPlan, setNutritionalRisk } = useDemo();
  const [internalTab, setInternalTab] = useState<Tab>("acompanhamento");
  const tab = activeTab ?? internalTab;
  const setTab = (next: Tab) => {
    if (!activeTab) setInternalTab(next);
    onTabChange?.(next);
  };
  const [selectedAthleteId, setSelectedAthleteId] = useState<string | null>(null);
  const [localPhase, setLocalPhase] = useState<Record<string, NutritionWeekPhase>>({});
  const [localHydration, setLocalHydration] = useState<Record<string, number>>({});
  const [logisticEnabled, setLogisticEnabled] = useState<Record<string, boolean>>({});
  const [logisticText, setLogisticText] = useState<Record<string, string>>({});
  const [publishFeedback, setPublishFeedback] = useState<string>("");

  // IA modal state
  const [modalAthlete, setModalAthlete] = useState<Athlete | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState("");
  const [draftByAthlete, setDraftByAthlete] = useState<Record<string, NutritionDraft>>({});
  const [editedText, setEditedText] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);

  const plans = state.nutritionWeekPlans ?? [];
  const athletes = state.athletes.filter((athlete) => {
    if (!onlyPriorityAlerts) return true;
    const risk = plans.find((p) => p.athleteId === athlete.id)?.redsRisk;
    return risk === "Alto" || risk === "Atenção";
  });
  const selectedAthlete = state.athletes.find((a) => a.id === selectedAthleteId) ?? null;
  const selectedPlan = plans.find((p) => p.athleteId === selectedAthleteId) ?? null;

  useEffect(() => {
    if (!modalAthlete) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModalAthlete(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modalAthlete]);

  const getPlan = (athleteId: string) => plans.find((p) => p.athleteId === athleteId) ?? null;
  const getPhase = (athleteId: string): NutritionWeekPhase => {
    const local = localPhase[athleteId];
    if (local) return local;
    return getPlan(athleteId)?.activePhase ?? "treino_regenerativo";
  };
  const getHydration = (athleteId: string): number => {
    const local = localHydration[athleteId];
    if (typeof local === "number") return local;
    return getPlan(athleteId)?.hydrationTargetMl ?? 2600;
  };

  const openDrawer = (athleteId: string) => {
    setPublishFeedback("");
    setSelectedAthleteId(athleteId);
  };

  const openIamodal = async (athlete: Athlete) => {
    setModalAthlete(athlete);
    setModalError("");
    const existing = draftByAthlete[athlete.id];
    if (existing) return;

    const latest = state.checkIns
      .filter((c) => c.athleteId === athlete.id)
      .slice()
      .reverse()[0];
    const plan = getPlan(athlete.id);
    const nutritionConsent = hasNutritionCycleConsent(state, athlete.id);

    const payload = {
      atleta_id: athlete.id,
      nome_atleta: athlete.name,
      fadiga: latest?.fatigue ?? 3,
      energia: latest?.energy ?? 3,
      sono_h: latest?.sleep ?? 7,
      dor: latest?.pain ?? 0,
      fase_ciclo: nutritionConsent ? (latest?.cyclePhase || "não informada") : "não informada (sem consentimento)",
      carga_treino: athlete.load >= 115 ? "alta" : athlete.load >= 95 ? "moderada" : "leve",
      objetivo: "Prevenção de RED-S e recuperação com energia disponível",
      observacoes: plan ? `Risco RED-S: ${plan.redsRisk}. ${plan.redsReason}` : "Sem observações adicionais.",
    };

    setModalLoading(true);
    try {
      const res = await fetch("http://localhost:8000/analisar-checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as Record<string, unknown>;
      const sugestao =
        (typeof data["sugestao_ia"] === "string" && data["sugestao_ia"]) ||
        (typeof data["rascunho_nutricional"] === "string" && data["rascunho_nutricional"]) ||
        (typeof data["rascunho"] === "string" && data["rascunho"]) ||
        (typeof data["rascunho_ia"] === "string" && data["rascunho_ia"]) ||
        (typeof data["sugestao"] === "string" && data["sugestao"]) ||
        "";
      const normalized: NutritionDraft = {
        ...(data as Partial<NutritionDraft>),
        id: (typeof data["id"] === "string" && (data["id"] as string)) || createId(),
        athleteId: athlete.id,
        risco: (data["risco"] as NutritionDraft["risco"]) ?? "Baixo",
        rascunho_ia: sugestao,
        status: (data["status"] as NutritionDraft["status"]) ?? "pendente",
      };
      setDraftByAthlete((current) => ({ ...current, [athlete.id]: normalized }));
      setEditedText((current) => ({ ...current, [normalized.id]: normalized.rascunho_ia }));
      setNutritionalRisk({ athleteId: athlete.id, risco: normalized.risco, confianca_pct: 0 });
    } catch {
      setModalError("Não foi possível gerar a sugestão agora. Verifique se o serviço local em http://localhost:8000 está ativo.");
    } finally {
      setModalLoading(false);
    }
  };

  const approveDraft = async (athlete: Athlete, draft: NutritionDraft) => {
    const textoFinal = editedText[draft.id] ?? draft.rascunho_ia;
    const plan = getPlan(athlete.id);
    try {
      await fetch("http://localhost:8000/aprovar-sugestao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto_final: textoFinal, nutricionista: `${NUTRITIONIST_NAME} · ${NUTRITIONIST_ROLE}` }),
      });
    } catch {
      // mantém aprovação local mesmo sem backend
    }
    approveNutrition({
      id: createId(),
      athleteId: athlete.id,
      texto_final: textoFinal,
      nutricionista: `${NUTRITIONIST_NAME} · ${NUTRITIONIST_ROLE}`,
      date: new Date().toLocaleDateString("pt-BR"),
    });
    publishNutritionPlan(athlete.id, {
      publishedText: textoFinal,
      approvedByAI: true,
      hydrationTargetMl: getHydration(athlete.id),
      activePhase: getPhase(athlete.id),
      redsRisk: draft.risco,
      redsReason: plan?.redsReason ?? "Risco atualizado a partir da revisão nutricional com IA.",
    });
    setDraftByAthlete((current) => ({ ...current, [athlete.id]: { ...draft, rascunho_ia: textoFinal, status: "enviado" } }));
    setEditingId(null);
  };

  const publishPlan = (athlete: Athlete) => {
    const plan = getPlan(athlete.id);
    const phase = getPhase(athlete.id);
    const phasePlan = plan?.weekPlans.find((item) => item.phase === phase);
    const defaultLogistic = "Reforçar pausa de hidratação e oferta de carboidrato + proteína após o treino intenso.";
    const logistic = logisticEnabled[athlete.id] ? ((logisticText[athlete.id] ?? defaultLogistic).trim()) : "";
    const publishedText =
      plan?.publishedText ||
      [
        `Foco: ${phasePlan?.foco ?? "Energia disponível e recuperação."}`,
        `Pré-treino: ${phasePlan?.preTreino ?? "-"}`,
        `Pós-treino: ${phasePlan?.posTreino ?? "-"}`,
        `Hidratação: meta ${formatMl(getHydration(athlete.id))}. ${phasePlan?.hidratacao ?? ""}`,
      ].join("\n");

    publishNutritionPlan(athlete.id, {
      hydrationTargetMl: getHydration(athlete.id),
      activePhase: phase,
      publishedText,
      approvedByAI: plan?.approvedByAI ?? false,
      ...(logistic ? { logisticNoteForStaff: logistic } : {}),
    });
    setPublishFeedback(`Plano de ${athlete.name} publicado no app da atleta.`);
  };

  const modalDraft = modalAthlete ? draftByAthlete[modalAthlete.id] : undefined;
  const modalApproved = modalAthlete ? (state.approvedNutrition ?? []).find((item) => item.athleteId === modalAthlete.id) : undefined;
  const modalPlan = modalAthlete ? getPlan(modalAthlete.id) : undefined;
  const modalIsEditing = !!modalDraft && editingId === modalDraft.id;

  return (
    <div className="nutrition-module">
      <PageHeading
        title={onlyPriorityAlerts ? "Alertas nutricionais prioritários" : "Nutrição esportiva"}
        description={
          onlyPriorityAlerts
            ? "Atletas com sinal preventivo ativo de RED-S (risco alto ou atenção) para revisão imediata."
            : `${NUTRITIONIST_NAME} · ${NUTRITIONIST_ROLE} · Energia disponível, recuperação e prevenção de RED-S.`
        }
      />

      <div className="nutrition-tabs" role="tablist" aria-label="Módulo de nutrição">
        <button type="button" role="tab" aria-selected={tab === "acompanhamento"} className={`nutrition-tab ${tab === "acompanhamento" ? "is-active" : ""}`} onClick={() => setTab("acompanhamento")}>
          Acompanhamento Nutricional
        </button>
        <button type="button" role="tab" aria-selected={tab === "planos"} className={`nutrition-tab ${tab === "planos" ? "is-active" : ""}`} onClick={() => setTab("planos")}>
          Planos e Elenco
        </button>
      </div>

      {tab === "acompanhamento" && (
        <div className="nutrition-tab-panel">
          <section className="panel nutrition-panel">
            <div className="section-title">
              <div>
                <h2>{onlyPriorityAlerts ? "Alertas ativos de RED-S" : "Prevenção de RED-S"}</h2>
                <p className="small-muted">
                  {onlyPriorityAlerts
                    ? "Apenas atletas com risco Alto ou Atenção. Revise o caso e gere a orientação com apoio da IA."
                    : "Sinais explicáveis: baixa energia disponível + fadiga alta + queda de recuperação. Linguagem de cuidado, sem restrição calórica."}
                </p>
              </div>
              <span className="nutrition-panel-tag"><AlertTriangle /> {onlyPriorityAlerts ? "Prioridade clínica" : "Monitoramento preventivo"}</span>
            </div>
            <div className="reds-grid">
              {athletes.map((athlete) => {
                const plan = getPlan(athlete.id);
                if (!plan) return null;
                const tone = redsTone(plan.redsRisk);
                return (
                  <article className={`reds-card reds-card-${tone}`} key={athlete.id}>
                    <div className="reds-card-top">
                      <div className="athlete-cell">
                        <span className="avatar">{athlete.initials}</span>
                        <div>
                          <strong>{athlete.name}</strong>
                          <span>{athlete.position}</span>
                        </div>
                      </div>
                      <span className={`reds-pill reds-pill-${tone}`}>{plan.redsRisk}</span>
                    </div>
                    <p className="reds-reason">{plan.redsReason}</p>
                    <div className="reds-indicators">
                      <span className="reds-indicator"><Activity /> Energia: {plan.energyAvailability}</span>
                      <span className="reds-indicator"><Moon /> Sono/check-in: em acompanhamento</span>
                      <span className="reds-indicator"><TrendingUp /> Recuperação: monitorada</span>
                    </div>
                    <div className="reds-actions">
                      {!onlyPriorityAlerts && (
                        <Button variant="outline" className="nutri-btn-outline" onClick={() => openDrawer(athlete.id)}>Abrir plano</Button>
                      )}
                      <Button className="nutri-btn-approve" onClick={() => void openIamodal(athlete)}><Sparkles /> Revisar com IA</Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {!onlyPriorityAlerts && (
          <section className="panel nutrition-panel">
            <div className="section-title">
              <div>
                <h2>Adesão de hidratação</h2>
                <p className="small-muted">Meta diária em ml e adesão semanal estimada (apoio à recuperação e disponibilidade energética).</p>
              </div>
            </div>
            <div className="hydration-grid">
              {athletes.map((athlete) => {
                const plan = getPlan(athlete.id);
                if (!plan) return null;
                const pct = Math.max(0, Math.min(100, plan.hydrationAdherencePct));
                return (
                  <article className="hydration-card" key={athlete.id}>
                    <div className="hydration-card-head">
                      <div className="athlete-cell">
                        <span className="avatar">{athlete.initials}</span>
                        <div>
                          <strong>{athlete.name}</strong>
                          <span>Meta: {formatMl(plan.hydrationTargetMl)}</span>
                        </div>
                      </div>
                      <strong className="hydration-pct">{pct}%</strong>
                    </div>
                    <div className="hydration-meter" aria-label={`Adesão hídrica de ${athlete.name}`}>
                      <div className="hydration-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="small-muted">Adesão semanal à meta hídrica.</p>
                  </article>
                );
              })}
            </div>
          </section>
          )}
        </div>
      )}

      {tab === "planos" && (
        <div className="nutrition-tab-panel">
          <section className="panel nutrition-panel">
            <div className="section-title">
              <div>
                <h2>Planos e elenco</h2>
                <p className="small-muted">Planejamento por fase da semana, hidratação e publicação para a aba Alimentação da atleta.</p>
              </div>
            </div>
            <div className="nutrition-roster-grid">
              {athletes.map((athlete) => {
                const plan = getPlan(athlete.id);
                const approved = (state.approvedNutrition ?? []).find((item) => item.athleteId === athlete.id);
                return (
                  <article className="nutrition-roster-card" key={athlete.id}>
                    <div className="nutrition-roster-top">
                      <div className="athlete-cell">
                        <span className="avatar">{athlete.initials}</span>
                        <div>
                          <strong>{athlete.name}</strong>
                          <span>{athlete.position}</span>
                        </div>
                      </div>
                      <StatusBadge status={athlete.status} />
                    </div>
                    <div className="nutrition-roster-meta">
                      <span><Droplets /> {plan ? formatMl(plan.hydrationTargetMl) : "—"}</span>
                      <span>Adesão {plan?.hydrationAdherencePct ?? 0}%</span>
                    </div>
                    <button
                      type="button"
                      className={`nutrition-suggestion-badge ${approved ? "nutrition-approved-badge" : ""}`}
                      onClick={() => void openIamodal(athlete)}
                    >
                      {approved ? "✓ Aprovada com supervisão" : "✨ Sugestão nutricional da IA disponível"}
                    </button>
                    <div className="nutrition-roster-actions">
                      <Button variant="outline" className="nutri-btn-outline" onClick={() => openDrawer(athlete.id)}>Abrir planejamento</Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      <Sheet open={!!selectedAthlete} onOpenChange={(open) => { if (!open) setSelectedAthleteId(null); }}>
        <SheetContent side="right" className="nutrition-drawer">
          {selectedAthlete && selectedPlan && (
            <>
              <SheetTitle className="nutrition-drawer-title">{selectedAthlete.name}</SheetTitle>
              <SheetDescription className="nutrition-drawer-subtitle">
                {NUTRITIONIST_NAME} · {NUTRITIONIST_ROLE} · planejamento individual
              </SheetDescription>

              <div className="nutrition-drawer-block">
                <label className="nutrition-field-label" htmlFor="week-phase">Fase da semana</label>
                <select
                  id="week-phase"
                  className="input nutrition-select"
                  value={getPhase(selectedAthlete.id)}
                  onChange={(e) => setLocalPhase((current) => ({ ...current, [selectedAthlete.id]: e.target.value as NutritionWeekPhase }))}
                >
                  {WEEK_PHASES.map((phase) => (
                    <option key={phase.key} value={phase.key}>{phase.label}</option>
                  ))}
                </select>
              </div>

              {(() => {
                const phase = getPhase(selectedAthlete.id);
                const phasePlan = selectedPlan.weekPlans.find((item) => item.phase === phase) ?? selectedPlan.weekPlans[0];
                if (!phasePlan) return null;
                return (
                  <div className="nutrition-phase-cards">
                    <article className="nutrition-phase-card">
                      <h3>Pré-treino</h3>
                      <p>{phasePlan.preTreino}</p>
                    </article>
                    <article className="nutrition-phase-card">
                      <h3>Pós-treino / recuperação</h3>
                      <p>{phasePlan.posTreino}</p>
                    </article>
                    <article className="nutrition-phase-card nutrition-phase-card-wide">
                      <h3>Foco da fase · {phasePlan.label}</h3>
                      <p>{phasePlan.foco}</p>
                      <p className="nutrition-phase-hydration"><Droplets /> {phasePlan.hidratacao}</p>
                    </article>
                  </div>
                );
              })()}

              <div className="nutrition-drawer-block">
                <label className="nutrition-field-label" htmlFor="hydration-target">Meta hídrica diária (ml)</label>
                <div className="nutrition-hydration-control">
                  <input
                    id="hydration-target"
                    className="input nutrition-input"
                    type="number"
                    min={1500}
                    max={5000}
                    step={100}
                    value={getHydration(selectedAthlete.id)}
                    onChange={(e) => setLocalHydration((current) => ({ ...current, [selectedAthlete.id]: Number(e.target.value) }))}
                  />
                  <span className="nutrition-hydration-hint">Atual: {formatMl(getHydration(selectedAthlete.id))}</span>
                </div>
              </div>

              <div className="nutrition-drawer-block">
                <div className="nutrition-block-head">
                  <h3>Correlação com ciclo menstrual</h3>
                  <span className="nutrition-privacy-tag"><LockKeyhole /> LGPD</span>
                </div>
                {hasNutritionCycleConsent(state, selectedAthlete.id) ? (
                  <div className="nutrition-cycle-guidance">
                    <p className="small-muted">Consentimento nutricional ativo. Orientações correlacionadas à fase do ciclo (sem contagem calórica punitiva).</p>
                    <div className="nutrition-cycle-list">
                      {selectedPlan.cycleGuidance.map((item) => (
                        <article className="nutrition-cycle-card" key={item.phase}>
                          <strong>{item.label}</strong>
                          <p>{item.guidance}</p>
                        </article>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="nutrition-locked-wrap">
                    <LockedCycle />
                    <p className="small-muted">Sem consentimento nutricional para dados do ciclo. Orientações de ciclo permanecem bloqueadas.</p>
                  </div>
                )}
              </div>

              <div className="nutrition-drawer-block">
                <Button className="nutri-btn-approve nutrition-ai-trigger" onClick={() => void openIamodal(selectedAthlete)}>
                  <Sparkles /> Gerar / Revisar sugestão com IA
                </Button>
              </div>

              <div className="nutrition-drawer-block nutrition-logistic-box">
                <div className="nutrition-switch-row">
                  <div>
                    <strong>Publicar orientação logística para a comissão técnica</strong>
                    <p className="small-muted">Mensagem estritamente logística (hidratação/pausas/reforço alimentar). Sem dados clínicos ou de ciclo.</p>
                  </div>
                  <Switch
                    checked={!!logisticEnabled[selectedAthlete.id]}
                    onCheckedChange={(checked) => setLogisticEnabled((current) => ({ ...current, [selectedAthlete.id]: checked }))}
                    aria-label="Publicar orientação logística para a comissão técnica"
                  />
                </div>
                {logisticEnabled[selectedAthlete.id] && (
                  <label className="nutrition-field-label" htmlFor="logistic-note">
                    Prévia da mensagem logística
                    <textarea
                      id="logistic-note"
                      className="nutri-editor nutrition-logistic-textarea"
                      value={logisticText[selectedAthlete.id] ?? "Reforçar pausa de hidratação e oferta de carboidrato + proteína após o treino intenso."}
                      onChange={(e) => setLogisticText((current) => ({ ...current, [selectedAthlete.id]: e.target.value }))}
                    />
                  </label>
                )}
              </div>

              {publishFeedback && <p className="nutrition-feedback" role="status">{publishFeedback}</p>}

              <div className="nutrition-drawer-actions">
                <Button className="nutri-btn-approve nutrition-publish-btn" onClick={() => publishPlan(selectedAthlete)}>
                  <Check /> Publicar plano no app da atleta
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {modalAthlete && typeof document !== "undefined" && createPortal(
        <div className="nutri-modal-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalAthlete(null); }}>
          <div className="nutri-modal" role="dialog" aria-modal="true" aria-label="Revisão Nutricional · IA">
            <header className="nutri-modal-header">
              <div className="nutri-modal-title-row">
                <div className="nutri-modal-title-block">
                  <h2 className="nutri-modal-title">Revisão Nutricional · IA</h2>
                  <p className="nutri-modal-subtitle">Revisão humana obrigatória antes do envio à atleta</p>
                </div>
                <button type="button" className="nutri-modal-close" onClick={() => setModalAthlete(null)} aria-label="Fechar"><X /></button>
              </div>
              <div className="nutri-modal-profile-row">
                <div className="nutri-modal-athlete">
                  <span className="nutri-modal-avatar">{modalAthlete.initials}</span>
                  <strong className="nutri-modal-athlete-name">{modalAthlete.name}</strong>
                  <span className={`nutri-risk ${modalDraft?.risco === "Alto" ? "nutri-risk-pink" : modalDraft?.risco === "Baixo" ? "nutri-risk-green" : "nutri-risk-blue"}`}>
                    {modalDraft?.risco ?? modalPlan?.redsRisk ?? "Atenção"}
                  </span>
                </div>
                <div className="nutri-summary">
                  <div className="nutri-summary-card"><Moon /><div className="nutri-summary-copy"><small>Sono médio</small><strong>{(() => { const c = state.checkIns.filter((i) => i.athleteId === modalAthlete.id).slice().reverse()[0]; return c?.sleep ? `${c.sleep.toFixed(1).replace(".", ",")}h` : "6,3h"; })()}</strong></div></div>
                  <div className="nutri-summary-card"><TrendingUp /><div className="nutri-summary-copy"><small>Carga semanal</small><strong>{`${modalAthlete.load >= 100 ? "+" : ""}${modalAthlete.load - 100}%`}</strong></div></div>
                  <div className="nutri-summary-card"><Droplets /><div className="nutri-summary-copy"><small>Fase / Foco</small><strong>{modalPlan ? phaseLabel(getPhase(modalAthlete.id)) : "Recuperação"}</strong></div></div>
                </div>
              </div>
            </header>

            <div className="nutri-modal-body">
              {modalError && <p className="nutri-error">{modalError}</p>}
              {modalLoading ? (
                <div className="nutri-loading"><span className="nutri-loading-spinner" />Gerando sugestão personalizada...</div>
              ) : modalDraft ? (
                <>
                  {modalApproved && (
                    <div className="nutri-approved-banner">
                      <strong className="nutri-approved-banner-title"><CircleCheck /> Aprovada com supervisão</strong>
                      <span className="nutri-approved-banner-meta">{NUTRITIONIST_NAME} · {NUTRITIONIST_ROLE}</span>
                    </div>
                  )}
                  {modalIsEditing ? (
                    <textarea className="nutri-editor" value={editedText[modalDraft.id] ?? modalDraft.rascunho_ia} onChange={(e) => setEditedText((current) => ({ ...current, [modalDraft.id]: e.target.value }))} />
                  ) : (
                    <NutritionDraftGrid text={(modalApproved?.texto_final && !modalIsEditing) ? modalApproved.texto_final : (editedText[modalDraft.id] ?? modalDraft.rascunho_ia)} />
                  )}
                </>
              ) : (
                <div className="nutri-empty"><Info /><p>Nenhuma sugestão disponível. Clique em gerar para solicitar a análise.</p></div>
              )}
            </div>

            <footer className="nutri-modal-footer">
              <p className="nutri-footer-note">A IA apoia a triagem. A conduta final é definida pela nutricionista.</p>
              <div className="nutri-footer-actions">
                {modalDraft && modalDraft.status !== "enviado" && (
                  <Button variant="outline" className="nutri-btn-outline" onClick={() => { setEditingId(modalIsEditing ? null : modalDraft.id); if (editedText[modalDraft.id] === undefined) setEditedText((current) => ({ ...current, [modalDraft.id]: modalDraft.rascunho_ia })); }}>
                    {modalIsEditing ? "Cancelar edição" : "Editar"}
                  </Button>
                )}
                {modalDraft && modalDraft.status !== "enviado" && (
                  <Button className="nutri-btn-approve" onClick={() => void approveDraft(modalAthlete, modalDraft)}>
                    <Check /> Aprovar e enviar para a atleta
                  </Button>
                )}
                {(!modalDraft || modalDraft.status === "enviado") && (
                  <Button variant="outline" className="nutri-btn-outline" onClick={() => setModalAthlete(null)}>Fechar</Button>
                )}
              </div>
            </footer>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
