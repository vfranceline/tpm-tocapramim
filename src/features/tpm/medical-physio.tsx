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
  HealthAthleteSummary,
  HealthAvatar,
  HealthLiveRegion,
  HealthMetricTile,
  HealthPageTabs,
  HealthSectionHeading,
  HormonalFatigueSignalPanel,
  LockedCycle,
  PageHeading,
  Sparkline,
  StatusBadge,
  type HealthMetricTone,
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

type MetricTone = HealthMetricTone;
type RosterFilter = "all" | "attention" | "overload";

function getPainTone(maxPain: number): MetricTone {
  if (maxPain >= 6) return "alert";
  if (maxPain >= 3) return "moderate";
  return "good";
}

function getSleepTone(hours: number): MetricTone {
  if (hours <= 0) return "moderate";
  if (hours >= 7) return "good";
  if (hours >= 6) return "moderate";
  return "alert";
}

function getLoadTone(load: number): MetricTone {
  if (load > 120) return "alert";
  if (load >= 100) return "moderate";
  return "good";
}

function getCheckInTone(value: number, invert = false): MetricTone {
  if (invert) {
    if (value <= 2) return "good";
    if (value === 3) return "moderate";
    return "alert";
  }
  if (value >= 4) return "good";
  if (value === 3) return "moderate";
  return "alert";
}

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
  const [rosterFilter, setRosterFilter] = useState<RosterFilter>("all");
  const [athleteAnnouncement, setAthleteAnnouncement] = useState("");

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
  const attentionCount = view.athletes.filter(
    (item) => item.status !== "Estável" || (acwrByAthlete.get(item.id)?.ratio ?? 0) > 1.3,
  ).length;

  const filteredRoster = view.athletes.filter((item) => {
    if (rosterFilter === "attention") {
      return item.status !== "Estável" || (acwrByAthlete.get(item.id)?.ratio ?? 0) > 1.3;
    }
    if (rosterFilter === "overload") {
      return (acwrByAthlete.get(item.id)?.ratio ?? 0) > 1.3;
    }
    return true;
  });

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
      setAthleteAnnouncement(`Alerta clínico aberto para ${targetAthlete.name}.`);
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
    setAthleteAnnouncement(`Ficha clínico-esportiva de ${target.name} aberta.`);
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
      if (view.hormonalFatigueSignals.some((signal) => signal.athleteId === target.id)) {
        logAccess(
          {
            viewer: viewerStamp,
            dataViewed: `Sinal de fadiga associada ao ciclo de ${target.name}`,
            event: "viewed",
          },
          target.id,
        );
      }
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
  const activeAthleteHormonalSignal =
    activeAthlete && activeAthleteCycleGranted
      ? view.hormonalFatigueSignals.find((signal) => signal.athleteId === activeAthlete.id)
      : undefined;
  const recentProvidencias = (view.providencias ?? []).slice().reverse().slice(0, 3);

  return (
    <>
      <HealthLiveRegion message={athleteAnnouncement} />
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
                ? "Cruze dor, ACWR e sono para registrar a conduta."
                : "Dor por região, ACWR e sinais para triagem."
            }
          />

          {!alert && (
            <>
              <section className="health-summary-grid" aria-label="Resumo clínico do elenco">
                <article
                  className={`panel health-kpi-card ${activeAlertCount > 0 ? "is-alert" : "is-good"}`}
                >
                  <div className="health-kpi-head">
                    <span className="health-eyebrow">Monitoramento</span>
                    <span
                      className={`health-kpi-icon ${activeAlertCount > 0 ? "is-alert" : "is-good"}`}
                    >
                      <Bell size={15} aria-hidden="true" />
                    </span>
                  </div>
                  <span className="health-kpi-label">Alertas ativos</span>
                  <div className="health-kpi-value-row">
                    <strong>{activeAlertCount}</strong>
                    <span
                      className={`health-metric-pill ${activeAlertCount > 0 ? "is-alert" : "is-good"}`}
                    >
                      {activeAlertCount > 0 ? "Atenção" : "Estável"}
                    </span>
                  </div>
                </article>

                <article
                  className={`panel health-kpi-card ${overloadCount > 0 ? "is-alert" : "is-good"}`}
                >
                  <div className="health-kpi-head">
                    <span className="health-eyebrow">Carga aguda</span>
                    <span
                      className={`health-kpi-icon ${overloadCount > 0 ? "is-alert" : "is-data"}`}
                    >
                      <Gauge size={15} aria-hidden="true" />
                    </span>
                  </div>
                  <span className="health-kpi-label">ACWR acima de 1,30</span>
                  <div className="health-kpi-value-row">
                    <strong>{overloadCount}</strong>
                    <span
                      className={`health-metric-pill ${overloadCount > 0 ? "is-alert" : "is-good"}`}
                    >
                      {overloadCount > 0 ? "Sobrecarga" : "Equilíbrio"}
                    </span>
                  </div>
                </article>

                <article
                  className={`panel health-kpi-card ${lowSleepCount > 0 ? "is-moderate" : "is-good"}`}
                >
                  <div className="health-kpi-head">
                    <span className="health-eyebrow">Recuperação</span>
                    <span
                      className={`health-kpi-icon ${lowSleepCount > 0 ? "is-moderate" : "is-good"}`}
                    >
                      <Moon size={15} aria-hidden="true" />
                    </span>
                  </div>
                  <span className="health-kpi-label">Sono médio &lt; 6h</span>
                  <div className="health-kpi-value-row">
                    <strong>{lowSleepCount}</strong>
                    <span
                      className={`health-metric-pill ${lowSleepCount > 0 ? "is-moderate" : "is-good"}`}
                    >
                      {lowSleepCount > 0 ? "Observar" : "Adequado"}
                    </span>
                  </div>
                  <small>Últimos 14 registros</small>
                </article>

                <article className="panel health-kpi-card is-data">
                  <div className="health-kpi-head">
                    <span className="health-eyebrow">Check-ins</span>
                    <span className="health-kpi-icon is-data">
                      <Activity size={15} aria-hidden="true" />
                    </span>
                  </div>
                  <span className="health-kpi-label">Regiões com dor</span>
                  <div className="health-kpi-value-row">
                    <strong>{painTriage.length}</strong>
                    <span className="health-metric-pill is-moderate">7 dias</span>
                  </div>
                  <small>Últimos 7 check-ins</small>
                </article>
              </section>

              <div className="health-workspace">
                <div className="health-main-column">
                  <section
                    className={`panel health-accent-panel mp-alerts-panel ${activeAlertCount > 0 ? "is-alert" : ""}`}
                    aria-labelledby="mp-alerts-heading"
                  >
                    <HealthSectionHeading
                      eyebrow={isMedical ? "Avaliação médica" : "Triagem fisioterapêutica"}
                      eyebrowAccent
                      title="Alertas do elenco"
                      titleId="mp-alerts-heading"
                      count={alerts.length}
                      action={
                        <span className="mp-role-pill">
                          <Stethoscope size={14} aria-hidden="true" />
                          {persona.role}
                        </span>
                      }
                    />

                    {alerts.length === 0 ? (
                      <div className="health-empty-state">
                        <CircleCheck size={34} />
                        <h3>Nenhum alerta novo por aqui.</h3>
                        <p>Nenhum sinal pendente de avaliação.</p>
                        <Button variant="outline" onClick={() => setTab("athletes")}>
                          <Users />
                          Ver elenco clínico
                          <ArrowRight />
                        </Button>
                      </div>
                    ) : (
                      <div className="mp-alerts-list">
                        {alerts
                          .slice()
                          .reverse()
                          .map((a) => {
                            const person = view.athletes.find((p) => p.id === a.athleteId);
                            const personAcwr = person ? acwrByAthlete.get(person.id) : undefined;
                            return (
                              <article
                                className={`mp-alert-card ${a.isNew && !a.resolved ? "is-new" : ""}`}
                                key={a.id}
                              >
                                <div className="mp-alert-card-head">
                                  <div className="athlete-cell">
                                    <HealthAvatar initials={person?.initials ?? "--"} />
                                    <div>
                                      <strong>{person?.name}</strong>
                                      <span>
                                        {person
                                          ? `#${person.number} · ${person.position}`
                                          : "Elenco"}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="mp-athlete-badges">
                                    {personAcwr && <AcwrBadge acwr={personAcwr} />}
                                    {a.isNew && <span className="new-badge">Novo</span>}
                                    <StatusBadge
                                      status={a.resolved ? "Em acompanhamento" : "Atenção"}
                                    />
                                  </div>
                                </div>

                                <div className="mp-alert-summary-box">
                                  <div className="mp-alert-summary-head">
                                    <span className="health-eyebrow">
                                      {a.resolved ? "Cuidado em andamento" : "Alerta de atenção"}
                                    </span>
                                    <span className="mp-alert-region-pill">{a.region}</span>
                                  </div>
                                  <p>
                                    {a.resolved
                                      ? "Providência registrada. Acompanhar a evolução da atleta."
                                      : `Desconforto recorrente em ${a.region} (${a.consecutive} check-ins), carga +${a.loadIncrease}% e sono médio de ${sleepLabel(a.sleepAverage)}.`}
                                  </p>
                                  {!a.resolved && (
                                    <div className="mp-alert-chips">
                                      <span>{a.consecutive} check-ins seguidos</span>
                                      <span>Carga +{a.loadIncrease}%</span>
                                      <span>Sono {sleepLabel(a.sleepAverage)}</span>
                                    </div>
                                  )}
                                </div>

                                <div className="mp-alert-card-footer">
                                  <span className="mp-alert-meta-note">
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
                          })}
                      </div>
                    )}
                  </section>
                </div>

                <aside className="health-context-column">
                  <section
                    className="panel mp-triage-panel health-accent-panel"
                    aria-labelledby="pain-triage-title"
                  >
                    <HealthSectionHeading
                      eyebrow="Relatos recentes"
                      eyebrowAccent
                      title="Triagem de dor por região"
                      titleId="pain-triage-title"
                      icon={Activity}
                    />
                    {painTriage.length === 0 ? (
                      <p className="health-empty-inline">
                        Nenhum desconforto relatado nos últimos 7 check-ins do elenco.
                      </p>
                    ) : (
                      <div className="mp-triage-list">
                        {painTriage.map((item) => {
                          const tone = getPainTone(item.maxPain);
                          const painPct = Math.min(100, Math.max(8, (item.maxPain / 10) * 100));
                          return (
                            <article className="mp-triage-card" key={item.region}>
                              <div className="mp-triage-card-head">
                                <h3 className="capitalize">{item.region}</h3>
                                <span className={`health-metric-pill is-${tone}`}>
                                  Pico {item.maxPain}/10
                                </span>
                              </div>
                              <div className={`health-metric-bar is-${tone}`} aria-hidden="true">
                                <span style={{ width: `${painPct}%` }} />
                              </div>
                              <p className="mp-triage-athletes">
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
                                  <span className="mp-history-clear">
                                    Sem lesão prévia na região
                                  </span>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  <section className="panel mp-care-history-panel" aria-labelledby="mp-care-title">
                    <HealthSectionHeading
                      eyebrow="Prontuário"
                      title="Últimos cuidados registrados"
                      titleId="mp-care-title"
                      icon={History}
                    />
                    {recentProvidencias.length > 0 ? (
                      <div className="mp-care-list">
                        {recentProvidencias.map((p) => (
                          <article className="mp-care-item" key={p.id}>
                            <div className="mp-care-item-head">
                              <span className="health-date-badge">{p.date}</span>
                              <small>{p.authorName}</small>
                            </div>
                            <strong>
                              {view.athletes.find((a) => a.id === p.athleteId)?.name} · {p.action}
                            </strong>
                            <p>{p.guidance || p.note}</p>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="health-empty-inline">Nenhuma providência registrada ainda.</p>
                    )}
                  </section>
                </aside>
              </div>
            </>
          )}

          {alert && athlete && (
            <>
              <Button variant="quiet" className="mb-4 -ml-4" onClick={() => setSelectedId("")}>
                <ArrowLeft />
                Todos os alertas
              </Button>

              <HealthAthleteSummary
                initials={athlete.initials}
                name={athlete.name}
                eyebrow={`Acompanhamento de alerta · ${persona.role}`}
                subtitle={`#${athlete.number} · ${athlete.position}`}
                meta={
                  <>
                    {alertAcwr && <AcwrBadge acwr={alertAcwr} />}
                    {alert.isNew && <span className="new-badge">Novo</span>}
                    <StatusBadge status={athlete.status} />
                  </>
                }
              />

              <div className="health-workspace">
                <div className="health-main-column">
                  <section className="panel health-accent-panel">
                    <HealthSectionHeading
                      eyebrow="Sinais combinados"
                      eyebrowAccent
                      title="Pontos identificados"
                      action={
                        <Button variant="outline" size="sm" onClick={() => setWhy(true)}>
                          <Info />
                          Por que este alerta?
                        </Button>
                      }
                    />

                    <div className="mp-points-grid">
                      <article className="mp-point-card">
                        <div className="mp-point-head">
                          <span className="mp-point-icon">
                            <Activity size={16} aria-hidden="true" />
                          </span>
                          <h3>Histórico na região</h3>
                        </div>
                        <strong className="capitalize">{alert.region}</strong>
                        <p>
                          {regionInjury
                            ? `${regionInjury.description} (${regionInjury.date})`
                            : "Sem lesão prévia registrada na região"}
                        </p>
                        <Sparkline values={checks.slice(-8).map((c) => c.pain)} dashed />
                      </article>

                      <article className="mp-point-card">
                        <div className="mp-point-head">
                          <span className="mp-point-icon is-alert">
                            <HeartPulse size={16} aria-hidden="true" />
                          </span>
                          <h3>Desconforto recorrente</h3>
                        </div>
                        <strong>{alert.consecutive} check-ins</strong>
                        <p>Consecutivos na mesma região</p>
                        <Sparkline values={checks.slice(-7).map((c) => c.pain)} />
                      </article>

                      <article className="mp-point-card">
                        <div className="mp-point-head">
                          <span className="mp-point-icon">
                            <TrendingUp size={16} aria-hidden="true" />
                          </span>
                          <h3>Carga semanal e ACWR</h3>
                        </div>
                        <strong className="text-data">
                          +{alert.loadIncrease}% · {alertAcwr ? alertAcwr.ratio.toFixed(2) : "1.00"}
                        </strong>
                        <p>
                          {alertAcwr ? alertAcwr.label : "Acima da média das últimas 4 semanas"}
                        </p>
                        <Sparkline values={loadSeries} />
                      </article>

                      <article className="mp-point-card">
                        <div className="mp-point-head">
                          <span className="mp-point-icon is-moderate">
                            <Moon size={16} aria-hidden="true" />
                          </span>
                          <h3>Sono médio</h3>
                        </div>
                        <strong>{sleepLabel(alert.sleepAverage)}</strong>
                        <p>Nos últimos 14 registros</p>
                        <Sparkline values={checks.slice(-7).map((c) => c.sleep)} />
                      </article>
                    </div>

                    <div className="mp-suggestions-box">
                      <span className="health-eyebrow is-accent">Protocolo sugerido</span>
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
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <CareNote className="mt-5" />
                  </section>

                  {records.length > 0 && (
                    <section className="panel mp-care-history-panel">
                      <HealthSectionHeading
                        eyebrow="Prontuário"
                        title="Linha do tempo de cuidado"
                        count={records.length}
                      />
                      <div className="mp-care-list">
                        {records
                          .slice()
                          .reverse()
                          .map((p) => (
                            <article className="mp-care-item" key={p.id}>
                              <div className="mp-care-item-head">
                                <span className="health-date-badge">{p.date}</span>
                                <span
                                  className={`health-metric-pill ${p.published ? "is-good" : "is-moderate"}`}
                                >
                                  {p.published ? "Orientação publicada" : "Registro privado"}
                                </span>
                              </div>
                              <strong>{p.action}</strong>
                              <p>{p.note}</p>
                              {p.guidance && (
                                <p className="mp-care-guidance">
                                  <span>Orientação funcional:</span> {p.guidance}
                                </p>
                              )}
                              <small>{p.authorName}</small>
                            </article>
                          ))}
                      </div>
                    </section>
                  )}
                </div>

                <aside className="health-context-column">
                  <form
                    className="panel mp-record-form"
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
                    <HealthSectionHeading
                      eyebrow="Conduta clínica"
                      eyebrowAccent
                      title="Registrar providência"
                      icon={ClipboardCheck}
                    />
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
                        <p>Visualize ACWR, sono e histórico de lesões em nova aba.</p>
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

                    <div className="mp-switch-box">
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
                </aside>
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
            description="ACWR, histórico de lesões e ficha individual."
          />

          <HealthPageTabs
            idPrefix="mp-roster-filter"
            ariaLabel="Filtro do elenco clínico"
            activeTab={rosterFilter}
            onChange={(next) => {
              setRosterFilter(next);
              const label =
                next === "all"
                  ? "Todas as atletas"
                  : next === "attention"
                    ? "Em atenção"
                    : "ACWR elevado";
              setAthleteAnnouncement(`Filtro aplicado: ${label}.`);
            }}
            tabs={[
              { id: "all", label: "Todas as atletas", count: view.athletes.length },
              { id: "attention", label: "Em atenção", count: attentionCount },
              { id: "overload", label: "ACWR elevado", count: overloadCount },
            ]}
          />

          {filteredRoster.length === 0 ? (
            <div className="panel health-empty-state">
              <Users size={34} />
              <h3>Nenhuma atleta neste filtro.</h3>
              <p>Altere o filtro acima para visualizar todo o elenco clínico.</p>
              <Button variant="outline" onClick={() => setRosterFilter("all")}>
                Mostrar todas as atletas
              </Button>
            </div>
          ) : (
            <div className="health-athletes-grid">
              {filteredRoster.map((a) => {
                const athleteAcwr = acwrByAthlete.get(a.id);
                const athleteInjuries = (view.injuries ?? []).filter((i) => i.athleteId === a.id);
                const athleteSleep = sleepAverageByAthlete.get(a.id) ?? 0;
                const latestCheck = (view.checkIns ?? [])
                  .filter((c) => c.athleteId === a.id)
                  .at(-1);
                const loadTone = getLoadTone(a.load);
                const sleepTone = getSleepTone(athleteSleep);
                const injuryTone: MetricTone = athleteInjuries.length > 0 ? "moderate" : "good";

                return (
                  <article
                    className={`panel health-athlete-card ${
                      athleteAcwr?.zone === "overload" ? "health-accent-panel is-alert" : ""
                    }`}
                    key={a.id}
                  >
                    <div className="health-athlete-card-top">
                      <div className="athlete-cell">
                        <HealthAvatar initials={a.initials} />
                        <div>
                          <h2>{a.name}</h2>
                          <span className="health-athlete-sub">
                            #{a.number} · {a.position}
                          </span>
                        </div>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>

                    <div className="mp-athlete-badges">
                      {athleteAcwr && <AcwrBadge acwr={athleteAcwr} />}
                      <span className="mp-availability-pill">{a.availability}</span>
                    </div>

                    <div className="mp-functional-box">
                      <span className="health-eyebrow">Orientação funcional</span>
                      <p>{a.functional}</p>
                    </div>

                    <div className="health-metrics-grid is-3-cols">
                      <HealthMetricTile
                        label="Carga"
                        value={`${a.load}%`}
                        tone={loadTone}
                        percent={(a.load / 150) * 100}
                      />
                      <HealthMetricTile
                        label="Sono médio"
                        value={athleteSleep > 0 ? sleepLabel(athleteSleep) : "—"}
                        tone={sleepTone}
                        percent={((athleteSleep || 0) / 9) * 100}
                      />
                      <HealthMetricTile
                        label="Lesões"
                        value={`${athleteInjuries.length} ${
                          athleteInjuries.length === 1 ? "registro" : "registros"
                        }`}
                        tone={injuryTone}
                        percent={athleteInjuries.length > 0 ? athleteInjuries.length * 40 : 18}
                      />
                    </div>

                    <div className="health-card-footer">
                      <span className="health-footer-meta">
                        {latestCheck
                          ? `Último check-in: ${latestCheck.day}`
                          : `Atualizado ${a.updated}`}
                      </span>
                      <Button variant="outline" onClick={() => openAthleteDrawer(a)}>
                        Ver ficha da atleta
                        <ArrowRight />
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <Sheet
            open={!!selectedAthlete}
            onOpenChange={(open) => {
              if (!open) setSelectedAthlete(null);
            }}
          >
            <SheetContent className="detail-drawer mp-drawer">
              <SheetTitle>Ficha da atleta</SheetTitle>
              <SheetDescription className="sr-only">
                Histórico clínico-esportivo e acompanhamento.
              </SheetDescription>
              {activeAthlete && (
                <div className="health-drawer-stack">
                  <HealthAthleteSummary
                    initials={activeAthlete.initials}
                    name={activeAthlete.name}
                    titleAs="p"
                    eyebrow="Prontuário individual"
                    subtitle={`#${activeAthlete.number} · ${activeAthlete.position} · ${activeAthlete.availability}`}
                    className="health-drawer-profile"
                    meta={
                      <div className="mp-athlete-badges">
                        <StatusBadge status={activeAthlete.status} />
                        {activeAthleteAcwr && <AcwrBadge acwr={activeAthleteAcwr} />}
                      </div>
                    }
                  />

                  {activeAthleteAcwr && (
                    <section className="health-drawer-card">
                      <HealthSectionHeading
                        eyebrow="Monitoramento de carga"
                        eyebrowAccent
                        title="Razão de carga aguda / crônica (ACWR)"
                        headingLevel="h3"
                        icon={Gauge}
                      />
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

                  <section className="health-drawer-card">
                    <HealthSectionHeading
                      eyebrow="Tendência recente"
                      eyebrowAccent
                      title="Evolução recente"
                      headingLevel="h3"
                      icon={TrendingUp}
                    />
                    {(view.checkIns ?? []).some((c) => c.athleteId === activeAthlete.id) ? (
                      <EvolutionChart
                        checks={(view.checkIns ?? []).filter(
                          (c) => c.athleteId === activeAthlete.id,
                        )}
                      />
                    ) : (
                      <p className="health-empty-inline">Sem check-ins registrados nesta demo.</p>
                    )}
                  </section>

                  <section className="health-drawer-card health-accent-panel">
                    <HealthSectionHeading
                      eyebrow="Relato da atleta"
                      eyebrowAccent
                      title="Relatos dos check-ins"
                      headingLevel="h3"
                      icon={Activity}
                    />
                    <div className="health-checkins-list">
                      {(view.checkIns ?? [])
                        .filter((check) => check.athleteId === activeAthlete.id)
                        .slice(-3)
                        .reverse()
                        .map((check) => {
                          const energyTone = getCheckInTone(check.energy);
                          const fatigueTone = getCheckInTone(check.fatigue, true);
                          const recoveryTone = getCheckInTone(check.recovery);
                          const sleepTone = getSleepTone(check.sleep);
                          const regions = (
                            check.regions ?? (check.region ? [check.region] : [])
                          ).filter(Boolean);

                          return (
                            <article className="mp-checkin-item" key={check.id}>
                              <div className="mp-checkin-head">
                                <span className="health-date-badge">{check.day}</span>
                                <span className={`health-metric-pill is-${sleepTone}`}>
                                  Sono {sleepLabel(check.sleep)}
                                </span>
                              </div>

                              <div className="health-metrics-grid is-3-cols">
                                <HealthMetricTile
                                  label="Disposição"
                                  value={`${check.energy}/5`}
                                  tone={energyTone}
                                  percent={(check.energy / 5) * 100}
                                />
                                <HealthMetricTile
                                  label="Cansaço"
                                  value={`${check.fatigue}/5`}
                                  tone={fatigueTone}
                                  percent={(check.fatigue / 5) * 100}
                                />
                                <HealthMetricTile
                                  label="Recuperação"
                                  value={`${check.recovery}/5`}
                                  tone={recoveryTone}
                                  percent={(check.recovery / 5) * 100}
                                />
                              </div>

                              {regions.length > 0 && (
                                <p className="mp-checkin-discomfort">
                                  Desconforto:{" "}
                                  {regions
                                    .map(
                                      (region) =>
                                        `${region} (${check.pains?.[region] ?? check.pain}/10)`,
                                    )
                                    .join(", ")}
                                </p>
                              )}
                              {check.energyObservation && (
                                <p className="mp-checkin-obs">
                                  Disposição: {check.energyObservation}
                                </p>
                              )}
                              {check.fatigueObservation && (
                                <p className="mp-checkin-obs">
                                  Cansaço: {check.fatigueObservation}
                                </p>
                              )}
                              {check.recoveryObservation && (
                                <p className="mp-checkin-obs">
                                  Recuperação: {check.recoveryObservation}
                                </p>
                              )}
                              {activeAthleteCycleGranted && check.cycle && (
                                <p className="mp-checkin-cycle">{check.cycle}</p>
                              )}
                            </article>
                          );
                        })}
                    </div>
                  </section>

                  <section className="health-drawer-card">
                    <HealthSectionHeading
                      eyebrow="Histórico"
                      title="Lesões e tratamentos"
                      headingLevel="h3"
                    />
                    {(view.injuries ?? []).filter((i) => i.athleteId === activeAthlete.id)
                      .length ? (
                      <div className="mp-care-list">
                        {(view.injuries ?? [])
                          .filter((i) => i.athleteId === activeAthlete.id)
                          .map((i) => (
                            <article className="mp-care-item" key={i.id}>
                              <div className="mp-care-item-head">
                                <span className="health-date-badge">{i.date}</span>
                                <span className="health-metric-pill is-moderate capitalize">
                                  {i.region}
                                </span>
                              </div>
                              <strong>{i.description}</strong>
                              <p>{i.treatment}</p>
                            </article>
                          ))}
                      </div>
                    ) : (
                      <p className="health-empty-inline">Nenhuma lesão registrada nesta demo.</p>
                    )}
                  </section>

                  {(view.clinicalRecords ?? []).some(
                    (item) => item.athleteId === activeAthlete.id,
                  ) && (
                    <section className="health-drawer-card">
                      <HealthSectionHeading
                        eyebrow="Prontuário"
                        title="Avaliações e registros de saúde"
                        headingLevel="h3"
                      />
                      <div className="mp-care-list">
                        {(view.clinicalRecords ?? [])
                          .filter((item) => item.athleteId === activeAthlete.id)
                          .slice()
                          .reverse()
                          .map((item) => (
                            <article className="mp-care-item" key={item.id}>
                              <div className="mp-care-item-head">
                                <span className="health-date-badge">{item.date}</span>
                                <span className="health-metric-pill is-moderate">
                                  {item.kind}
                                  {item.region ? ` · ${item.region}` : ""}
                                </span>
                              </div>
                              <strong>{item.title}</strong>
                              <p>{item.details}</p>
                              {item.treatment && <p>{item.treatment}</p>}
                            </article>
                          ))}
                      </div>
                    </section>
                  )}

                  <section className="health-drawer-card">
                    {activeAthleteCycleGranted ? (
                      <div className="mp-cycle-granted">
                        <HealthSectionHeading
                          eyebrow="Compartilhamento autorizado"
                          eyebrowAccent
                          title="Registro do ciclo"
                          headingLevel="h3"
                          icon={LockKeyhole}
                        />
                        <p>
                          {(view.checkIns ?? [])
                            .filter((c) => c.athleteId === activeAthlete.id)
                            .at(-1)?.cycle || "Não informado"}
                        </p>
                        {activeAthleteHormonalSignal && (
                          <HormonalFatigueSignalPanel signal={activeAthleteHormonalSignal} />
                        )}
                      </div>
                    ) : (
                      <LockedCycle />
                    )}
                  </section>

                  <section className="health-drawer-card">
                    <HealthSectionHeading
                      eyebrow="Acompanhamento"
                      title="Providências e orientações"
                      headingLevel="h3"
                    />
                    <div className="mp-care-list">
                      {(view.providencias ?? [])
                        .filter((p) => p.athleteId === activeAthlete.id)
                        .map((p) => (
                          <article className="mp-care-item" key={p.id}>
                            <div className="mp-care-item-head">
                              <span className="health-date-badge">{p.date}</span>
                              <small>{p.authorName}</small>
                            </div>
                            <p>{p.guidance || p.note}</p>
                          </article>
                        ))}
                    </div>
                  </section>

                  <CareNote />
                </div>
              )}
            </SheetContent>
          </Sheet>
        </>
      )}

      {tab === "reports" && (
        <>
          <PageHeading
            title="Relatórios de Carga"
            description="ACWR, sono e lesões sem dados de ciclo ou psicologia."
          />

          <div className="mp-privacy-banner panel health-accent-panel">
            <span className="mp-entry-icon">
              <ShieldCheck size={19} aria-hidden="true" />
            </span>
            <div>
              <span className="health-eyebrow is-accent">Privacidade por design · LGPD</span>
              <p>
                Os relatórios gerados incluem carga relativa, ACWR, sono, desconforto
                musculoesquelético e histórico de lesões. Dados de ciclo menstrual e notas da
                psicologia nunca entram no documento.
              </p>
            </div>
          </div>

          <div className="mp-reports-grid">
            {view.athletes.map((item) => {
              const itemAcwr = acwrByAthlete.get(item.id)!;
              const itemSleep = sleepAverageByAthlete.get(item.id) ?? 0;
              const itemInjuries = (view.injuries ?? []).filter(
                (injury) => injury.athleteId === item.id,
              );
              const itemAlert = alerts.find((a) => a.athleteId === item.id) ?? null;
              const sleepTone = getSleepTone(itemSleep);
              const injuryTone: MetricTone = itemInjuries.length > 0 ? "moderate" : "good";

              return (
                <article
                  className={`panel mp-report-card ${
                    itemAcwr.zone === "overload" ? "health-accent-panel is-alert" : ""
                  }`}
                  key={item.id}
                >
                  <div className="mp-report-card-head">
                    <div className="athlete-cell">
                      <HealthAvatar initials={item.initials} />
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

                  <div className="mp-acwr-box">
                    <AcwrBarComparison acwr={itemAcwr} weeklyLoad={item.load} />
                  </div>

                  <div className="health-metrics-grid">
                    <HealthMetricTile
                      label="Sono médio"
                      value={itemSleep > 0 ? sleepLabel(itemSleep) : "Sem dados"}
                      tone={sleepTone}
                      percent={((itemSleep || 0) / 9) * 100}
                    />
                    <HealthMetricTile
                      label="Lesões prévias"
                      value={`${itemInjuries.length} ${
                        itemInjuries.length === 1 ? "registro" : "registros"
                      }`}
                      tone={injuryTone}
                      percent={itemInjuries.length > 0 ? itemInjuries.length * 40 : 18}
                    />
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
    <section className="health-drawer-card clinical-record-section">
      <div className="clinical-record-heading">
        <div>
          <span className="health-eyebrow is-accent">Prontuário clínico</span>
          <h3>Dados da atleta</h3>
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
              Registro salvo. Os dados clínicos ficam visíveis apenas para a atleta e profissionais
              de saúde.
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
