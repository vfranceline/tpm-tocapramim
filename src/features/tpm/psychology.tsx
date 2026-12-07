import { useState } from "react";
import {
  Activity,
  ArrowRight,
  HeartPulse,
  LockKeyhole,
  Moon,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import {
  evaluatePsychologySignals,
  selectForProfile,
  sleepLabel,
  type AthleteIdentity,
} from "@/data/demo";
import {
  CareNote,
  EvolutionChart,
  HormonalFatigueSignalPanel,
  LockedCycle,
  PageHeading,
  type WorkspaceUser,
} from "./shared";
import { useDemo } from "./store";

type MetricTone = "good" | "moderate" | "alert";
type PsychFilter = "all" | "signal" | "calm";

function getSleepTone(hours: number): MetricTone {
  if (hours <= 0) return "moderate";
  if (hours >= 7) return "good";
  if (hours >= 6) return "moderate";
  return "alert";
}

function getPositiveScoreTone(value: number): MetricTone {
  if (value >= 4) return "good";
  if (value === 3) return "moderate";
  return "alert";
}

function getStressTone(value?: number): MetricTone {
  if (value === undefined) return "moderate";
  if (value <= 2) return "good";
  if (value === 3) return "moderate";
  return "alert";
}

export function PsychologyView({ persona, tab }: { persona: WorkspaceUser; tab: string }) {
  const { state, addPsychologyRecord, publishPsychologyGuidance, logAccess } = useDemo();
  const [selectedAthleteId, setSelectedAthleteId] = useState<string | null>(null);
  const [indicators, setIndicators] = useState("");
  const [stress, setStress] = useState("3");
  const [confidentialNotes, setConfidentialNotes] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [sanitizedGuidance, setSanitizedGuidance] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [athleteFilter, setAthleteFilter] = useState<PsychFilter>("all");

  const view = selectForProfile(state, "health", {
    specialty: "psychology",
    athleteId: selectedAthleteId ?? "camila",
  });

  const signals = view.athletes
    .map((athlete) => ({
      athlete,
      signal: evaluatePsychologySignals(view.checkIns, athlete.id),
    }))
    .filter(
      (
        item,
      ): item is {
        athlete: AthleteIdentity;
        signal: NonNullable<ReturnType<typeof evaluatePsychologySignals>>;
      } => item.signal !== null,
    );

  const signalAthleteIds = new Set(signals.map((item) => item.athlete.id));
  const filteredAthletes = view.athletes.filter((athlete) => {
    if (athleteFilter === "signal") return signalAthleteIds.has(athlete.id);
    if (athleteFilter === "calm") return !signalAthleteIds.has(athlete.id);
    return true;
  });

  const activeAthlete = selectedAthleteId
    ? (view.athletes.find((athlete) => athlete.id === selectedAthleteId) ?? null)
    : null;
  const athleteChecks = activeAthlete
    ? view.checkIns.filter((check) => check.athleteId === activeAthlete.id)
    : [];
  const athleteRecords = activeAthlete
    ? view.psychologyRecords.filter((record) => record.athleteId === activeAthlete.id)
    : [];
  const cycleGranted = activeAthlete
    ? view.consents.some(
        (consent) => consent.athleteId === activeAthlete.id && consent.cycle.psychology,
      )
    : false;
  const activeHormonalSignal =
    activeAthlete && cycleGranted
      ? view.hormonalFatigueSignals.find((signal) => signal.athleteId === activeAthlete.id)
      : undefined;
  const recentTeamSleep = (() => {
    const latestChecks = view.athletes
      .map((athlete) => view.checkIns.filter((check) => check.athleteId === athlete.id).at(-1))
      .filter((check): check is NonNullable<typeof check> => Boolean(check));
    if (latestChecks.length === 0) return 0;
    return latestChecks.reduce((sum, check) => sum + check.sleep, 0) / latestChecks.length;
  })();
  const teamSleepTone = getSleepTone(recentTeamSleep);
  const viewerStamp = `${persona.name} · ${persona.role}`;

  function openAthleteDrawer(athlete: AthleteIdentity) {
    setSelectedAthleteId(athlete.id);
    setFeedback(null);
    logAccess(
      {
        viewer: viewerStamp,
        dataViewed: `Prontuário sigiloso de Psicologia Esportiva de ${athlete.name}`,
        event: "viewed",
      },
      athlete.id,
    );
    const hasCycleConsent = state.consents.some(
      (consent) => consent.athleteId === athlete.id && consent.cycle.psychology,
    );
    if (hasCycleConsent) {
      logAccess(
        {
          viewer: viewerStamp,
          dataViewed: `Registro do ciclo de ${athlete.name}`,
          event: "viewed",
        },
        athlete.id,
      );
      if (view.hormonalFatigueSignals.some((signal) => signal.athleteId === athlete.id)) {
        logAccess(
          {
            viewer: viewerStamp,
            dataViewed: `Sinal de fadiga associada ao ciclo de ${athlete.name}`,
            event: "viewed",
          },
          athlete.id,
        );
      }
    }
  }

  function handleSaveSession(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeAthlete) return;

    const trimmedNote = confidentialNotes.trim();
    const trimmedGuidance = sanitizedGuidance.trim();
    if (!trimmedNote && !trimmedGuidance) return;

    const today = new Date().toISOString().slice(0, 10);
    const messages: string[] = [];

    if (trimmedNote) {
      const parsedIndicators = indicators
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
      addPsychologyRecord(
        {
          date: today,
          authorName: persona.name,
          emotionalIndicators: parsedIndicators.length ? parsedIndicators : ["Acolhimento"],
          preGameStress: Number(stress),
          confidentialNotes: trimmedNote,
          ...(followUp.trim() ? { followUp: followUp.trim() } : {}),
        },
        activeAthlete.id,
      );
      messages.push("Nota sigilosa salva exclusivamente na Psicologia Esportiva.");
    }

    if (trimmedGuidance) {
      publishPsychologyGuidance(trimmedGuidance, activeAthlete.id, persona.name);
      messages.push("Orientação socioemocional sanitizada enviada à Comissão Técnica.");
    }

    logAccess(
      {
        viewer: viewerStamp,
        dataViewed: `Registro de acolhimento sigiloso de ${activeAthlete.name}`,
        event: "viewed",
      },
      activeAthlete.id,
    );

    setIndicators("");
    setConfidentialNotes("");
    setFollowUp("");
    setSanitizedGuidance("");
    setFeedback(messages.join(" "));
  }

  return (
    <>
      <div className="panel psych-confidentiality-banner" role="status">
        <span className="psych-entry-icon">
          <LockKeyhole size={18} aria-hidden="true" />
        </span>
        <div>
          <span className="psych-eyebrow">Proteção de sigilo · Psicologia Esportiva</span>
          <strong>
            Sigilo profissional ativo: notas de acolhimento ficam restritas à Psicologia Esportiva.
          </strong>
          <span>Sinais emocionais pedem escuta, não rótulo.</span>
        </div>
        <ShieldCheck className="psych-banner-shield" aria-hidden="true" />
      </div>

      {tab === "signals" && (
        <>
          <PageHeading
            title="Sinais e Acolhimento"
            description="Alertas explicáveis de sono, disposição, fadiga mental e estresse pré-jogo."
          />

          <div className="psych-summary-grid" aria-label="Panorama psicossocial do elenco">
            <article
              className={`panel psych-kpi-card ${signals.length > 0 ? "is-alert" : "is-good"}`}
            >
              <div className="psych-kpi-head">
                <span className="psych-eyebrow">Monitoramento</span>
                <span className={`psych-kpi-icon ${signals.length > 0 ? "is-alert" : "is-good"}`}>
                  <HeartPulse size={15} aria-hidden="true" />
                </span>
              </div>
              <span className="psych-kpi-label">Sinais que pedem escuta</span>
              <div className="psych-kpi-value-row">
                <strong>{String(signals.length).padStart(2, "0")}</strong>
                <span
                  className={`psych-metric-pill ${signals.length > 0 ? "is-alert" : "is-good"}`}
                >
                  {signals.length > 0 ? "Escuta ativa" : "Estável"}
                </span>
              </div>
              <small>{signals.length === 1 ? "atleta" : "atletas"}</small>
            </article>

            <article className={`panel psych-kpi-card is-${teamSleepTone}`}>
              <div className="psych-kpi-head">
                <span className="psych-eyebrow">Recuperação</span>
                <span className={`psych-kpi-icon is-${teamSleepTone}`}>
                  <Moon size={15} aria-hidden="true" />
                </span>
              </div>
              <span className="psych-kpi-label">Sono médio recente</span>
              <div className="psych-kpi-value-row">
                <strong>{recentTeamSleep > 0 ? sleepLabel(recentTeamSleep) : "—"}</strong>
                <span className={`psych-metric-pill is-${teamSleepTone}`}>
                  {teamSleepTone === "good"
                    ? "Adequado"
                    : teamSleepTone === "moderate"
                      ? "Observar"
                      : "Abaixo de 6h"}
                </span>
              </div>
              <small>elenco</small>
            </article>

            <article className="panel psych-kpi-card is-data">
              <div className="psych-kpi-head">
                <span className="psych-eyebrow">Prontuário</span>
                <span className="psych-kpi-icon is-data">
                  <Sparkles size={15} aria-hidden="true" />
                </span>
              </div>
              <span className="psych-kpi-label">Acolhimentos recentes</span>
              <div className="psych-kpi-value-row">
                <strong>{String(view.psychologyRecords.length).padStart(2, "0")}</strong>
                <span className="psych-metric-pill is-moderate">Sigiloso</span>
              </div>
              <small>atendimentos</small>
            </article>
          </div>

          <div className="psych-workspace">
            <div className="psych-main-column">
              <section
                className={`panel psych-accent-panel ${signals.length > 0 ? "is-alert" : ""}`}
                aria-label="Sinais psicossociais"
              >
                <div className="psych-section-heading">
                  <div>
                    <span className="psych-eyebrow psych-eyebrow-data">Escuta preventiva</span>
                    <h2>Sinais psicossociais</h2>
                  </div>
                  <span className="psych-history-count">{signals.length}</span>
                </div>

                {signals.length > 0 ? (
                  <div className="psych-signals-list">
                    {signals.map(({ athlete, signal }) => {
                      const sleepTone = getSleepTone(signal.sleepAverage);
                      const energyTone = getPositiveScoreTone(Math.round(signal.energyAverage));
                      return (
                        <article className="psych-signal-card" key={athlete.id}>
                          <div className="psych-signal-card-head">
                            <div className="athlete-cell">
                              <span className="psych-avatar">{athlete.initials}</span>
                              <div>
                                <strong>{athlete.name}</strong>
                                <span>
                                  #{athlete.number} · {athlete.position}
                                </span>
                              </div>
                            </div>
                            <span className="psych-signal-pill">
                              <HeartPulse size={14} aria-hidden="true" />
                              Escuta recomendada
                            </span>
                          </div>

                          <p className="psych-signal-voice">{signal.summary}</p>

                          <div className="psych-criteria-box">
                            <span className="psych-criteria-label">
                              Critérios transparentes observados
                            </span>
                            <ul className="psych-criteria-list">
                              {signal.criteria.map((criterion) => (
                                <li key={criterion}>{criterion}</li>
                              ))}
                            </ul>
                          </div>

                          <div className="psych-metrics-row">
                            <div className={`psych-metric-tile is-${sleepTone}`}>
                              <div className="psych-metric-tile-head">
                                <small>Sono médio</small>
                                <strong className="psych-metric-pill">
                                  {sleepLabel(signal.sleepAverage)}
                                </strong>
                              </div>
                              <div className="psych-metric-bar" aria-hidden="true">
                                <span
                                  style={{
                                    width: `${Math.min(100, Math.round((signal.sleepAverage / 9) * 100))}%`,
                                  }}
                                />
                              </div>
                            </div>

                            <div className={`psych-metric-tile is-${energyTone}`}>
                              <div className="psych-metric-tile-head">
                                <small>Disposição</small>
                                <strong className="psych-metric-pill">
                                  {signal.energyAverage.toFixed(1).replace(".", ",")}/5
                                </strong>
                              </div>
                              <div className="psych-metric-bar" aria-hidden="true">
                                <span
                                  style={{
                                    width: `${Math.min(100, Math.round((signal.energyAverage / 5) * 100))}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </div>

                          {signal.latestEmotionalState && (
                            <p className="psych-emotional-quote">
                              <Sparkles size={14} aria-hidden="true" />
                              <span>Relato recente: “{signal.latestEmotionalState}”</span>
                            </p>
                          )}

                          <div className="psych-card-footer">
                            <span className="psych-footer-meta">
                              Sono médio {sleepLabel(signal.sleepAverage)} · Disposição{" "}
                              {signal.energyAverage.toFixed(1).replace(".", ",")}/5
                            </span>
                            <Button variant="outline" onClick={() => openAthleteDrawer(athlete)}>
                              Abrir acolhimento
                              <ArrowRight />
                            </Button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="psych-empty-state">
                    <HeartPulse size={34} />
                    <h3>Nenhum sinal psicossocial ativo.</h3>
                    <p>O elenco segue em acompanhamento.</p>
                  </div>
                )}
              </section>

              <section className="panel" aria-label="Focos de cuidado da semana">
                <div className="psych-section-heading">
                  <div>
                    <span className="psych-eyebrow">Estratégia semanal</span>
                    <h2>Focos de cuidado da semana</h2>
                  </div>
                  <Activity size={18} aria-hidden="true" />
                </div>
                <div className="psych-focus-grid">
                  <article className="psych-focus-card">
                    <span className="psych-criteria-label">Pré-jogo</span>
                    <h3>Regulação e foco</h3>
                    <p>
                      Rotina breve de respiração e ancoragem antes da preleção para atletas com
                      estresse pré-competição elevado.
                    </p>
                  </article>
                  <article className="psych-focus-card">
                    <span className="psych-criteria-label">Recuperação</span>
                    <h3>Higiene do sono</h3>
                    <p>
                      Apoiar desaceleração noturna após sessões intensas ou viagens, observando
                      relatos de sono abaixo de 6h.
                    </p>
                  </article>
                  <article className="psych-focus-card">
                    <span className="psych-criteria-label">Comissão Técnica</span>
                    <h3>Previsibilidade de rotina</h3>
                    <p>
                      Traduzir necessidades emocionais em ajustes operacionais claros, sem expor
                      relatos individuais.
                    </p>
                  </article>
                </div>
              </section>
            </div>

            <aside className="psych-context-column">
              <section
                className="panel psych-recent-records psych-accent-panel"
                aria-label="Escutas e combinados recentes"
              >
                <div className="psych-section-heading">
                  <div>
                    <span className="psych-eyebrow psych-eyebrow-data">Prontuário sigiloso</span>
                    <h2>Escutas e combinados recentes</h2>
                  </div>
                  <LockKeyhole size={18} aria-hidden="true" />
                </div>

                {view.psychologyRecords.length > 0 ? (
                  <div className="psych-recent-list">
                    {view.psychologyRecords
                      .slice(-4)
                      .reverse()
                      .map((record) => {
                        const person = view.athletes.find((a) => a.id === record.athleteId);
                        return (
                          <article className="psych-recent-item" key={record.id}>
                            <div className="psych-recent-item-head">
                              <span className="psych-date-badge">{record.date}</span>
                              {record.preGameStress !== undefined && (
                                <span
                                  className={`psych-metric-pill is-${getStressTone(record.preGameStress)}`}
                                >
                                  Estresse {record.preGameStress}/5
                                </span>
                              )}
                            </div>
                            <strong>
                              {person?.name ?? record.athleteId} ·{" "}
                              {record.emotionalIndicators.join(", ")}
                            </strong>
                            <p>{record.confidentialNotes}</p>
                            {record.followUp && (
                              <p className="psych-followup-line">
                                <span>Combinado:</span> {record.followUp}
                              </p>
                            )}
                            {person && (
                              <div className="psych-recent-item-actions">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openAthleteDrawer(person)}
                                >
                                  Abrir acompanhamento
                                  <ArrowRight />
                                </Button>
                              </div>
                            )}
                          </article>
                        );
                      })}
                  </div>
                ) : (
                  <p className="small-muted">
                    Nenhum atendimento registrado ainda. Abra uma atleta para iniciar o
                    acompanhamento.
                  </p>
                )}
              </section>
            </aside>
          </div>
        </>
      )}

      {tab === "athletes" && (
        <>
          <PageHeading
            title="Atletas · Psicologia Esportiva"
            description="Sono, bem-estar emocional e diário sigiloso."
          />

          <div className="psych-page-tabs" role="tablist" aria-label="Filtro de atletas">
            <button
              type="button"
              role="tab"
              aria-selected={athleteFilter === "all"}
              className={`psych-page-tab${athleteFilter === "all" ? " is-active" : ""}`}
              onClick={() => setAthleteFilter("all")}
            >
              <span>Todas as atletas</span>
              <span className="psych-page-tab-badge">{view.athletes.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={athleteFilter === "signal"}
              className={`psych-page-tab${athleteFilter === "signal" ? " is-active" : ""}`}
              onClick={() => setAthleteFilter("signal")}
            >
              <span>Escuta sugerida</span>
              <span className="psych-page-tab-badge">{signals.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={athleteFilter === "calm"}
              className={`psych-page-tab${athleteFilter === "calm" ? " is-active" : ""}`}
              onClick={() => setAthleteFilter("calm")}
            >
              <span>Estáveis</span>
              <span className="psych-page-tab-badge">{view.athletes.length - signals.length}</span>
            </button>
          </div>

          {filteredAthletes.length === 0 ? (
            <div className="panel psych-empty-state">
              <Users size={34} />
              <h3>Nenhuma atleta neste filtro.</h3>
              <p>Altere o filtro acima para visualizar todo o elenco na Psicologia Esportiva.</p>
              <Button variant="outline" onClick={() => setAthleteFilter("all")}>
                Mostrar todas as atletas
              </Button>
            </div>
          ) : (
            <section className="psych-athlete-grid" aria-label="Elenco na Psicologia Esportiva">
              {filteredAthletes.map((athlete) => {
                const checks = view.checkIns.filter((check) => check.athleteId === athlete.id);
                const latest = checks.at(-1);
                const signal = evaluatePsychologySignals(view.checkIns, athlete.id);
                const recordCount = view.psychologyRecords.filter(
                  (record) => record.athleteId === athlete.id,
                ).length;

                const sleepTone = latest ? getSleepTone(latest.sleep) : "moderate";
                const energyTone = latest ? getPositiveScoreTone(latest.energy) : "moderate";
                const mentalTone = getStressTone(latest?.mentalFatigue);
                const stressTone = getStressTone(latest?.preGameStress);

                return (
                  <article
                    className={`panel psych-athlete-card ${
                      signal ? "psych-accent-panel is-alert" : ""
                    }`}
                    key={athlete.id}
                  >
                    <div className="psych-signal-card-head">
                      <div className="athlete-cell">
                        <span className="psych-avatar">{athlete.initials}</span>
                        <div>
                          <strong>{athlete.name}</strong>
                          <span>
                            #{athlete.number} · {athlete.position}
                          </span>
                        </div>
                      </div>
                      <span className={signal ? "psych-signal-pill" : "psych-calm-pill"}>
                        {signal ? "Escuta sugerida" : "Estável"}
                      </span>
                    </div>

                    <div className="psych-metrics-row">
                      <div className={`psych-metric-tile is-${sleepTone}`}>
                        <div className="psych-metric-tile-head">
                          <small>Sono</small>
                          <strong className="psych-metric-pill">
                            {latest ? sleepLabel(latest.sleep) : "—"}
                          </strong>
                        </div>
                        <div className="psych-metric-bar" aria-hidden="true">
                          <span
                            style={{
                              width: `${latest ? Math.min(100, Math.round((latest.sleep / 9) * 100)) : 20}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className={`psych-metric-tile is-${energyTone}`}>
                        <div className="psych-metric-tile-head">
                          <small>Disposição</small>
                          <strong className="psych-metric-pill">
                            {latest ? `${latest.energy}/5` : "—"}
                          </strong>
                        </div>
                        <div className="psych-metric-bar" aria-hidden="true">
                          <span
                            style={{
                              width: `${latest ? Math.round((latest.energy / 5) * 100) : 20}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className={`psych-metric-tile is-${mentalTone}`}>
                        <div className="psych-metric-tile-head">
                          <small>Fadiga mental</small>
                          <strong className="psych-metric-pill">
                            {latest?.mentalFatigue !== undefined
                              ? `${latest.mentalFatigue}/5`
                              : "—"}
                          </strong>
                        </div>
                        <div className="psych-metric-bar" aria-hidden="true">
                          <span
                            style={{
                              width: `${
                                latest?.mentalFatigue !== undefined
                                  ? Math.round((latest.mentalFatigue / 5) * 100)
                                  : 20
                              }%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className={`psych-metric-tile is-${stressTone}`}>
                        <div className="psych-metric-tile-head">
                          <small>Estresse pré-jogo</small>
                          <strong className="psych-metric-pill">
                            {latest?.preGameStress !== undefined
                              ? `${latest.preGameStress}/5`
                              : "—"}
                          </strong>
                        </div>
                        <div className="psych-metric-bar" aria-hidden="true">
                          <span
                            style={{
                              width: `${
                                latest?.preGameStress !== undefined
                                  ? Math.round((latest.preGameStress / 5) * 100)
                                  : 20
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {latest?.emotionalState && (
                      <p className="psych-emotional-quote">
                        <Sparkles size={14} aria-hidden="true" />
                        <span>{latest.emotionalState}</span>
                      </p>
                    )}

                    <div className="psych-card-footer">
                      <span className="psych-footer-meta">
                        {recordCount} {recordCount === 1 ? "atendimento" : "atendimentos"}
                      </span>
                      <Button variant="outline" onClick={() => openAthleteDrawer(athlete)}>
                        Abrir acompanhamento
                        <ArrowRight />
                      </Button>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}

      <Sheet
        open={!!activeAthlete}
        onOpenChange={(open) => {
          if (!open) setSelectedAthleteId(null);
        }}
      >
        <SheetContent className="detail-drawer psych-drawer">
          {activeAthlete && (
            <>
              <SheetTitle>{activeAthlete.name}</SheetTitle>
              <SheetDescription>
                #{activeAthlete.number} · {activeAthlete.position} · Psicologia Esportiva
              </SheetDescription>

              <div className="psych-drawer-stack">
                <div className="psych-drawer-profile">
                  <span className="psych-avatar large">{activeAthlete.initials}</span>
                  <div>
                    <span className="psych-eyebrow psych-eyebrow-data">
                      Prontuário sigiloso · Psicologia Esportiva
                    </span>
                    <h2>{activeAthlete.name}</h2>
                    <p>
                      #{activeAthlete.number} · {activeAthlete.position}
                    </p>
                  </div>
                </div>

                <section className="psych-drawer-card">
                  <div className="psych-section-heading">
                    <div>
                      <span className="psych-eyebrow psych-eyebrow-data">Tendência recente</span>
                      <h3>Evolução de sono, disposição e estresse</h3>
                    </div>
                    <TrendingUp size={18} aria-hidden="true" />
                  </div>
                  {athleteChecks.length > 0 ? (
                    <EvolutionChart mode="psychology" checks={athleteChecks} />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Sem registros recentes de sono ou bem-estar para esta atleta.
                    </p>
                  )}
                </section>

                <section className="psych-drawer-card">
                  {cycleGranted ? (
                    <div>
                      <div className="psych-section-heading">
                        <div>
                          <span className="psych-eyebrow psych-eyebrow-data">
                            Compartilhamento autorizado
                          </span>
                          <h3>Registro do ciclo autorizado</h3>
                        </div>
                        <LockKeyhole size={17} aria-hidden="true" />
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Informação compartilhada voluntariamente pela atleta com a Psicologia
                        Esportiva. Não determina diagnóstico nem risco de lesão.
                      </p>
                      <p className="mt-2 text-sm text-foreground">
                        {athleteChecks.at(-1)?.cycle || "Não informado"}
                      </p>
                      {activeHormonalSignal && (
                        <HormonalFatigueSignalPanel signal={activeHormonalSignal} />
                      )}
                    </div>
                  ) : (
                    <LockedCycle />
                  )}
                </section>

                <section className="psych-drawer-card psych-accent-panel">
                  <div className="psych-section-heading">
                    <div>
                      <span className="psych-eyebrow psych-eyebrow-data">Sigilo profissional</span>
                      <h3>Diário confidencial de acolhimento</h3>
                    </div>
                    <span className="psych-history-count">{athleteRecords.length}</span>
                  </div>
                  {athleteRecords.length > 0 ? (
                    <div className="psych-recent-list">
                      {athleteRecords
                        .slice()
                        .reverse()
                        .map((record) => (
                          <article className="psych-recent-item" key={record.id}>
                            <div className="psych-recent-item-head">
                              <span className="psych-date-badge">{record.date}</span>
                              {record.preGameStress !== undefined && (
                                <span
                                  className={`psych-metric-pill is-${getStressTone(record.preGameStress)}`}
                                >
                                  Estresse pré-jogo {record.preGameStress}/5
                                </span>
                              )}
                            </div>
                            <strong>{record.emotionalIndicators.join(", ")}</strong>
                            <p>{record.confidentialNotes}</p>
                            {record.followUp && (
                              <p className="psych-followup-line">
                                <span>Próximo passo:</span> {record.followUp}
                              </p>
                            )}
                            <small>{record.authorName}</small>
                          </article>
                        ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Nenhum registro confidencial salvo ainda para esta atleta.
                    </p>
                  )}
                </section>

                <section className="psych-drawer-card">
                  <div className="psych-section-heading">
                    <div>
                      <span className="psych-eyebrow psych-eyebrow-data">
                        Atendimento individual
                      </span>
                      <h3>Registrar acolhimento e orientação</h3>
                    </div>
                    <HeartPulse size={18} aria-hidden="true" />
                  </div>
                  <form className="psych-drawer-form" onSubmit={handleSaveSession}>
                    <fieldset className="psych-fieldset psych-fieldset-private">
                      <legend>
                        <LockKeyhole size={14} />
                        Atendimento sigiloso
                      </legend>
                      <label className="field">
                        <span>Indicadores emocionais (separados por vírgula)</span>
                        <input
                          className="input"
                          value={indicators}
                          onChange={(event) => setIndicators(event.target.value)}
                          placeholder="Ex.: ansiedade pré-jogo, autocobrança"
                        />
                      </label>
                      <label className="field">
                        <span>Estresse pré-jogo · 1 a 5</span>
                        <input
                          className="input"
                          type="number"
                          min="1"
                          max="5"
                          value={stress}
                          onChange={(event) => setStress(event.target.value)}
                        />
                      </label>
                      <label className="field">
                        <span>Nota sigilosa de atendimento (somente Psicologia)</span>
                        <textarea
                          className="input"
                          value={confidentialNotes}
                          onChange={(event) => setConfidentialNotes(event.target.value)}
                          placeholder="Relato confidencial de escuta e acolhimento..."
                        />
                      </label>
                      <label className="field">
                        <span>Próximo acompanhamento (opcional)</span>
                        <input
                          className="input"
                          value={followUp}
                          onChange={(event) => setFollowUp(event.target.value)}
                          placeholder="Ex.: Reavaliar rotina de sono antes da viagem"
                        />
                      </label>
                    </fieldset>

                    <fieldset className="psych-fieldset psych-fieldset-guidance">
                      <legend>
                        <ShieldCheck size={14} />
                        Orientação funcional para a Comissão
                      </legend>
                      <p className="small-muted">
                        Somente este texto operacional vai para a Comissão Técnica. Notas sigilosas
                        permanecem restritas.
                      </p>
                      <label className="field">
                        <span>
                          Orientação socioemocional funcional para a Comissão (opcional e sem dados
                          clínicos)
                        </span>
                        <textarea
                          className="input"
                          value={sanitizedGuidance}
                          onChange={(event) => setSanitizedGuidance(event.target.value)}
                          placeholder="Ex.: Priorizar previsibilidade de rotina e reduzir carga cognitiva em reuniões táticas."
                        />
                      </label>
                    </fieldset>

                    {feedback && (
                      <p className="psych-feedback" role="status">
                        {feedback}
                      </p>
                    )}

                    <Button type="submit">Salvar atendimento</Button>
                  </form>
                </section>

                <CareNote />
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
