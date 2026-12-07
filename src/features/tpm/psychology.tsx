import { useState } from "react";
import { ArrowRight, HeartPulse, LockKeyhole, Moon, ShieldCheck, Sparkles } from "lucide-react";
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
  LockedCycle,
  PageHeading,
  Timeline,
  type WorkspaceUser,
} from "./shared";
import { useDemo } from "./store";

export function PsychologyView({
  persona,
  tab,
}: {
  persona: WorkspaceUser;
  tab: string;
}) {
  const { state, addPsychologyRecord, publishPsychologyGuidance, logAccess } = useDemo();
  const [selectedAthleteId, setSelectedAthleteId] = useState<string | null>(null);
  const [indicators, setIndicators] = useState("");
  const [stress, setStress] = useState("3");
  const [confidentialNotes, setConfidentialNotes] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [sanitizedGuidance, setSanitizedGuidance] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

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
  const recentTeamSleep = (() => {
    const latestChecks = view.athletes
      .map((athlete) => view.checkIns.filter((check) => check.athleteId === athlete.id).at(-1))
      .filter((check): check is NonNullable<typeof check> => Boolean(check));
    if (latestChecks.length === 0) return 0;
    return latestChecks.reduce((sum, check) => sum + check.sleep, 0) / latestChecks.length;
  })();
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
      <div className="psych-confidentiality-banner" role="status">
        <LockKeyhole />
        <div>
          <strong>
            Sigilo profissional ativo: notas de acolhimento ficam restritas à Psicologia Esportiva.
          </strong>
          <span>Sinais emocionais pedem escuta, não rótulo.</span>
        </div>
        <ShieldCheck className="psych-banner-shield" />
      </div>

      {tab === "signals" && (
        <>
          <PageHeading
            title="Sinais e Acolhimento"
            description="Alertas explicáveis baseados em sono, disposição, fadiga mental e estresse pré-jogo. Sinais emocionais pedem escuta, não rótulo."
          />

          <div className="stat-grid psych-summary-grid" aria-label="Panorama psicossocial do elenco">
            <article className="panel stat-card">
              <div className="stat-top">
                <span>Sinais que pedem escuta</span>
                <div className="stat-icon care">
                  <HeartPulse />
                </div>
              </div>
              <div className="stat-bottom">
                <strong className="stat-number">{String(signals.length).padStart(2, "0")}</strong>
                <span>{signals.length === 1 ? "atleta" : "atletas"}</span>
              </div>
            </article>
            <article className="panel stat-card">
              <div className="stat-top">
                <span>Sono médio recente</span>
                <div className="stat-icon data">
                  <Moon />
                </div>
              </div>
              <div className="stat-bottom">
                <strong className="stat-number">
                  {recentTeamSleep > 0 ? sleepLabel(recentTeamSleep) : "—"}
                </strong>
                <span>elenco</span>
              </div>
            </article>
            <article className="panel stat-card">
              <div className="stat-top">
                <span>Acolhimentos recentes</span>
                <div className="stat-icon readiness">
                  <Sparkles />
                </div>
              </div>
              <div className="stat-bottom">
                <strong className="stat-number">
                  {String(view.psychologyRecords.length).padStart(2, "0")}
                </strong>
                <span>atendimentos</span>
              </div>
            </article>
          </div>

          {signals.length > 0 ? (
            <section className="psych-signals-grid" aria-label="Sinais psicossociais">
              {signals.map(({ athlete, signal }) => (
                <article className="panel psych-signal-card" key={athlete.id}>
                  <div className="alert-card-head">
                    <div className="athlete-cell">
                      <span className="avatar">{athlete.initials}</span>
                      <div>
                        <strong>{athlete.name}</strong>
                        <span>
                          #{athlete.number} · {athlete.position}
                        </span>
                      </div>
                    </div>
                    <span className="psych-signal-pill">
                      <HeartPulse size={14} />
                      Escuta recomendada
                    </span>
                  </div>

                  <p className="psych-signal-voice">{signal.summary}</p>

                  <div className="psych-criteria-box">
                    <span className="psych-criteria-label">Critérios transparentes observados</span>
                    <ul className="psych-criteria-list">
                      {signal.criteria.map((criterion) => (
                        <li key={criterion}>{criterion}</li>
                      ))}
                    </ul>
                  </div>

                  {signal.latestEmotionalState && (
                    <p className="psych-emotional-quote">
                      <Sparkles size={14} />
                      <span>Relato recente: “{signal.latestEmotionalState}”</span>
                    </p>
                  )}

                  <div className="psych-card-footer">
                    <span className="small-muted">
                      Sono médio {sleepLabel(signal.sleepAverage)} · Disposição{" "}
                      {signal.energyAverage.toFixed(1).replace(".", ",")}/5
                    </span>
                    <Button variant="outline" onClick={() => openAthleteDrawer(athlete)}>
                      Abrir acolhimento
                      <ArrowRight />
                    </Button>
                  </div>
                </article>
              ))}
            </section>
          ) : (
            <div className="panel empty-state">
              <HeartPulse />
              <h2>Nenhum sinal psicossocial ativo.</h2>
              <p>Sinais emocionais pedem escuta, não rótulo. O elenco segue em acompanhamento.</p>
            </div>
          )}

          <section className="panel psych-recent-records" aria-label="Escutas e combinados recentes">
            <div className="psych-recent-head">
              <div>
                <h2>Escutas e combinados recentes</h2>
                <p className="small-muted">
                  Continuidade dos atendimentos individuais e combinados de rotina com cada atleta.
                </p>
              </div>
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
                          <strong>
                            {person?.name ?? record.athleteId} ·{" "}
                            {record.emotionalIndicators.join(", ")}
                          </strong>
                          <time className="small-muted">{record.date}</time>
                        </div>
                        <p>{record.confidentialNotes}</p>
                        {record.followUp && (
                          <p className="small-muted">Combinado: {record.followUp}</p>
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
                Nenhum atendimento registrado ainda. Abra uma atleta para iniciar o acompanhamento.
              </p>
            )}
          </section>

          <section className="psych-focus-grid" aria-label="Focos de cuidado da semana">
            <article className="panel psych-focus-card">
              <span className="psych-criteria-label">Pré-jogo</span>
              <h3>Regulação e foco</h3>
              <p className="small-muted">
                Rotina breve de respiração e ancoragem antes da preleção para atletas com estresse
                pré-competição elevado.
              </p>
            </article>
            <article className="panel psych-focus-card">
              <span className="psych-criteria-label">Recuperação</span>
              <h3>Higiene do sono</h3>
              <p className="small-muted">
                Apoiar desaceleração noturna após sessões intensas ou viagens, observando relatos de
                sono abaixo de 6h.
              </p>
            </article>
            <article className="panel psych-focus-card">
              <span className="psych-criteria-label">Comissão Técnica</span>
              <h3>Previsibilidade de rotina</h3>
              <p className="small-muted">
                Traduzir necessidades emocionais em ajustes operacionais claros, sem expor relatos
                individuais.
              </p>
            </article>
          </section>
        </>
      )}

      {tab === "athletes" && (
        <>
          <PageHeading
            title="Atletas · Psicologia Esportiva"
            description="Acompanhamento individual de sono, bem-estar emocional e diário sigiloso de acolhimento."
          />
          <section className="psych-athlete-grid" aria-label="Elenco na Psicologia Esportiva">
            {view.athletes.map((athlete) => {
              const checks = view.checkIns.filter((check) => check.athleteId === athlete.id);
              const latest = checks.at(-1);
              const signal = evaluatePsychologySignals(view.checkIns, athlete.id);
              const recordCount = view.psychologyRecords.filter(
                (record) => record.athleteId === athlete.id,
              ).length;

              return (
                <article className="panel psych-athlete-card" key={athlete.id}>
                  <div className="alert-card-head">
                    <div className="athlete-cell">
                      <span className="avatar">{athlete.initials}</span>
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
                    <div className="psych-metric">
                      <span>Sono</span>
                      <strong>
                        <Moon size={14} />
                        {latest ? sleepLabel(latest.sleep) : "—"}
                      </strong>
                    </div>
                    <div className="psych-metric">
                      <span>Disposição</span>
                      <strong>{latest ? `${latest.energy}/5` : "—"}</strong>
                    </div>
                    <div className="psych-metric">
                      <span>Fadiga mental</span>
                      <strong>
                        {latest?.mentalFatigue !== undefined ? `${latest.mentalFatigue}/5` : "—"}
                      </strong>
                    </div>
                    <div className="psych-metric">
                      <span>Estresse pré-jogo</span>
                      <strong>
                        {latest?.preGameStress !== undefined ? `${latest.preGameStress}/5` : "—"}
                      </strong>
                    </div>
                  </div>

                  {latest?.emotionalState && (
                    <p className="psych-emotional-quote">
                      <Sparkles size={14} />
                      <span>{latest.emotionalState}</span>
                    </p>
                  )}

                  <div className="psych-card-footer">
                    <span className="small-muted">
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
        </>
      )}

      <Sheet
        open={!!activeAthlete}
        onOpenChange={(open) => {
          if (!open) setSelectedAthleteId(null);
        }}
      >
        <SheetContent className="detail-drawer">
          {activeAthlete && (
            <>
              <SheetTitle>{activeAthlete.name}</SheetTitle>
              <SheetDescription>
                #{activeAthlete.number} · {activeAthlete.position} · Psicologia Esportiva
              </SheetDescription>

              <section className="drawer-section">
                <h3>Evolução de sono, disposição e estresse</h3>
                {athleteChecks.length > 0 ? (
                  <EvolutionChart mode="psychology" checks={athleteChecks} />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Sem registros recentes de sono ou bem-estar para esta atleta.
                  </p>
                )}
              </section>

              <section className="drawer-section">
                {cycleGranted ? (
                  <div className="panel">
                    <h3>Registro do ciclo autorizado</h3>
                    <p className="text-sm text-muted-foreground">
                      Informação compartilhada voluntariamente pela atleta com a Psicologia
                      Esportiva. Não determina diagnóstico nem risco de lesão.
                    </p>
                  </div>
                ) : (
                  <LockedCycle />
                )}
              </section>

              <section className="drawer-section">
                <h3>Diário confidencial de acolhimento</h3>
                {athleteRecords.length > 0 ? (
                  <Timeline
                    items={athleteRecords
                      .slice()
                      .reverse()
                      .map((record) => ({
                        id: record.id,
                        icon: <LockKeyhole />,
                        title: `${record.emotionalIndicators.join(", ")}${
                          record.preGameStress !== undefined
                            ? ` · Estresse pré-jogo ${record.preGameStress}/5`
                            : ""
                        }`,
                        lines: [
                          record.confidentialNotes,
                          ...(record.followUp ? [`Próximo passo: ${record.followUp}`] : []),
                        ],
                        time: `${record.date} · ${record.authorName}`,
                      }))}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Nenhum registro confidencial salvo ainda para esta atleta.
                  </p>
                )}
              </section>

              <section className="drawer-section">
                <h3>Registrar acolhimento e orientação</h3>
                <form className="psych-drawer-form" onSubmit={handleSaveSession}>
                  <fieldset className="psych-fieldset psych-fieldset-private">
                    <legend>
                      <LockKeyhole size={14} />
                      Nota sigilosa de atendimento (somente Psicologia)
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
                      Orientação socioemocional funcional para a Comissão (opcional e sem dados
                      clínicos)
                    </legend>
                    <p className="small-muted">
                      Apenas este texto operacional é enviado para a Comissão Técnica. Notas
                      sigilosas nunca saem da Psicologia Esportiva.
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

                  <div aria-live="polite" aria-atomic="true">
                    {feedback && (
                      <p className="psych-feedback" role="status">
                        {feedback}
                      </p>
                    )}
                  </div>

                  <Button type="submit">Salvar atendimento</Button>
                </form>
              </section>

              <CareNote />
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
