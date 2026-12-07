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
  HealthAthleteSummary,
  HealthAvatar,
  HealthLiveRegion,
  HealthMetricTile,
  HealthPageTabs,
  HealthSectionHeading,
  HormonalFatigueSignalPanel,
  LockedCycle,
  PageHeading,
  type HealthMetricTone,
  type WorkspaceUser,
} from "./shared";
import { useDemo } from "./store";

type MetricTone = HealthMetricTone;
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
  const [athleteAnnouncement, setAthleteAnnouncement] = useState("");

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
    setAthleteAnnouncement(`Prontuário sigiloso de ${athlete.name} aberto.`);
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
      <HealthLiveRegion message={athleteAnnouncement} />
      <div className="panel psych-confidentiality-banner" role="status">
        <span className="psych-entry-icon">
          <LockKeyhole size={18} aria-hidden="true" />
        </span>
        <div>
          <span className="health-eyebrow">Proteção de sigilo · Psicologia Esportiva</span>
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

          <div
            className="health-summary-grid is-3-cols"
            aria-label="Panorama psicossocial do elenco"
          >
            <article
              className={`panel health-kpi-card ${signals.length > 0 ? "is-alert" : "is-good"}`}
            >
              <div className="health-kpi-head">
                <span className="health-eyebrow">Monitoramento</span>
                <span className={`health-kpi-icon ${signals.length > 0 ? "is-alert" : "is-good"}`}>
                  <HeartPulse size={15} aria-hidden="true" />
                </span>
              </div>
              <span className="health-kpi-label">Sinais que pedem escuta</span>
              <div className="health-kpi-value-row">
                <strong>{String(signals.length).padStart(2, "0")}</strong>
                <span
                  className={`health-metric-pill ${signals.length > 0 ? "is-alert" : "is-good"}`}
                >
                  {signals.length > 0 ? "Escuta ativa" : "Estável"}
                </span>
              </div>
              <small>{signals.length === 1 ? "atleta" : "atletas"}</small>
            </article>

            <article className={`panel health-kpi-card is-${teamSleepTone}`}>
              <div className="health-kpi-head">
                <span className="health-eyebrow">Recuperação</span>
                <span className={`health-kpi-icon is-${teamSleepTone}`}>
                  <Moon size={15} aria-hidden="true" />
                </span>
              </div>
              <span className="health-kpi-label">Sono médio recente</span>
              <div className="health-kpi-value-row">
                <strong>{recentTeamSleep > 0 ? sleepLabel(recentTeamSleep) : "—"}</strong>
                <span className={`health-metric-pill is-${teamSleepTone}`}>
                  {teamSleepTone === "good"
                    ? "Adequado"
                    : teamSleepTone === "moderate"
                      ? "Observar"
                      : "Abaixo de 6h"}
                </span>
              </div>
              <small>elenco</small>
            </article>

            <article className="panel health-kpi-card is-data">
              <div className="health-kpi-head">
                <span className="health-eyebrow">Prontuário</span>
                <span className="health-kpi-icon is-data">
                  <Sparkles size={15} aria-hidden="true" />
                </span>
              </div>
              <span className="health-kpi-label">Acolhimentos recentes</span>
              <div className="health-kpi-value-row">
                <strong>{String(view.psychologyRecords.length).padStart(2, "0")}</strong>
                <span className="health-metric-pill is-moderate">Sigiloso</span>
              </div>
              <small>atendimentos</small>
            </article>
          </div>

          <div className="health-workspace">
            <div className="health-main-column">
              <section
                className={`panel health-accent-panel ${signals.length > 0 ? "is-alert" : ""}`}
                aria-label="Sinais psicossociais"
              >
                <HealthSectionHeading
                  eyebrow="Escuta preventiva"
                  eyebrowAccent
                  title="Sinais psicossociais"
                  count={signals.length}
                />

                {signals.length > 0 ? (
                  <div className="psych-signals-list">
                    {signals.map(({ athlete, signal }) => {
                      const sleepTone = getSleepTone(signal.sleepAverage);
                      const energyTone = getPositiveScoreTone(Math.round(signal.energyAverage));
                      return (
                        <article className="psych-signal-card" key={athlete.id}>
                          <div className="psych-signal-card-head">
                            <div className="athlete-cell">
                              <HealthAvatar initials={athlete.initials} />
                              <div>
                                <h3 className="psych-signal-athlete-name">{athlete.name}</h3>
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

                          <div className="health-metrics-grid">
                            <HealthMetricTile
                              label="Sono médio"
                              value={sleepLabel(signal.sleepAverage)}
                              tone={sleepTone}
                              percent={(signal.sleepAverage / 9) * 100}
                            />
                            <HealthMetricTile
                              label="Disposição"
                              value={`${signal.energyAverage.toFixed(1).replace(".", ",")}/5`}
                              tone={energyTone}
                              percent={(signal.energyAverage / 5) * 100}
                            />
                          </div>

                          {signal.latestEmotionalState && (
                            <p className="psych-emotional-quote">
                              <Sparkles size={14} aria-hidden="true" />
                              <span>Relato recente: “{signal.latestEmotionalState}”</span>
                            </p>
                          )}

                          <div className="health-card-footer">
                            <span className="health-footer-meta">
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
                  <div className="health-empty-state">
                    <HeartPulse size={34} />
                    <h3>Nenhum sinal psicossocial ativo.</h3>
                    <p>O elenco segue em acompanhamento.</p>
                  </div>
                )}
              </section>

              <section className="panel" aria-label="Focos de cuidado da semana">
                <HealthSectionHeading
                  eyebrow="Estratégia semanal"
                  title="Focos de cuidado da semana"
                  icon={Activity}
                />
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

            <aside className="health-context-column">
              <section
                className="panel psych-recent-records health-accent-panel"
                aria-label="Escutas e combinados recentes"
              >
                <HealthSectionHeading
                  eyebrow="Prontuário sigiloso"
                  eyebrowAccent
                  title="Escutas e combinados recentes"
                  icon={LockKeyhole}
                />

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
                              <span className="health-date-badge">{record.date}</span>
                              {record.preGameStress !== undefined && (
                                <span
                                  className={`health-metric-pill is-${getStressTone(record.preGameStress)}`}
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
                  <p className="health-empty-inline">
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

          <HealthPageTabs
            idPrefix="psych-roster-filter"
            ariaLabel="Filtro de atletas"
            activeTab={athleteFilter}
            onChange={(next) => {
              setAthleteFilter(next);
              const label =
                next === "all"
                  ? "Todas as atletas"
                  : next === "signal"
                    ? "Escuta sugerida"
                    : "Estáveis";
              setAthleteAnnouncement(`Filtro aplicado: ${label}.`);
            }}
            tabs={[
              { id: "all", label: "Todas as atletas", count: view.athletes.length },
              { id: "signal", label: "Escuta sugerida", count: signals.length },
              { id: "calm", label: "Estáveis", count: view.athletes.length - signals.length },
            ]}
          />

          {filteredAthletes.length === 0 ? (
            <div className="panel health-empty-state">
              <Users size={34} />
              <h3>Nenhuma atleta neste filtro.</h3>
              <p>Altere o filtro acima para visualizar todo o elenco na Psicologia Esportiva.</p>
              <Button variant="outline" onClick={() => setAthleteFilter("all")}>
                Mostrar todas as atletas
              </Button>
            </div>
          ) : (
            <section className="health-athletes-grid" aria-label="Elenco na Psicologia Esportiva">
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
                    className={`panel health-athlete-card ${
                      signal ? "health-accent-panel is-alert" : ""
                    }`}
                    key={athlete.id}
                  >
                    <div className="health-athlete-card-top">
                      <div className="athlete-cell">
                        <HealthAvatar initials={athlete.initials} />
                        <div>
                          <h2>{athlete.name}</h2>
                          <span className="health-athlete-sub">
                            #{athlete.number} · {athlete.position}
                          </span>
                        </div>
                      </div>
                      <span className={signal ? "psych-signal-pill" : "psych-calm-pill"}>
                        {signal ? "Escuta sugerida" : "Estável"}
                      </span>
                    </div>

                    <div className="health-metrics-grid">
                      <HealthMetricTile
                        label="Sono"
                        value={latest ? sleepLabel(latest.sleep) : "—"}
                        tone={sleepTone}
                        percent={latest ? (latest.sleep / 9) * 100 : 20}
                      />
                      <HealthMetricTile
                        label="Disposição"
                        value={latest ? `${latest.energy}/5` : "—"}
                        tone={energyTone}
                        percent={latest ? (latest.energy / 5) * 100 : 20}
                      />
                      <HealthMetricTile
                        label="Fadiga mental"
                        value={
                          latest?.mentalFatigue !== undefined ? `${latest.mentalFatigue}/5` : "—"
                        }
                        tone={mentalTone}
                        percent={
                          latest?.mentalFatigue !== undefined
                            ? (latest.mentalFatigue / 5) * 100
                            : 20
                        }
                      />
                      <HealthMetricTile
                        label="Estresse pré-jogo"
                        value={
                          latest?.preGameStress !== undefined ? `${latest.preGameStress}/5` : "—"
                        }
                        tone={stressTone}
                        percent={
                          latest?.preGameStress !== undefined
                            ? (latest.preGameStress / 5) * 100
                            : 20
                        }
                      />
                    </div>

                    {latest?.emotionalState && (
                      <p className="psych-emotional-quote">
                        <Sparkles size={14} aria-hidden="true" />
                        <span>{latest.emotionalState}</span>
                      </p>
                    )}

                    <div className="health-card-footer">
                      <span className="health-footer-meta">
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

              <div className="health-drawer-stack">
                <HealthAthleteSummary
                  initials={activeAthlete.initials}
                  name={activeAthlete.name}
                  titleAs="p"
                  eyebrow="Prontuário sigiloso · Psicologia Esportiva"
                  subtitle={`#${activeAthlete.number} · ${activeAthlete.position}`}
                  className="health-drawer-profile"
                />

                <section className="health-drawer-card">
                  <HealthSectionHeading
                    eyebrow="Tendência recente"
                    eyebrowAccent
                    title="Evolução de sono, disposição e estresse"
                    headingLevel="h3"
                    icon={TrendingUp}
                  />
                  {athleteChecks.length > 0 ? (
                    <EvolutionChart mode="psychology" checks={athleteChecks} />
                  ) : (
                    <p className="health-empty-inline">
                      Sem registros recentes de sono ou bem-estar para esta atleta.
                    </p>
                  )}
                </section>

                <section className="health-drawer-card">
                  {cycleGranted ? (
                    <div>
                      <HealthSectionHeading
                        eyebrow="Compartilhamento autorizado"
                        eyebrowAccent
                        title="Registro do ciclo autorizado"
                        headingLevel="h3"
                        icon={LockKeyhole}
                      />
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

                <section className="health-drawer-card health-accent-panel">
                  <HealthSectionHeading
                    eyebrow="Sigilo profissional"
                    eyebrowAccent
                    title="Diário confidencial de acolhimento"
                    headingLevel="h3"
                    count={athleteRecords.length}
                  />
                  {athleteRecords.length > 0 ? (
                    <div className="psych-recent-list">
                      {athleteRecords
                        .slice()
                        .reverse()
                        .map((record) => (
                          <article className="psych-recent-item" key={record.id}>
                            <div className="psych-recent-item-head">
                              <span className="health-date-badge">{record.date}</span>
                              {record.preGameStress !== undefined && (
                                <span
                                  className={`health-metric-pill is-${getStressTone(record.preGameStress)}`}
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
                    <p className="health-empty-inline">
                      Nenhum registro confidencial salvo ainda para esta atleta.
                    </p>
                  )}
                </section>

                <section className="health-drawer-card">
                  <HealthSectionHeading
                    eyebrow="Atendimento individual"
                    eyebrowAccent
                    title="Registrar acolhimento e orientação"
                    headingLevel="h3"
                    icon={HeartPulse}
                  />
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
