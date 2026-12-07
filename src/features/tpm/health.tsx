import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  Activity,
  Bell,
  CircleCheck,
  ClipboardCheck,
  HeartPulse,
  History,
  LockKeyhole,
  Moon,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  Users,
  Info,
  Check,
  Plus,
  Save,
  FileText,
  ExternalLink,
  Droplets,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useDemo } from "./store";
import {
  Workspace,
  PageHeading,
  StatusBadge,
  Sparkline,
  EvolutionChart,
  LockedCycle,
  CareNote,
  NutritionDraftGrid,
} from "./shared";
import { selectForProfile, sleepLabel, type Athlete, type Status, type NutritionDraft } from "@/data/demo";
import { buildLoadReportHtml } from "@/lib/load-report";
import { NutritionView } from "./nutrition";
export function HealthWorkspace() {
  const { state, record, logAccess, addClinicalRecord, approveNutrition } = useDemo();
  const view = selectForProfile(state, "health");
  const [tab, setTab] = useState("alerts");
  const [healthRole, setHealthRole] = useState("Fisioterapeuta");
  const [selectedId, setSelectedId] = useState("");
  const [why, setWhy] = useState(false);
  const [selectedAthlete, setSelectedAthlete] = useState<Athlete | null>(null);
  const [action, setAction] = useState("Encaminhar para avaliação fisioterapêutica");
  const [note, setNote] = useState("");
  const [guidance, setGuidance] = useState(
    "Treino adaptado por 7 dias; evitar sprints máximos até a reavaliação.",
  );
  const [publish, setPublish] = useState(true);
  const [saved, setSaved] = useState(false);
  const [reportPopupBlocked, setReportPopupBlocked] = useState(false);
  const [nutritionDrafts, setNutritionDrafts] = useState<NutritionDraft[]>([]);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [editedTexts, setEditedTexts] = useState<Record<string, string>>({});
  const [nutritionLoading, setNutritionLoading] = useState(false);
  const [nutritionError, setNutritionError] = useState("");
  const [nutritionDraftByAthlete, setNutritionDraftByAthlete] = useState<Record<string, NutritionDraft>>({});
  const [nutritionEditingId, setNutritionEditingId] = useState<string | null>(null);
  const [nutritionEditedText, setNutritionEditedText] = useState<Record<string, string>>({});
  const [nutritionModalAthlete, setNutritionModalAthlete] = useState<Athlete | null>(null);
  const [nutritionModalLoading, setNutritionModalLoading] = useState(false);

  useEffect(() => {
    if (!nutritionModalAthlete) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNutritionModalAthlete(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [nutritionModalAthlete]);
  const alerts = view.alerts;
  const alert = alerts.find((a) => a.id === selectedId);
  const athlete = view.athletes.find((a) => a.id === alert?.athleteId);
  const checks = (view.checkIns ?? []).filter((c) => c.athleteId === alert?.athleteId);
  const records = (view.providencias ?? []).filter((p) => p.athleteId === alert?.athleteId);
  const activeAthlete = selectedAthlete
    ? (view.athletes.find((item) => item.id === selectedAthlete.id) ?? selectedAthlete)
    : null;
  function openAlert(id: string) {
    setSelectedId(id);
    setSaved(false);
    setNote("");
  }
  function openLoadReport() {
    if (!athlete || !alert) return;
    const reportWindow = window.open("", "_blank");
    if (!reportWindow) {
      setReportPopupBlocked(true);
      return;
    }
    setReportPopupBlocked(false);
    reportWindow.opener = null;
    reportWindow.document.write(
      buildLoadReportHtml({
        athlete,
        alert,
        checkIns: checks,
        generatedAt: new Date().toLocaleString("pt-BR"),
      }),
    );
    reportWindow.document.close();
  }
  async function loadNutritionDrafts(): Promise<NutritionDraft[]> {
    setNutritionLoading(true);
    setNutritionError("");
    try {
      const response = await fetch("http://localhost:8000/rascunhos-nutricionista");
      if (!response.ok) throw new Error("Não foi possível carregar os rascunhos.");
      const data = await response.json();
      const drafts = (Array.isArray(data) ? data : data.rascunhos ?? []) as NutritionDraft[];
      setNutritionDrafts(drafts);
      setNutritionDraftByAthlete(
        drafts.reduce<Record<string, NutritionDraft>>((map, draft) => {
          const athleteId = draft.athleteId ?? "camila";
          map[athleteId] = draft;
          return map;
        }, {}),
      );
      return drafts;
    } catch (error) {
      setNutritionError(error instanceof Error ? error.message : "Erro ao conectar à API nutricional.");
      return [];
    } finally {
      setNutritionLoading(false);
    }
  }

  useEffect(() => {
    void loadNutritionDrafts();
  }, []);

  async function approveDraft(draft: NutritionDraft) {
    const textoFinal =
      nutritionEditedText[draft.id] ?? editedTexts[draft.id] ?? draft.rascunho_ia;
    try {
      const response = await fetch(`http://localhost:8000/aprovar-rascunho/${draft.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto_final: textoFinal, nutricionista: "Nut. Sofia Ribeiro · Nutricionista Esportiva" }),
      });
      if (!response.ok) throw new Error("Não foi possível aprovar o rascunho.");
      approveNutrition({
        id: draft.id,
        athleteId: draft.athleteId ?? "camila",
        texto_final: textoFinal,
        nutricionista: "Nut. Sofia Ribeiro · Nutricionista Esportiva",
        date: "Hoje · agora",
      });
      setNutritionDrafts((current) =>
        current.map((item) => (item.id === draft.id ? { ...item, status: "enviado" } : item)),
      );
      setNutritionDraftByAthlete((current) =>
        Object.fromEntries(
          Object.entries(current).map(([athleteId, item]) => [
            athleteId,
            item.id === draft.id ? { ...item, status: "enviado" as const } : item,
          ]),
        ),
      );
      setEditingDraftId(null);
      setNutritionEditingId(null);
      setNutritionModalAthlete(null);
    } catch (error) {
      setNutritionError(error instanceof Error ? error.message : "Erro ao enviar a orientação.");
    }
  }
  async function openNutritionReview(activeAthlete: Athlete) {
    if (healthRole !== "Nutricionista") return;
    setNutritionModalAthlete(activeAthlete);
    setNutritionError("");

    const existing = nutritionDraftByAthlete[activeAthlete.id];
    if (existing) return;

    setNutritionModalLoading(true);
    const loadedDrafts = await loadNutritionDrafts();
    const loadedForAthlete = loadedDrafts.find(
      (draft) => (draft.athleteId ?? "camila") === activeAthlete.id,
    );
    if (loadedForAthlete) {
      setNutritionModalLoading(false);
      return;
    }

    const latestCheck = (view.checkIns ?? [])
      .filter((check) => check.athleteId === activeAthlete.id)
      .slice()
      .reverse()[0];

    try {
      const response = await fetch("http://localhost:8000/analisar-checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: activeAthlete.name,
          horas_sono: latestCheck?.sleep ?? 6,
          qualidade_sono: latestCheck?.recovery ?? 3,
          variacao_carga_pct: activeAthlete.load - 100,
          rpe: latestCheck?.fatigue ?? 3,
          dor_muscular: latestCheck?.pain ?? 0,
          estresse: latestCheck ? 6 - latestCheck.energy : 3,
          fase_ciclo: latestCheck?.cyclePhase ?? "",
        }),
      });
      if (!response.ok) throw new Error("A API nutricional não respondeu.");
      const result = await response.json();
      if (result?.rascunho_ia || result?.sugestao) {
        const generated: NutritionDraft = {
          id: String(result.id ?? `nutrition-${activeAthlete.id}`),
          athleteId: activeAthlete.id,
          atleta_nome: activeAthlete.name,
          risco: ["Baixo", "Atenção", "Alto"].includes(result.risco)
            ? result.risco
            : activeAthlete.status === "Avaliação necessária"
              ? "Alto"
              : "Atenção",
          rascunho_ia: String(result.rascunho_ia ?? result.sugestao),
          status: "pendente",
        };
        setNutritionDraftByAthlete((current) => ({ ...current, [activeAthlete.id]: generated }));
        setNutritionDrafts((current) => [
          generated,
          ...current.filter((draft) => draft.athleteId !== activeAthlete.id),
        ]);
      }
    } catch {
      setNutritionError(
        "A API local de IA nutricional está offline no momento. Use os rascunhos disponíveis ou tente novamente em instantes.",
      );
    } finally {
      setNutritionModalLoading(false);
    }
  }
  return (
    <Workspace
      profile="health"
      tab={tab}
      healthRole={healthRole}
      setTab={(value) => {
        setTab(value);
        setSelectedId("");
      }}
      alertCount={alerts.filter((a) => a.isNew).length}
    >
      <div className="health-role-bar">
        <label htmlFor="health-role">
          Perfil clínico ativo
          <select
            id="health-role"
            className="input"
            value={healthRole}
            onChange={(event) => setHealthRole(event.target.value)}
          >
            <option>Fisioterapeuta</option>
            <option>Médico / Médica</option>
            <option>Nutricionista</option>
            <option>Psicólogo / Psicóloga</option>
          </select>
        </label>
      </div>
      {nutritionModalAthlete && typeof document !== "undefined" && createPortal(
        <div
          className="nutri-modal-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setNutritionModalAthlete(null);
          }}
        >
          {(() => {
            const modalAthlete = nutritionModalAthlete;
            const draft = nutritionDraftByAthlete[modalAthlete.id];
            const approved = (state.approvedNutrition ?? []).find(
              (item) => item.athleteId === modalAthlete.id,
            );
            const isEditing = !!draft && nutritionEditingId === draft.id;
            const isSent = !!draft && draft.status === "enviado";
            const text = draft
              ? nutritionEditedText[draft.id] ?? draft.rascunho_ia
              : "";
            const modalLatestCheck = (view.checkIns ?? [])
              .filter((check) => check.athleteId === modalAthlete.id)
              .slice()
              .reverse()[0];
            const sleepSummary = modalLatestCheck?.sleep
              ? `${modalLatestCheck.sleep.toFixed(1).replace(".", ",")}h`
              : "6,3h";
            const loadSummary = `${modalAthlete.load >= 100 ? "+" : ""}${modalAthlete.load - 100}%`;
            const focusSummary = modalLatestCheck?.cyclePhase || "Recuperação";
            const riskLabel = draft?.risco ?? (modalAthlete.status === "Avaliação necessária" ? "Alto" : "Atenção");
            const riskClass =
              riskLabel === "Alto" ? "nutri-risk nutri-risk-pink" : riskLabel === "Baixo" ? "nutri-risk nutri-risk-green" : "nutri-risk nutri-risk-blue";

            return (
              <div className="nutri-modal" role="dialog" aria-modal="true" aria-label="Revisão Nutricional · IA">
                <header className="nutri-modal-header">
                  <div className="nutri-modal-title-row">
                    <div className="nutri-modal-title-block">
                      <h2 className="nutri-modal-title">Revisão Nutricional · IA</h2>
                      <p className="nutri-modal-subtitle">Revisão humana obrigatória antes do envio à atleta</p>
                    </div>
                    <button
                      type="button"
                      className="nutri-modal-close"
                      onClick={() => setNutritionModalAthlete(null)}
                      aria-label="Fechar"
                    >
                      <X />
                    </button>
                  </div>
                  <div className="nutri-modal-profile-row">
                    <div className="nutri-modal-athlete">
                      <span className="nutri-modal-avatar">{modalAthlete.initials}</span>
                      <strong className="nutri-modal-athlete-name">{modalAthlete.name}</strong>
                      <span className={riskClass}>{riskLabel}</span>
                    </div>
                    <div className="nutri-summary">
                      <div className="nutri-summary-card">
                        <Moon />
                        <div className="nutri-summary-copy">
                          <small>Sono médio</small>
                          <strong>{sleepSummary}</strong>
                        </div>
                      </div>
                      <div className="nutri-summary-card">
                        <TrendingUp />
                        <div className="nutri-summary-copy">
                          <small>Carga semanal</small>
                          <strong>{loadSummary}</strong>
                        </div>
                      </div>
                      <div className="nutri-summary-card">
                        <Droplets />
                        <div className="nutri-summary-copy">
                          <small>Fase / Foco</small>
                          <strong>{focusSummary}</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </header>

                <div className="nutri-modal-body">
                  {approved ? (
                    <>
                      <div className="nutri-approved-banner">
                        <strong className="nutri-approved-banner-title"><CircleCheck /> Aprovada com supervisão</strong>
                        <span className="nutri-approved-banner-meta">Nut. Sofia Ribeiro · Nutricionista Esportiva</span>
                      </div>
                      {isEditing ? (
                        <textarea
                          className="nutri-editor"
                          value={text || approved.texto_final}
                          onChange={(event) => {
                            if (draft) {
                              setNutritionEditedText((current) => ({
                                ...current,
                                [draft.id]: event.target.value,
                              }));
                            }
                          }}
                          aria-label={`Editar orientação aprovada de ${modalAthlete.name}`}
                        />
                      ) : (
                        <NutritionDraftGrid text={approved.texto_final} />
                      )}
                    </>
                  ) : nutritionModalLoading ? (
                    <div className="nutri-loading">
                      <span className="nutri-loading-spinner" />
                      Gerando sugestão personalizada...
                    </div>
                  ) : draft ? (
                    isEditing ? (
                      <textarea
                        className="nutri-editor"
                        value={text}
                        onChange={(event) =>
                          setNutritionEditedText((current) => ({
                            ...current,
                            [draft.id]: event.target.value,
                          }))
                        }
                        aria-label={`Editar sugestão de ${modalAthlete.name}`}
                      />
                    ) : (
                      <NutritionDraftGrid text={draft.rascunho_ia} />
                    )
                  ) : (
                    <div className="nutri-empty">
                      <Info />
                      <p>Nenhuma sugestão disponível. Verifique a conexão com a API local.</p>
                    </div>
                  )}

                  {nutritionError && <p className="nutri-error">{nutritionError}</p>}
                </div>

                {draft && !approved && (
                  <footer className="nutri-modal-footer">
                    <p className="nutri-footer-note">A IA apoia a triagem. A conduta final é definida pela nutricionista.</p>
                    <div className="nutri-footer-actions">
                      {!isSent && (
                        <Button
                          variant="outline"
                          className="nutri-btn-outline"
                          onClick={() => {
                            setNutritionEditingId(isEditing ? null : draft.id);
                            setNutritionEditedText((current) =>
                              current[draft.id] === undefined
                                ? { ...current, [draft.id]: draft.rascunho_ia }
                                : current,
                            );
                          }}
                        >
                          {isEditing ? "Cancelar edição" : "Editar"}
                        </Button>
                      )}
                      {!isSent && (
                        <Button
                          className="nutri-btn-approve"
                          onClick={() => void approveDraft(draft)}
                        >
                          <Check /> Aprovar e enviar para a atleta
                        </Button>
                      )}
                    </div>
                  </footer>
                )}
                {approved && (
                  <footer className="nutri-modal-footer">
                    <p className="nutri-footer-note">A IA apoia a triagem. A conduta final é definida pela nutricionista.</p>
                    <div className="nutri-footer-actions">
                      {draft && (
                        <Button
                          variant="outline"
                          className="nutri-btn-outline"
                          onClick={() => {
                            setNutritionEditingId(isEditing ? null : draft.id);
                            setNutritionEditedText((current) =>
                              current[draft.id] === undefined
                                ? { ...current, [draft.id]: approved.texto_final }
                                : current,
                            );
                          }}
                        >
                          {isEditing ? "Cancelar edição" : "Editar"}
                        </Button>
                      )}
                      <Button variant="outline" className="nutri-btn-outline" onClick={() => setNutritionModalAthlete(null)}>
                        Fechar
                      </Button>
                    </div>
                  </footer>
                )}
              </div>
            );
          })()}
        </div>,
        document.body,
      )}
      {healthRole === "Nutricionista" && <NutritionView />}
      {healthRole !== "Nutricionista" && tab === "alerts" && (
        <>
          <PageHeading
            title={alert ? "Um olhar mais atento" : "Central de cuidado"}
            description={
              alert
                ? "Conecte os sinais e registre os próximos passos do cuidado."
                : "Sinais que merecem atenção. Pessoas que merecem cuidado."
            }
          />
          {!alert && (
            <>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl">
                  Alertas do elenco{" "}
                  <span className="small-muted ml-2">
                    {alerts.length} {alerts.length === 1 ? "registro" : "registros"}
                  </span>
                </h2>
                <span className="small-muted flex items-center gap-2">
                  <Stethoscope size={16} />
                  Visão de saúde
                </span>
              </div>
              {alerts.length === 0 ? (
                <div className="panel empty-state">
                  <CircleCheck />
                  <h2>Nenhum alerta novo por aqui.</h2>
                  <p>
                    O acompanhamento continua. Os registros das atletas ajudam a identificar sinais
                    que sugerem avaliação.
                  </p>
                  <Button variant="outline" onClick={() => setTab("athletes")}>
                    <Users />
                    Ver atletas
                    <ArrowRight />
                  </Button>
                </div>
              ) : (
                alerts
                  .slice()
                  .reverse()
                  .map((a) => {
                    const person = view.athletes.find((p) => p.id === a.athleteId);
                    return (
                      <article className="panel alert-card" key={a.id}>
                        <div className="alert-card-head">
                          <div className="athlete-cell">
                            <span className="avatar">{person?.initials}</span>
                            <div>
                              <strong>{person?.name}</strong>
                              <span>Jogadora A · Meio-campista</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            {a.isNew && <span className="new-badge">Novo</span>}
                            <StatusBadge status={a.resolved ? "Em acompanhamento" : "Atenção"} />
                          </div>
                        </div>
                        <h3>{a.resolved ? "Cuidado em andamento" : "Alerta de atenção"}</h3>
                        <p>
                          {a.resolved
                            ? "Providência registrada. Acompanhar a evolução da atleta."
                            : "Desconforto recorrente, aumento de carga e sono reduzido podem indicar necessidade de avaliação."}
                        </p>
                        <div className="flex flex-wrap justify-between gap-4 items-center mt-6">
                          <span className="small-muted flex gap-2 items-center">
                            <Bell size={14} />
                            {a.isNew
                              ? "Gerado após o check-in de hoje"
                              : "Registro acompanhado pela fisioterapia"}
                          </span>
                          <Button
                            variant={a.isNew ? "default" : "outline"}
                            onClick={() => openAlert(a.id)}
                          >
                            Ver alerta
                            <ArrowRight />
                          </Button>
                        </div>
                      </article>
                    );
                  })
              )}
              <section className="mt-8">
                <div className="section-title">
                  <h2>Últimos cuidados registrados</h2>
                  <History size={18} className="text-muted-foreground" />
                </div>
                <div className="timeline">
                  {(view.providencias ?? [])
                    .slice()
                    .reverse()
                    .slice(0, 3)
                    .map((p) => (
                      <div className="timeline-item" key={p.id}>
                        <span className="timeline-icon">
                          <ClipboardCheck />
                        </span>
                        <div>
                          <strong>
                            {view.athletes.find((a) => a.id === p.athleteId)?.name} · {p.action}
                          </strong>
                          <p>{p.guidance || p.note}</p>
                          <time>{p.date}</time>
                        </div>
                      </div>
                    ))}
                </div>
              </section>
            </>
          )}
          {alert && athlete && (
            <>
              <Button variant="quiet" className="mb-5 -ml-4" onClick={() => setSelectedId("")}>
                <ArrowLeft />
                Todos os alertas
              </Button>
              <div className="alert-detail-heading">
                <div className="flex items-center gap-14">
                  <div className="athlete-cell">
                    <span className="avatar">{athlete.initials}</span>
                    <div>
                      <h2>{athlete.name}</h2>
                      <span>Jogadora A · {athlete.position}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {alert.isNew && <span className="new-badge">Novo</span>}
                  <StatusBadge status={athlete.status} />
                </div>
              </div>
              <div className="health-layout">
                <section className="panel">
                  <div className="section-title">
                    <h2>Pontos identificados</h2>
                    <Button variant="link" size="sm" onClick={() => setWhy(true)}>
                      <Info />
                      Por que este alerta?
                    </Button>
                  </div>
                  <div className="points-grid">
                    <div className="point">
                      <Activity className="point-icon" />
                      <h3>Histórico na região</h3>
                      <strong>Coxa direita</strong>
                      <p>Lesão muscular em 2025 · tratada</p>
                      <Sparkline values={[8, 7, 5, 3, 2, 1, 0, 0]} dashed />
                    </div>
                    <div className="point">
                      <HeartPulse className="point-icon" />
                      <h3>Desconforto recorrente</h3>
                      <strong>{alert.consecutive} check-ins</strong>
                      <p>Consecutivos na mesma região</p>
                      <Sparkline values={checks.slice(-7).map((c) => c.pain)} />
                    </div>
                    <div className="point">
                      <TrendingUp className="point-icon" />
                      <h3>Carga semanal</h3>
                      <strong className="text-data">+{alert.loadIncrease}%</strong>
                      <p>Acima da média das últimas 4 semanas</p>
                      <Sparkline values={[84, 92, 100, 108, 124]} />
                    </div>
                    <div className="point">
                      <Moon className="point-icon" />
                      <h3>Sono médio</h3>
                      <strong>{sleepLabel(alert.sleepAverage)}</strong>
                      <p>Nos últimos 14 registros</p>
                      <Sparkline values={checks.slice(-7).map((c) => c.sleep)} />
                    </div>
                  </div>
                  <div className="suggestions">
                    <h3>Ações sugeridas</h3>
                    <ul className="list-none p-0 m-0">
                      {[
                        "Encaminhar para avaliação fisioterapêutica",
                        "Revisar a carga de treino",
                        "Acompanhar a evolução do desconforto",
                        "Registrar decisões e orientações",
                      ].map((s) => (
                        <li key={s}>
                          <CircleCheck />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <CareNote className="mt-6" />
                </section>
                <div>
                  <form
                    className="panel record-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      record(
                        {
                          action,
                          note: note.trim(),
                          guidance: guidance.trim(),
                          published: publish,
                        },
                        athlete.id,
                      );
                      setSaved(true);
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <ClipboardCheck size={20} className="text-data" />
                      <h2>Registrar providência</h2>
                    </div>
                    <p className="small-muted">Transforme os sinais em um próximo passo.</p>
                    {saved && (
                      <div className="success" role="status">
                        <CircleCheck className="shrink-0" size={20} />
                        <div>
                          <strong>Providência registrada.</strong>
                          <p className="mt-1">
                            {publish
                              ? "Orientação publicada para a comissão técnica e para a atleta."
                              : "Registro privado, disponível à atleta e à equipe de saúde."}
                          </p>
                        </div>
                      </div>
                    )}
                    <div className="field">
                      <label htmlFor="action">Ação de cuidado</label>
                      <select
                        id="action"
                        className="input"
                        value={action}
                        onChange={(e) => setAction(e.target.value)}
                      >
                        {[
                          "Encaminhar para avaliação fisioterapêutica",
                          "Revisar a carga de treino",
                          "Acompanhar a evolução do desconforto",
                          "Registrar decisões e orientações",
                        ].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    {action === "Revisar a carga de treino" && (
                      <div className="load-report-action">
                        <p>
                          Consulte a evolução de carga, sono e recuperação em uma visualização
                          ampliada.
                        </p>
                        <Button type="button" variant="outline" onClick={openLoadReport}>
                          <FileText />
                          Abrir relatório em nova aba
                          <ExternalLink />
                        </Button>
                        {reportPopupBlocked && (
                          <span role="alert">
                            A nova aba foi bloqueada pelo navegador. Permita pop-ups para este site
                            e tente novamente.
                          </span>
                        )}
                      </div>
                    )}
                    <div className="field">
                      <label htmlFor="clinical-note">Nota do atendimento</label>
                      <textarea
                        id="clinical-note"
                        className="input"
                        placeholder="Registre a decisão e o acompanhamento…"
                        required
                        maxLength={2000}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                      />
                      <span className="form-note">
                        <LockKeyhole />
                        Este registro não é exibido à comissão técnica.
                      </span>
                    </div>
                    <div className="field">
                      <label htmlFor="guidance">Orientação funcional para a comissão técnica</label>
                      <textarea
                        id="guidance"
                        className="input"
                        required={publish}
                        maxLength={1000}
                        value={guidance}
                        onChange={(e) => setGuidance(e.target.value)}
                      />
                      <span className="small-muted">
                        Somente a orientação funcional será compartilhada. Não inclua dados clínicos
                        ou íntimos.
                      </span>
                    </div>
                    <div className="record-switch">
                      <label htmlFor="publish">Publicar para a comissão técnica</label>
                      <Switch id="publish" checked={publish} onCheckedChange={setPublish} />
                    </div>
                    <Button type="submit" size="lg" disabled={saved}>
                      <Check />
                      {saved ? "Providência salva" : "Salvar providência"}
                    </Button>
                  </form>
                  {records.length > 0 && (
                    <section className="mt-6">
                      <h3 className="text-lg">Linha do tempo de cuidado</h3>
                      <div className="timeline">
                        {records
                          .slice()
                          .reverse()
                          .map((p) => (
                            <div className="timeline-item" key={p.id}>
                              <span className="timeline-icon">
                                <ClipboardCheck />
                              </span>
                              <div>
                                <strong>{p.action}</strong>
                                <p>{p.note}</p>
                                <p>{p.guidance}</p>
                                <time>
                                  {p.date} ·{" "}
                                  {p.published ? "Orientação publicada" : "Registro privado"}
                                </time>
                              </div>
                            </div>
                          ))}
                      </div>
                    </section>
                  )}
                </div>
              </div>
            </>
          )}
          <Dialog open={why} onOpenChange={setWhy}>
            <DialogContent className="confirm-modal">
              <DialogTitle>Por que este alerta?</DialogTitle>
              <DialogDescription>
                Três critérios foram identificados em conjunto. Esse padrão pode indicar necessidade
                de avaliação.
              </DialogDescription>
              {alert && (
                <ul className="rules-list">
                  <li>
                    <CircleCheck />
                    <span>
                      <strong>3 check-ins consecutivos</strong> com desconforto na mesma região (
                      {alert.region}).
                    </span>
                  </li>
                  <li>
                    <CircleCheck />
                    <span>
                      Carga semanal <strong>+{alert.loadIncrease}%</strong> acima da média de 4
                      semanas. Critério: ao menos +20%.
                    </span>
                  </li>
                  <li>
                    <CircleCheck />
                    <span>
                      Sono médio de <strong>{sleepLabel(alert.sleepAverage)}</strong> nos últimos 14
                      registros. Critério: abaixo de 6h.
                    </span>
                  </li>
                </ul>
              )}
              <p className="small-muted">
                O histórico de lesão é um contexto de cuidado, não um critério obrigatório do
                alerta.
              </p>
              <CareNote />
            </DialogContent>
          </Dialog>
        </>
      )}
      {healthRole !== "Nutricionista" && tab === "athletes" && (
        <>
          <PageHeading
            title="Cada atleta, uma trajetória"
            description="Histórico e acompanhamento para um cuidado conectado."
          />
          <div className="health-athletes">
            {view.athletes.map((a) => (
              <article className="panel health-athlete" key={a.id}>
                <div className="health-athlete-top">
                  <span className="avatar">{a.initials}</span>
                  <div>
                    <h2>{a.name}</h2>
                    <p className="small-muted mt-1">
                      #{a.number} · {a.position}
                    </p>
                  </div>
                </div>
                <StatusBadge status={a.status} />
                {healthRole === "Nutricionista" &&
                  (a.status === "Avaliação necessária" || a.status === "Atenção") &&
                  (state.approvedNutrition ?? []).some((item) => item.athleteId === a.id) ? (
                    <button
                      type="button"
                      className="nutrition-suggestion-badge nutrition-approved-badge"
                      onClick={() => void openNutritionReview(a)}
                    >
                      ✓ Aprovada com supervisão
                    </button>
                  ) : healthRole === "Nutricionista" ? (
                    <button
                      type="button"
                      className="nutrition-suggestion-badge"
                      onClick={() => void openNutritionReview(a)}
                    >
                      ✨ Sugestão nutricional da IA disponível
                    </button>
                  ) : null}
                <p className="text-muted-foreground text-sm">{a.functional}</p>
                <Button
                  variant="outline"
                  className="justify-between"
                  onClick={() => {
                    setSelectedAthlete(a);
                    if (healthRole === "Nutricionista") {
                      void openNutritionReview(a);
                      setSelectedAthlete(null);
                    }
                    logAccess({
                      viewer: "Dra. Helena Duarte · Profissional de saúde",
                      dataViewed: `Ficha clínico-esportiva de ${a.name}`,
                      event: "viewed",
                    });
                    if (
                      view.consents?.some((consent) => consent.athleteId === a.id && consent.cycle)
                    )
                      logAccess({
                        viewer: "Dra. Helena Duarte · Profissional de saúde",
                        dataViewed: `Registro do ciclo de ${a.name}`,
                        event: "viewed",
                      });
                  }}
                >
                  Ver ficha da atleta
                  <ArrowRight />
                </Button>
              </article>
            ))}
          </div>
          <Sheet
            open={!!selectedAthlete}
            onOpenChange={(open) => {
              if (!open) setSelectedAthlete(null);
            }}
          >
            <SheetContent className="detail-drawer">
              <SheetTitle>Ficha da atleta</SheetTitle>
              <SheetDescription>Histórico clínico-esportivo e acompanhamento.</SheetDescription>
              {activeAthlete && (
                <>
                  <div className="drawer-profile">
                    <span className="avatar">{activeAthlete.initials}</span>
                    <div>
                      <h2 className="text-2xl mb-2">{activeAthlete.name}</h2>
                      <StatusBadge status={activeAthlete.status} />
                    </div>
                  </div>
                  <ClinicalRecordForm athlete={activeAthlete} onSave={addClinicalRecord} />
                  <section className="drawer-section">
                    <h3>Evolução recente</h3>
                    {(view.checkIns ?? []).some((c) => c.athleteId === activeAthlete.id) ? (
                      <EvolutionChart
                        checks={(view.checkIns ?? []).filter(
                          (c) => c.athleteId === activeAthlete.id,
                        )}
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Sem check-ins registrados nesta demo.
                      </p>
                    )}
                  </section>
                  <section className="drawer-section">
                    <h3>Relatos dos check-ins</h3>
                    {(view.checkIns ?? [])
                      .filter((check) => check.athleteId === activeAthlete.id)
                      .slice(-3)
                      .reverse()
                      .map((check) => (
                        <article className="health-checkin-record" key={check.id}>
                          <strong>{check.day}</strong>
                          <p>
                            Disposição {check.energy}/5 · Cansaço {check.fatigue}/5 · Recuperação{" "}
                            {check.recovery}/5 · Sono {sleepLabel(check.sleep)}
                          </p>
                          {(check.regions ?? (check.region ? [check.region] : [])).length > 0 && (
                            <p>
                              Desconforto:{" "}
                              {(check.regions ?? [check.region])
                                .filter(Boolean)
                                .map(
                                  (region) =>
                                    `${region} (${check.pains?.[region] ?? check.pain}/10)`,
                                )
                                .join(", ")}
                            </p>
                          )}
                          {check.energyObservation && <p>Disposição: {check.energyObservation}</p>}
                          {check.fatigueObservation && <p>Cansaço: {check.fatigueObservation}</p>}
                          {check.recoveryObservation && (
                            <p>Recuperação: {check.recoveryObservation}</p>
                          )}
                          {check.cycle && <p className="health-checkin-cycle">{check.cycle}</p>}
                        </article>
                      ))}
                  </section>
                  <section className="drawer-section">
                    <h3>Lesões e tratamentos</h3>
                    {(view.injuries ?? []).filter((i) => i.athleteId === activeAthlete.id)
                      .length ? (
                      <div className="timeline">
                        {(view.injuries ?? [])
                          .filter((i) => i.athleteId === activeAthlete.id)
                          .map((i) => (
                            <div className="timeline-item" key={i.id}>
                              <span className="timeline-icon">
                                <Activity />
                              </span>
                              <div>
                                <strong>{i.description}</strong>
                                <p>{i.treatment}</p>
                                <time>{i.date}</time>
                              </div>
                            </div>
                          ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Nenhuma lesão registrada nesta demo.
                      </p>
                    )}
                  </section>
                  <section className="drawer-section">
                    <h3>Avaliações e registros de saúde</h3>
                    <div className="timeline">
                      {(view.clinicalRecords ?? [])
                        .filter((item) => item.athleteId === activeAthlete.id)
                        .slice()
                        .reverse()
                        .map((item) => (
                          <div className="timeline-item" key={item.id}>
                            <span className="timeline-icon">
                              <ClipboardCheck />
                            </span>
                            <div>
                              <strong>{item.title}</strong>
                              <p>
                                {item.kind}
                                {item.region ? ` · ${item.region}` : ""}
                              </p>
                              <p>{item.details}</p>
                              {item.treatment && <p>{item.treatment}</p>}
                              <time>{item.date}</time>
                            </div>
                          </div>
                        ))}
                    </div>
                  </section>
                  <section className="drawer-section">
                    {(view.consents ?? []).some(
                      (c) => c.athleteId === activeAthlete.id && c.cycle,
                    ) ? (
                      <>
                        <h3>Registro do ciclo</h3>
                        <p>
                          {(view.checkIns ?? [])
                            .filter((c) => c.athleteId === activeAthlete.id)
                            .at(-1)?.cycle || "Não informado"}
                        </p>
                      </>
                    ) : (
                      <LockedCycle />
                    )}
                  </section>
                  <section className="drawer-section">
                    <h3>Providências e orientações</h3>
                    {(view.providencias ?? [])
                      .filter((p) => p.athleteId === activeAthlete.id)
                      .map((p) => (
                        <div className="guidance" key={p.id}>
                          <p>{p.guidance || p.note}</p>
                          <time>{p.date}</time>
                        </div>
                      ))}
                  </section>
                  <section className="drawer-section">
                    <h3>Sugestão Nutricional da IA (Rascunho Editável)</h3>
                    {healthRole === "Nutricionista" ? (
                      (() => {
                        const draft = nutritionDraftByAthlete[activeAthlete.id];
                        if (!draft) {
                          return (
                            <div className="nutrition-fallback">
                              <Info />
                              <p>Nenhum rascunho disponível para esta atleta.</p>
                            </div>
                          );
                        }
                        const isEditing = nutritionEditingId === draft.id;
                        const isSent = draft.status === "enviado";
                        const text = nutritionEditedText[draft.id] ?? draft.rascunho_ia;
                        return (
                          <article className="panel nutrition-drawer-card">
                            <div className="nutrition-draft-head">
                              <strong>Rascunho gerado por IA · Revisão obrigatória da nutricionista</strong>
                              <span className={`nutrition-risk ${draft.risco === "Alto" ? "tone-pink" : draft.risco === "Atenção" ? "tone-blue" : "tone-green"}`}>
                                {draft.risco}
                              </span>
                            </div>
                            {isSent ? (
                              <div className="nutrition-sent">
                                <CircleCheck />
                                <strong>Enviado para a atleta</strong>
                              </div>
                            ) : isEditing ? (
                              <textarea
                                className="input nutrition-editor"
                                rows={7}
                                value={text}
                                onChange={(event) =>
                                  setNutritionEditedText((current) => ({
                                    ...current,
                                    [draft.id]: event.target.value,
                                  }))
                                }
                                aria-label={`Editar rascunho de ${activeAthlete.name}`}
                              />
                            ) : (
                              <p className="nutrition-draft-text">{draft.rascunho_ia}</p>
                            )}
                            {!isSent && (
                              <div className="nutrition-actions">
                                <Button
                                  variant="outline"
                                  onClick={() => {
                                    setNutritionEditingId(isEditing ? null : draft.id);
                                    setNutritionEditedText((current) =>
                                      current[draft.id] === undefined
                                        ? { ...current, [draft.id]: draft.rascunho_ia }
                                        : current,
                                    );
                                  }}
                                >
                                  {isEditing ? "Cancelar edição" : "Editar antes de enviar"}
                                </Button>
                                <Button
                                  className="nutrition-approve"
                                  onClick={() => void approveDraft(draft)}
                                >
                                  <Check /> Aprovar e enviar para a atleta
                                </Button>
                              </div>
                            )}
                          </article>
                        );
                      })()
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Disponível apenas no perfil clínico Nutricionista.
                      </p>
                    )}
                  </section>
                  <CareNote className="mt-8" />
                </>
              )}
            </SheetContent>
          </Sheet>
        </>
      )}
      {healthRole !== "Nutricionista" && tab === "nutrition" && (
        <>
          <PageHeading
            title="Sugestões nutricionais"
            description="Rascunhos gerados por IA aguardando revisão humana antes de chegar à atleta."
          />
          {nutritionError && <div className="panel mb-6 text-sm text-destructive">{nutritionError}</div>}
          {nutritionLoading ? (
            <div className="panel empty-state">Carregando rascunhos…</div>
          ) : nutritionDrafts.length === 0 ? (
            <div className="panel empty-state">
              <CircleCheck />
              <h2>Nenhum rascunho pendente.</h2>
              <p>Novas sugestões geradas pela equipe clínica aparecerão aqui.</p>
            </div>
          ) : (
            <div className="nutrition-drafts">
              {nutritionDrafts.map((draft) => {
                const isEditing = editingDraftId === draft.id;
                const sent = draft.status === "enviado";
                const athleteName = draft.atleta_nome ?? draft.nome_atleta ?? "Camila S.";
                const riskTone = draft.risco === "Alto"
                  ? "tone-pink"
                  : draft.risco === "Atenção"
                    ? "tone-blue"
                    : "tone-green";
                return (
                  <article className="panel nutrition-draft-card" key={draft.id}>
                    <div className="nutrition-draft-head">
                      <div className="athlete-cell">
                        <span className="avatar">{athleteName.split(" ").map((word) => word[0]).join("").slice(0, 2)}</span>
                        <div>
                          <strong>{athleteName}</strong>
                          <span>{sent ? "Enviado para a atleta" : "Sugestão gerada por IA · Aguardando revisão"}</span>
                        </div>
                      </div>
                      <span className={`nutrition-risk ${riskTone}`}>{draft.risco}</span>
                    </div>
                    {sent ? (
                      <div className="nutrition-sent">
                        <CircleCheck />
                        <strong>Enviado para a atleta</strong>
                      </div>
                    ) : isEditing ? (
                      <textarea
                        className="input nutrition-editor"
                        rows={7}
                        value={editedTexts[draft.id] ?? draft.rascunho_ia}
                        onChange={(event) =>
                          setEditedTexts((current) => ({ ...current, [draft.id]: event.target.value }))
                        }
                        aria-label={`Editar rascunho de ${athleteName}`}
                      />
                    ) : (
                      <div className="nutrition-document">
                        <Sparkles className="nutrition-document-spark" />
                        {formatNutritionDraft(draft.rascunho_ia).map((line, index) => (
                          <div
                            className={line.isBullet ? "nutrition-document-line bullet" : "nutrition-document-line"}
                            key={`${index}-${line.parts.join("")}`}
                          >
                            {line.parts.map((part, partIndex) =>
                              /^\*\*(.*)\*\*$/.test(part) || /^(pré-treino:|pós-treino:|hidratação:)$/i.test(part) ? (
                                <strong key={`${partIndex}-${part}`}>
                                  {part.replace(/^\*\*|\*\*$/g, "")}
                                </strong>
                              ) : (
                                <span key={`${partIndex}-${part}`}>{part}</span>
                              ),
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {!sent && (
                      <div className="nutrition-actions">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setEditingDraftId(isEditing ? null : draft.id);
                            setEditedTexts((current) =>
                              current[draft.id] === undefined
                                ? { ...current, [draft.id]: draft.rascunho_ia }
                                : current,
                            );
                          }}
                        >
                          {isEditing ? "Cancelar edição" : "Editar antes de enviar"}
                        </Button>
                        <Button className="nutrition-approve" onClick={() => void approveDraft(draft)}>
                          <Check /> Aprovar e enviar para a atleta
                        </Button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
      {healthRole !== "Nutricionista" && tab === "contents" && (
        <>
          <PageHeading
            title="Conteúdos preventivos"
            description="Materiais revisados pela equipe clínica para apoiar o cuidado contínuo."
          />
          <div className="prevention-grid">
            {[
              {
                title: "Carga e recuperação",
                role: "Fisioterapia",
                text: "Adaptação progressiva, sinais de sobrecarga e critérios para reavaliar.",
              },
              {
                title: "Prevenção de lesões",
                role: "Equipe médica",
                text: "Aquecimento, fortalecimento, técnica e encaminhamento profissional quando necessário.",
              },
              {
                title: "Sono e prontidão",
                role: "Comissão multidisciplinar",
                text: "Rotinas de sono, recuperação e comunicação segura entre atleta e equipe.",
              },
              {
                title: "Ciclo e bem-estar",
                role: "Equipe clínica",
                text: "Registro voluntário, privacidade e acompanhamento longitudinal sem inferência diagnóstica.",
              },
            ].map((content) => (
              <article className="panel prevention-card" key={content.title}>
                <span className="prevention-status">
                  <CircleCheck size={15} /> Revisado para demonstração
                </span>
                <h2>{content.title}</h2>
                <p>{content.text}</p>
                <div className="prevention-meta">
                  <span>{content.role}</span>
                  <span>Versão piloto 1.0</span>
                </div>
              </article>
            ))}
          </div>
          <p className="prevention-note">
            Na implantação real, materiais devem ter responsáveis clínicos, data de revisão,
            referências científicas e processo de aprovação institucional.
          </p>
        </>
      )}
    </Workspace>
  );
}

const availabilityOptions = ["Disponível", "Treino adaptado", "Em avaliação"];

function ClinicalRecordForm({
  athlete,
  onSave,
}: {
  athlete: Athlete;
  onSave: ReturnType<typeof useDemo>["addClinicalRecord"];
}) {
  const [expanded, setExpanded] = useState(false);
  const [kind, setKind] = useState<
    "Lesão/ocorrência" | "Avaliação funcional" | "Tratamento/recuperação"
  >("Avaliação funcional");
  const [date, setDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate(),
    ).padStart(2, "0")}`;
  });
  const [title, setTitle] = useState("");
  const [region, setRegion] = useState("");
  const [details, setDetails] = useState("");
  const [treatment, setTreatment] = useState("");
  const [status, setStatus] = useState<Status>(athlete.status);
  const [availability, setAvailability] = useState(athlete.availability);
  const [load, setLoad] = useState(String(athlete.load));
  const [functional, setFunctional] = useState(athlete.functional);
  const [publishGuidance, setPublishGuidance] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <section className="drawer-section clinical-record-section">
      <div className="clinical-record-heading">
        <div>
          <h3>Dados da atleta</h3>
          <p>Registre avaliações e atualize o acompanhamento clínico-esportivo.</p>
        </div>
        <Button
          variant={expanded ? "outline" : "default"}
          onClick={() => {
            setExpanded((open) => !open);
            setSaved(false);
          }}
        >
          {expanded ? <ArrowLeft /> : <Plus />}
          {expanded ? "Fechar" : "Novo registro"}
        </Button>
      </div>
      {saved && (
        <div className="success" role="status">
          <CircleCheck size={19} />
          <span>
            Registro salvo. Os dados clínicos ficam visíveis apenas para a atleta e profissionais de
            saúde.
          </span>
        </div>
      )}
      {expanded && (
        <form
          className="clinical-record-form"
          onSubmit={(event) => {
            event.preventDefault();
            onSave(
              {
                kind,
                date,
                title: title.trim(),
                region: region.trim(),
                details: details.trim(),
                treatment: treatment.trim(),
              },
              athlete.id,
              {
                status,
                availability,
                load: Number(load),
                functional: functional.trim() || athlete.functional,
              },
              publishGuidance && Boolean(functional.trim()),
            );
            setSaved(true);
            setExpanded(false);
            setTitle("");
            setRegion("");
            setDetails("");
            setTreatment("");
          }}
        >
          <p className="clinical-record-privacy">
            <LockKeyhole size={15} />
            Notas clínicas não são compartilhadas com a comissão técnica.
          </p>
          <label className="field">
            <span>Tipo de registro</span>
            <select
              className="input"
              value={kind}
              onChange={(event) => setKind(event.target.value as typeof kind)}
            >
              <option>Avaliação funcional</option>
              <option>Lesão/ocorrência</option>
              <option>Tratamento/recuperação</option>
            </select>
          </label>
          <div className="clinical-record-grid">
            <label className="field">
              <span>Data do registro</span>
              <input
                className="input"
                type="date"
                required
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Região / contexto</span>
              <input
                className="input"
                maxLength={100}
                value={region}
                onChange={(event) => setRegion(event.target.value)}
                placeholder="Ex.: coxa direita"
              />
            </label>
          </div>
          <label className="field">
            <span>Título do registro</span>
            <input
              className="input"
              required
              maxLength={140}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ex.: Avaliação de mobilidade"
            />
          </label>
          <label className="field">
            <span>Observações clínicas e achados</span>
            <textarea
              className="input"
              required
              maxLength={2000}
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              placeholder="Registre os achados e o contexto do atendimento."
            />
          </label>
          <label className="field">
            <span>Tratamento ou plano de recuperação</span>
            <textarea
              className="input"
              maxLength={2000}
              value={treatment}
              onChange={(event) => setTreatment(event.target.value)}
              placeholder="Condutas e próximos passos do acompanhamento."
            />
          </label>
          <div className="clinical-plan-fields">
            <h4>Atualizar acompanhamento esportivo</h4>
            <div className="clinical-record-grid">
              <label className="field">
                <span>Status</span>
                <select
                  className="input"
                  value={status}
                  onChange={(event) => setStatus(event.target.value as Status)}
                >
                  {healthStatuses.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Disponibilidade</span>
                <select
                  className="input"
                  value={availability}
                  onChange={(event) => setAvailability(event.target.value)}
                >
                  {availabilityOptions.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              <span>Carga semanal relativa · % da média</span>
              <input
                className="input"
                type="number"
                min="0"
                max="300"
                required
                value={load}
                onChange={(event) => setLoad(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Orientação funcional</span>
              <textarea
                className="input"
                maxLength={1000}
                value={functional}
                onChange={(event) => setFunctional(event.target.value)}
              />
            </label>
            <div className="record-switch">
              <label htmlFor={`publish-guidance-${athlete.id}`}>
                Compartilhar somente a orientação funcional com a comissão
              </label>
              <Switch
                id={`publish-guidance-${athlete.id}`}
                checked={publishGuidance}
                onCheckedChange={setPublishGuidance}
              />
            </div>
          </div>
          <div className="clinical-record-actions">
            <Button type="button" variant="outline" onClick={() => setExpanded(false)}>
              Cancelar
            </Button>
            <Button type="submit">
              <Save /> Salvar registro
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

function formatNutritionDraft(value: string) {
    const cleaned = value.replace(/^\s*\[Modo Offline\]\s*/i, "").trim();
    return cleaned
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const bullet = line.replace(/^[-*•]\s*/, "");
        const parts = bullet.split(/(\*\*[^*]+\*\*|Pré-treino:|Pós-treino:|Hidratação:)/i);
        return { isBullet: /^[-*•]\s/.test(line), parts };
      });
  }

const healthStatuses: Status[] = [
  "Estável",
  "Atenção",
  "Em acompanhamento",
  "Avaliação necessária",
];
