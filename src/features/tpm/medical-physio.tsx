import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  CircleCheck,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Gauge,
  HeartPulse,
  History,
  Info,
  LockKeyhole,
  Moon,
  Plus,
  Save,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  selectForProfile,
  sleepLabel,
  type Athlete,
  type Injury,
  type MedicalPhysioCheckIn,
  type Status,
} from "@/data/demo";
import { buildLoadReportHtml, computeAthleteAcwr, type AcwrSummary } from "@/lib/load-report";
import {
  CareNote,
  EvolutionChart,
  LockedCycle,
  PageHeading,
  Sparkline,
  StatusBadge,
  type WorkspaceUser,
} from "./shared";
import { useDemo } from "./store";

type PainTriageItem = {
  region: string;
  maxPain: number;
  reports: number;
  athletes: Array<{ id: string; name: string; maxPain: number }>;
  hasPriorInjury: boolean;
};

function getCheckInRegions(check: MedicalPhysioCheckIn): Array<{ region: string; pain: number }> {
  const regionNames = check.regions ?? (check.region ? [check.region] : []);
  return regionNames
    .map((region) => ({
      region: region.trim(),
      pain: check.pains?.[region] ?? (check.region === region ? check.pain : check.pain),
    }))
    .filter((entry) => entry.region.length > 0 && entry.pain > 0);
}

function buildPainTriage(
  athletes: Athlete[],
  checkIns: MedicalPhysioCheckIn[],
  injuries: Injury[],
): PainTriageItem[] {
  const map = new Map<
    string,
    {
      region: string;
      maxPain: number;
      reports: number;
      athleteMap: Map<string, { id: string; name: string; maxPain: number }>;
      hasPriorInjury: boolean;
    }
  >();

  for (const athlete of athletes) {
    const recent = checkIns.filter((item) => item.athleteId === athlete.id).slice(-7);
    for (const check of recent) {
      for (const { region, pain } of getCheckInRegions(check)) {
        const key = region.toLowerCase();
        const existing = map.get(key) ?? {
          region,
          maxPain: 0,
          reports: 0,
          athleteMap: new Map<string, { id: string; name: string; maxPain: number }>(),
          hasPriorInjury: false,
        };
        existing.reports += 1;
        existing.maxPain = Math.max(existing.maxPain, pain);
        const athleteEntry = existing.athleteMap.get(athlete.id);
        existing.athleteMap.set(athlete.id, {
          id: athlete.id,
          name: athlete.name,
          maxPain: Math.max(athleteEntry?.maxPain ?? 0, pain),
        });
        if (
          injuries.some(
            (injury) => injury.athleteId === athlete.id && injury.region.toLowerCase() === key,
          )
        ) {
          existing.hasPriorInjury = true;
        }
        map.set(key, existing);
      }
    }
  }

  return Array.from(map.values())
    .map((entry) => ({
      region: entry.region,
      maxPain: entry.maxPain,
      reports: entry.reports,
      athletes: Array.from(entry.athleteMap.values()),
      hasPriorInjury: entry.hasPriorInjury,
    }))
    .sort((a, b) => b.maxPain - a.maxPain || b.reports - a.reports);
}

function AcwrBadge({ acwr }: { acwr: AcwrSummary }) {
  return (
    <span className={`acwr-badge acwr-${acwr.zone}`}>
      <Gauge size={14} aria-hidden="true" />
      <span>
        ACWR <strong>{acwr.ratio.toFixed(2)}</strong> · {acwr.label}
      </span>
    </span>
  );
}

function AcwrBarComparison({ acwr, weeklyLoad }: { acwr: AcwrSummary; weeklyLoad: number }) {
  const chronicWidth = Math.min(100, Math.max(8, acwr.chronicLoad / 2));
  const acuteWidth = Math.min(100, Math.max(8, acwr.acuteLoad / 2));

  return (
    <div className="mp-acwr-bars" aria-label={`Comparativo ACWR ${acwr.ratio.toFixed(2)}`}>
      <div className="mp-acwr-row">
        <span>Carga crônica (4 sem.)</span>
        <div className="mp-acwr-track">
          <div className="mp-acwr-fill chronic" style={{ width: `${chronicWidth}%` }} />
        </div>
        <strong>{acwr.chronicLoad}%</strong>
      </div>
      <div className="mp-acwr-row">
        <span>Carga aguda estimada</span>
        <div className="mp-acwr-track">
          <div className={`mp-acwr-fill acute ${acwr.zone}`} style={{ width: `${acuteWidth}%` }} />
        </div>
        <strong>{acwr.acuteLoad}%</strong>
      </div>
      <p className="mp-acwr-caption">
        Carga semanal atual: {weeklyLoad}% · Referência de equilíbrio ACWR entre 0,80 e 1,30.
      </p>
    </div>
  );
}

export function MedicalPhysioView({
  specialty,
  persona,
  authorSpecialty,
  tab,
  setTab,
  selectedId,
  setSelectedId,
  selectedAthlete,
  setSelectedAthlete,
}: {
  specialty: "physio" | "medical";
  persona: WorkspaceUser;
  authorSpecialty: string;
  tab: string;
  setTab: (value: string) => void;
  selectedId: string;
  setSelectedId: (value: string) => void;
  selectedAthlete: Athlete | null;
  setSelectedAthlete: (athlete: Athlete | null) => void;
}) {
  const { state, record, logAccess, addClinicalRecord } = useDemo();
  const view = selectForProfile(state, "health", {
    specialty,
    athleteId: selectedAthlete?.id ?? "camila",
  });
  const [why, setWhy] = useState(false);
  const [action, setAction] = useState("Encaminhar para avaliação fisioterapêutica");
  const [note, setNote] = useState("");
  const [guidance, setGuidance] = useState(
    "Treino adaptado por 7 dias; evitar sprints máximos até a reavaliação.",
  );
  const [publish, setPublish] = useState(true);
  const [saved, setSaved] = useState(false);
  const [reportPopupBlocked, setReportPopupBlocked] = useState<string | null>(null);

  const alerts = view.alerts;
  const alert = alerts.find((a) => a.id === selectedId);
  const athlete = view.athletes.find((a) => a.id === alert?.athleteId);
  const checks = (view.checkIns ?? []).filter((c) => c.athleteId === alert?.athleteId);
  const records = (view.providencias ?? []).filter((p) => p.athleteId === alert?.athleteId);
  const activeAthlete = selectedAthlete
    ? (view.athletes.find((item) => item.id === selectedAthlete.id) ?? selectedAthlete)
    : null;

  const isMedical = specialty === "medical";
  const viewerStamp = `${persona.name} · ${persona.role}`;

  const acwrByAthlete = new Map<string, AcwrSummary>(
    view.athletes.map((item) => [
      item.id,
      computeAthleteAcwr(
        item,
        (view.checkIns ?? []).filter((check) => check.athleteId === item.id),
      ),
    ]),
  );

  const sleepAverageByAthlete = new Map<string, number>(
    view.athletes.map((item) => {
      const recent = (view.checkIns ?? [])
        .filter((check) => check.athleteId === item.id)
        .slice(-14);
      const average =
        recent.length > 0 ? recent.reduce((sum, check) => sum + check.sleep, 0) / recent.length : 0;
      return [item.id, average];
    }),
  );

  const painTriage = buildPainTriage(view.athletes, view.checkIns ?? [], view.injuries ?? []);
  const overloadCount = Array.from(acwrByAthlete.values()).filter(
    (item) => item.ratio > 1.3,
  ).length;
  const lowSleepCount = Array.from(sleepAverageByAthlete.values()).filter(
    (avg) => avg > 0 && avg < 6,
  ).length;
  const activeAlertCount = alerts.filter((item) => !item.resolved).length;

  const regionInjury = alert
    ? view.injuries.find(
        (injury) =>
          injury.athleteId === alert.athleteId &&
          injury.region.toLowerCase() === alert.region.toLowerCase(),
      )
    : undefined;
  const alertAcwr = athlete ? acwrByAthlete.get(athlete.id) : undefined;
  const baseLoad = alert && athlete ? Math.max(40, athlete.load - alert.loadIncrease) : 100;
  const loadSeries =
    alert && athlete
      ? [
          Math.round(baseLoad * 0.88),
          Math.round(baseLoad * 0.94),
          baseLoad,
          Math.round((baseLoad + athlete.load) / 2),
          athlete.load,
        ]
      : [100];

  function openAlert(id: string) {
    setSelectedId(id);
    setSaved(false);
    setNote("");
    setReportPopupBlocked(null);
    const targetAlert = alerts.find((item) => item.id === id);
    const targetAthlete = view.athletes.find((item) => item.id === targetAlert?.athleteId);
    if (targetAlert && targetAthlete) {
      logAccess(
        {
          viewer: viewerStamp,
          dataViewed: `Alerta clínico de ${targetAthlete.name}`,
          event: "viewed",
        },
        targetAthlete.id,
      );
    }
  }

  function openAthleteDrawer(target: Athlete) {
    setSelectedAthlete(target);
    logAccess(
      {
        viewer: viewerStamp,
        dataViewed: `Ficha clínico-esportiva de ${target.name}`,
        event: "viewed",
      },
      target.id,
    );
    const targetConsent = state.consents.some(
      (consent) => consent.athleteId === target.id && consent.cycle.medicalPhysio,
    );
    if (targetConsent) {
      logAccess(
        {
          viewer: viewerStamp,
          dataViewed: `Registro do ciclo de ${target.name}`,
          event: "viewed",
        },
        target.id,
      );
    }
  }

  function openLoadReportForAthlete(target: Athlete, targetAlert?: (typeof alerts)[number] | null) {
    const reportWindow = window.open("", "_blank");
    if (!reportWindow) {
      setReportPopupBlocked(target.id);
      return;
    }
    setReportPopupBlocked(null);
    reportWindow.opener = null;
    const athleteChecks = (view.checkIns ?? []).filter((check) => check.athleteId === target.id);
    const athleteInjuries = (view.injuries ?? []).filter(
      (injury) => injury.athleteId === target.id,
    );
    reportWindow.document.write(
      buildLoadReportHtml({
        athlete: target,
        alert: targetAlert ?? null,
        checkIns: athleteChecks,
        injuries: athleteInjuries,
        generatedAt: new Date().toLocaleString("pt-BR"),
      }),
    );
    reportWindow.document.close();
    logAccess(
      {
        viewer: viewerStamp,
        dataViewed: `Relatório de carga e lesões de ${target.name}`,
        event: "viewed",
      },
      target.id,
    );
  }

  const activeAthleteAcwr = activeAthlete ? acwrByAthlete.get(activeAthlete.id) : undefined;
  const activeAthleteCycleGranted = activeAthlete
    ? (view.consents ?? []).some(
        (consent) => consent.athleteId === activeAthlete.id && consent.cycle.medicalPhysio,
      )
    : false;

  return (
    <>
      {tab === "alerts" && (
        <>
          <PageHeading
            title={
              alert
                ? "Um olhar mais atento"
                : isMedical
                  ? "Triagem médica e alertas"
                  : "Triagem e alertas clínicos"
            }
            description={
              alert
                ? "Conecte os sinais de dor, carga ACWR e sono para registrar os próximos passos do cuidado."
                : isMedical
                  ? "Triagem de dor por região, razão ACWR e condutas médicas com privacidade por design."
                  : "Triagem fisioterapêutica de dor recorrente, sobrecarga ACWR e sinais que merecem cuidado."
            }
          />
          {!alert && (
            <>
              <section className="mp-summary-grid" aria-label="Resumo clínico do elenco">
                <article className="panel mp-kpi-card">
                  <span>Alertas ativos</span>
                  <strong>{activeAlertCount}</strong>
                  <small>Sinais combinados para avaliação</small>
                </article>
                <article className="panel mp-kpi-card">
                  <span>ACWR acima de 1,30</span>
                  <strong>{overloadCount}</strong>
                  <small>Atletas com atenção de sobrecarga</small>
                </article>
                <article className="panel mp-kpi-card">
                  <span>Sono médio &lt; 6h</span>
                  <strong>{lowSleepCount}</strong>
                  <small>Média dos últimos 14 registros</small>
                </article>
                <article className="panel mp-kpi-card">
                  <span>Regiões com dor</span>
                  <strong>{painTriage.length}</strong>
                  <small>Relatos nos últimos 7 check-ins</small>
                </article>
              </section>

              <section className="panel mp-triage-panel" aria-labelledby="pain-triage-title">
                <div className="section-title">
                  <div>
                    <h2 id="pain-triage-title">Triagem de dor por região</h2>
                    <p className="small-muted mt-1">
                      Consolidação dos relatos recentes de desconforto e cruzamento com histórico de
                      lesões.
                    </p>
                  </div>
                  <Activity size={18} className="text-data" aria-hidden="true" />
                </div>
                {painTriage.length === 0 ? (
                  <p className="small-muted">
                    Nenhum desconforto relatado nos últimos 7 check-ins do elenco.
                  </p>
                ) : (
                  <div className="mp-triage-grid">
                    {painTriage.map((item) => (
                      <article className="mp-triage-card" key={item.region}>
                        <div className="mp-triage-card-head">
                          <h3 className="capitalize">{item.region}</h3>
                          <span className="mp-pain-pill">Pico {item.maxPain}/10</span>
                        </div>
                        <p className="small-muted">
                          {item.reports}{" "}
                          {item.reports === 1 ? "relato recente" : "relatos recentes"} ·{" "}
                          {item.athletes.map((a) => a.name).join(", ")}
                        </p>
                        <div className="mp-triage-meta">
                          {item.hasPriorInjury ? (
                            <span className="mp-history-tag">
                              <AlertTriangle size={13} aria-hidden="true" />
                              Lesão prévia na região
                            </span>
                          ) : (
                            <span className="small-muted">Sem lesão prévia na região</span>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <div className="flex items-center justify-between mb-6 mt-8">
                <h2 className="text-xl">
                  Alertas do elenco{" "}
                  <span className="small-muted ml-2">
                    {alerts.length} {alerts.length === 1 ? "registro" : "registros"}
                  </span>
                </h2>
                <span className="small-muted flex items-center gap-2">
                  <Stethoscope size={16} aria-hidden="true" />
                  {persona.role}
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
                    Ver elenco clínico
                    <ArrowRight />
                  </Button>
                </div>
              ) : (
                alerts
                  .slice()
                  .reverse()
                  .map((a) => {
                    const person = view.athletes.find((p) => p.id === a.athleteId);
                    const personAcwr = person ? acwrByAthlete.get(person.id) : undefined;
                    return (
                      <article className="panel alert-card" key={a.id}>
                        <div className="alert-card-head">
                          <div className="athlete-cell">
                            <span className="avatar">{person?.initials}</span>
                            <div>
                              <strong>{person?.name}</strong>
                              <span>
                                {person ? `#${person.number} · ${person.position}` : "Elenco"}
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            {personAcwr && <AcwrBadge acwr={personAcwr} />}
                            {a.isNew && <span className="new-badge">Novo</span>}
                            <StatusBadge status={a.resolved ? "Em acompanhamento" : "Atenção"} />
                          </div>
                        </div>
                        <h3>{a.resolved ? "Cuidado em andamento" : "Alerta de atenção"}</h3>
                        <p>
                          {a.resolved
                            ? "Providência registrada. Acompanhar a evolução da atleta."
                            : `Desconforto recorrente em ${a.region} (${a.consecutive} check-ins), carga +${a.loadIncrease}% e sono médio de ${sleepLabel(a.sleepAverage)}.`}
                        </p>
                        <div className="flex flex-wrap justify-between gap-4 items-center mt-6">
                          <span className="small-muted flex gap-2 items-center">
                            <Bell size={14} aria-hidden="true" />
                            {a.isNew
                              ? "Gerado após o check-in de hoje"
                              : `Registro acompanhado por ${persona.role}`}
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
                  <History size={18} className="text-muted-foreground" aria-hidden="true" />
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
                          <time>
                            {p.date} · {p.authorName}
                          </time>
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
                      <span>
                        #{athlete.number} · {athlete.position}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {alertAcwr && <AcwrBadge acwr={alertAcwr} />}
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
                      <strong className="capitalize">{alert.region}</strong>
                      <p>
                        {regionInjury
                          ? `${regionInjury.description} (${regionInjury.date})`
                          : "Sem lesão prévia registrada na região"}
                      </p>
                      <Sparkline values={checks.slice(-8).map((c) => c.pain)} dashed />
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
                      <h3>Carga semanal e ACWR</h3>
                      <strong className="text-data">
                        +{alert.loadIncrease}% · {alertAcwr ? alertAcwr.ratio.toFixed(2) : "1.00"}
                      </strong>
                      <p>{alertAcwr ? alertAcwr.label : "Acima da média das últimas 4 semanas"}</p>
                      <Sparkline values={loadSeries} />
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
                          authorRole: "medical-physio",
                          authorName: persona.name,
                          authorSpecialty,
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
                    <div aria-live="polite" aria-atomic="true">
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
                    </div>
                    <div className="field">
                      <label htmlFor="action">Ação de cuidado</label>
                      <select
                        id="action"
                        className="input"
                        value={action}
                        onChange={(e) => {
                          setAction(e.target.value);
                          setSaved(false);
                        }}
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
                          Consulte a evolução de carga, ACWR, histórico de lesões e sono em uma
                          visualização ampliada.
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => openLoadReportForAthlete(athlete, alert)}
                        >
                          <FileText />
                          Abrir relatório em nova aba
                          <ExternalLink />
                        </Button>
                        {reportPopupBlocked === athlete.id && (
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
                        onChange={(e) => {
                          setNote(e.target.value);
                          setSaved(false);
                        }}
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
                        onChange={(e) => {
                          setGuidance(e.target.value);
                          setSaved(false);
                        }}
                      />
                      <span className="small-muted">
                        Somente a orientação funcional será compartilhada. Não inclua dados clínicos
                        ou íntimos.
                      </span>
                    </div>
                    <div className="record-switch">
                      <label htmlFor="publish">Publicar para a comissão técnica</label>
                      <Switch
                        id="publish"
                        checked={publish}
                        onCheckedChange={(checked) => {
                          setPublish(checked);
                          setSaved(false);
                        }}
                      />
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
                                  {p.date} · {p.authorName} ·{" "}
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
                Critérios objetivos foram identificados em conjunto. Esse padrão sugere avaliação
                clínico-fisioterapêutica.
              </DialogDescription>
              {alert && (
                <ul className="rules-list">
                  <li>
                    <CircleCheck />
                    <span>
                      <strong>{alert.consecutive} check-ins consecutivos</strong> com desconforto na
                      mesma região ({alert.region}).
                    </span>
                  </li>
                  <li>
                    <CircleCheck />
                    <span>
                      Carga semanal <strong>+{alert.loadIncrease}%</strong> acima da média de 4
                      semanas
                      {alertAcwr ? ` (ACWR ${alertAcwr.ratio.toFixed(2)})` : ""}. Critério: +20% ou
                      ACWR &gt; 1,30.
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

      {tab === "athletes" && (
        <>
          <PageHeading
            title={isMedical ? "Elenco Clínico · Medicina" : "Elenco Clínico"}
            description="Indicadores de carga (ACWR), histórico de lesões e acompanhamento individualizado."
          />
          <div className="health-athletes">
            {view.athletes.map((a) => {
              const athleteAcwr = acwrByAthlete.get(a.id);
              const athleteInjuries = (view.injuries ?? []).filter((i) => i.athleteId === a.id);
              const athleteSleep = sleepAverageByAthlete.get(a.id) ?? 0;
              return (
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
                  <div className="mp-athlete-badges">
                    <StatusBadge status={a.status} />
                    {athleteAcwr && <AcwrBadge acwr={athleteAcwr} />}
                  </div>
                  <p className="text-muted-foreground text-sm">{a.functional}</p>
                  <div className="mp-athlete-metrics">
                    <span>Carga: {a.load}%</span>
                    <span>Sono: {athleteSleep > 0 ? sleepLabel(athleteSleep) : "—"}</span>
                    <span>
                      Lesões: {athleteInjuries.length}{" "}
                      {athleteInjuries.length === 1 ? "registro" : "registros"}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    className="justify-between"
                    onClick={() => openAthleteDrawer(a)}
                  >
                    Ver ficha da atleta
                    <ArrowRight />
                  </Button>
                </article>
              );
            })}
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
                      <div className="mp-athlete-badges">
                        <StatusBadge status={activeAthlete.status} />
                        {activeAthleteAcwr && <AcwrBadge acwr={activeAthleteAcwr} />}
                      </div>
                    </div>
                  </div>
                  {activeAthleteAcwr && (
                    <section className="drawer-section">
                      <h3>Razão de carga aguda / crônica (ACWR)</h3>
                      <AcwrBarComparison acwr={activeAthleteAcwr} weeklyLoad={activeAthlete.load} />
                    </section>
                  )}
                  <ClinicalRecordForm
                    key={activeAthlete.id}
                    athlete={activeAthlete}
                    onSave={addClinicalRecord}
                    author={{
                      authorName: persona.name,
                      authorRole: "medical-physio",
                      authorSpecialty,
                    }}
                  />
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
                          {activeAthleteCycleGranted && check.cycle && (
                            <p className="health-checkin-cycle">{check.cycle}</p>
                          )}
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
                                <time>
                                  {i.date} · {i.region}
                                </time>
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
                  {(view.clinicalRecords ?? []).some(
                    (item) => item.athleteId === activeAthlete.id,
                  ) && (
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
                  )}
                  <section className="drawer-section">
                    {activeAthleteCycleGranted ? (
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
                          <time>
                            {p.date} · {p.authorName}
                          </time>
                        </div>
                      ))}
                  </section>
                  <CareNote className="mt-8" />
                </>
              )}
            </SheetContent>
          </Sheet>
        </>
      )}

      {tab === "reports" && (
        <>
          <PageHeading
            title="Relatórios de Carga"
            description="Emita relatórios de carga aguda vs. crônica (ACWR), sono e histórico de lesões sem dados de ciclo ou notas sigilosas."
          />
          <div className="mp-privacy-banner panel">
            <ShieldCheck size={18} className="text-data shrink-0" aria-hidden="true" />
            <p>
              <strong>Privacidade por design (LGPD):</strong> os relatórios gerados incluem carga
              relativa, ACWR, sono, desconforto musculoesquelético e histórico de lesões. Dados de
              ciclo menstrual e notas da psicologia nunca entram no documento.
            </p>
          </div>
          <div className="mp-reports-grid">
            {view.athletes.map((item) => {
              const itemAcwr = acwrByAthlete.get(item.id)!;
              const itemSleep = sleepAverageByAthlete.get(item.id) ?? 0;
              const itemInjuries = (view.injuries ?? []).filter(
                (injury) => injury.athleteId === item.id,
              );
              const itemAlert = alerts.find((a) => a.athleteId === item.id) ?? null;
              return (
                <article className="panel mp-report-card" key={item.id}>
                  <div className="mp-report-card-head">
                    <div className="athlete-cell">
                      <span className="avatar">{item.initials}</span>
                      <div>
                        <h2>{item.name}</h2>
                        <span>
                          #{item.number} · {item.position}
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="mp-athlete-badges">
                    <AcwrBadge acwr={itemAcwr} />
                  </div>
                  <AcwrBarComparison acwr={itemAcwr} weeklyLoad={item.load} />
                  <div className="mp-athlete-metrics">
                    <span>Sono médio: {itemSleep > 0 ? sleepLabel(itemSleep) : "Sem dados"}</span>
                    <span>
                      Lesões prévias: {itemInjuries.length}{" "}
                      {itemInjuries.length === 1 ? "registro" : "registros"}
                    </span>
                  </div>
                  <div className="mp-report-actions">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => openLoadReportForAthlete(item, itemAlert)}
                    >
                      <FileText />
                      Abrir relatório em nova aba
                      <ExternalLink />
                    </Button>
                    {reportPopupBlocked === item.id && (
                      <span className="mp-popup-alert" role="alert">
                        A nova aba foi bloqueada pelo navegador. Permita pop-ups para este site e
                        tente novamente.
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

const healthStatuses: Status[] = [
  "Estável",
  "Atenção",
  "Em acompanhamento",
  "Avaliação necessária",
];
const availabilityOptions = ["Disponível", "Treino adaptado", "Em avaliação"];

function ClinicalRecordForm({
  athlete,
  onSave,
  author,
}: {
  athlete: Athlete;
  onSave: ReturnType<typeof useDemo>["addClinicalRecord"];
  author: { authorName: string; authorRole: "medical-physio"; authorSpecialty: string };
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
      <div aria-live="polite" aria-atomic="true">
        {saved && (
          <div className="success" role="status">
            <CircleCheck size={19} />
            <span>
              Registro salvo. Os dados clínicos ficam visíveis apenas para a atleta e profissionais de
              saúde.
            </span>
          </div>
        )}
      </div>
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
              author,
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
              <Save />
              Salvar dados da atleta
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
