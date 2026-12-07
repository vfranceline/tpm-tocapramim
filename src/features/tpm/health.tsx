import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Activity,
  Bell,
  BookOpenCheck,
  CircleCheck,
  ClipboardCheck,
  HeartPulse,
  History,
  LockKeyhole,
  Moon,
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
  Utensils,
  type LucideIcon,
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
  type WorkspaceUser,
} from "./shared";
import {
  evaluatePsychologySignals,
  hasNutritionCycleConsent,
  selectForProfile,
  sleepLabel,
  type Athlete,
  type HealthSpecialtyKey,
  type NutritionAdherence,
  type NutritionPlan,
  type NutritionQuestion,
  type Status,
} from "@/data/demo";
import { PsychologyView } from "./psychology";
import { buildLoadReportHtml } from "@/lib/load-report";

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
      { id: "alerts", label: "Alertas", icon: Bell },
      { id: "athletes", label: "Atletas", icon: Users },
      { id: "contents", label: "Conteúdos preventivos", icon: BookOpenCheck },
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
      { id: "alerts", label: "Alertas clínicos", icon: Bell },
      { id: "athletes", label: "Prontuário e atletas", icon: Users },
      { id: "contents", label: "Protocolos preventivos", icon: BookOpenCheck },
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
  return value === "physio" || value === "medical" || value === "psychology" || value === "nutrition";
}

export function HealthWorkspace({
  initialSpecialty = "physio",
}: {
  initialSpecialty?: HealthSpecialtyKey;
}) {
  const { state, logAccess } = useDemo();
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
        <ClinicalWorkspace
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

      {specialty === "psychology" && (
        <PsychologyView persona={activeConfig.persona} tab={tab} />
      )}

      {specialty === "nutrition" && (
        <NutritionWorkspace persona={activeConfig.persona} tab={tab} />
      )}
    </Workspace>
  );
}

function ClinicalWorkspace({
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
  const view = selectForProfile(state, "health", { specialty });
  const [why, setWhy] = useState(false);
  const [action, setAction] = useState("Encaminhar para avaliação fisioterapêutica");
  const [note, setNote] = useState("");
  const [guidance, setGuidance] = useState(
    "Treino adaptado por 7 dias; evitar sprints máximos até a reavaliação.",
  );
  const [publish, setPublish] = useState(true);
  const [saved, setSaved] = useState(false);
  const [reportPopupBlocked, setReportPopupBlocked] = useState(false);

  const alerts = view.alerts;
  const alert = alerts.find((a) => a.id === selectedId);
  const athlete = view.athletes.find((a) => a.id === alert?.athleteId);
  const checks = (view.checkIns ?? []).filter((c) => c.athleteId === alert?.athleteId);
  const records = (view.providencias ?? []).filter((p) => p.athleteId === alert?.athleteId);
  const activeAthlete = selectedAthlete
    ? (view.athletes.find((item) => item.id === selectedAthlete.id) ?? selectedAthlete)
    : null;
  const regionInjury = alert
    ? view.injuries.find(
        (injury) =>
          injury.athleteId === alert.athleteId &&
          injury.region.toLowerCase() === alert.region.toLowerCase(),
      )
    : undefined;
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
  const isMedical = specialty === "medical";
  const viewerStamp = `${persona.name} · ${persona.role}`;

  function openAlert(id: string) {
    setSelectedId(id);
    setSaved(false);
    setNote("");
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

  return (
    <>
      {tab === "alerts" && (
        <>
          <PageHeading
            title={
              alert
                ? "Um olhar mais atento"
                : isMedical
                  ? "Alertas clínicos"
                  : "Central de cuidado"
            }
            description={
              alert
                ? "Conecte os sinais e registre os próximos passos do cuidado."
                : isMedical
                  ? "Critérios médicos, carga semanal e condutas compartilhadas com cuidado."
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
                              <span>
                                {person ? `#${person.number} · ${person.position}` : "Elenco"}
                              </span>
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
                      <h3>Carga semanal</h3>
                      <strong className="text-data">+{alert.loadIncrease}%</strong>
                      <p>Acima da média das últimas 4 semanas</p>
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

      {tab === "athletes" && (
        <>
          <PageHeading
            title={isMedical ? "Prontuário e atletas" : "Cada atleta, uma trajetória"}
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
                <p className="text-muted-foreground text-sm">{a.functional}</p>
                <Button
                  variant="outline"
                  className="justify-between"
                  onClick={() => {
                    setSelectedAthlete(a);
                    logAccess(
                      {
                        viewer: viewerStamp,
                        dataViewed: `Ficha clínico-esportiva de ${a.name}`,
                        event: "viewed",
                      },
                      a.id,
                    );
                    if (
                      view.consents?.some(
                        (consent) => consent.athleteId === a.id && consent.cycle.medicalPhysio,
                      )
                    )
                      logAccess(
                        {
                          viewer: viewerStamp,
                          dataViewed: `Registro do ciclo de ${a.name}`,
                          event: "viewed",
                        },
                        a.id,
                      );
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
                    {(view.consents ?? []).some(
                      (c) => c.athleteId === activeAthlete.id && c.cycle.medicalPhysio,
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

      {tab === "contents" && (
        <>
          <PageHeading
            title={isMedical ? "Protocolos preventivos" : "Conteúdos preventivos"}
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
    </>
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

function NutritionWorkspace({
  persona,
  tab,
}: {
  persona: WorkspaceUser;
  tab: string;
}) {
  const { state, addNutritionPlan, addHydrationLog, logAccess } = useDemo();
  const view = selectForProfile(state, "health", { specialty: "nutrition" });
  const [planTitle, setPlanTitle] = useState("");
  const [planText, setPlanText] = useState("");
  const [athleteQuestion, setAthleteQuestion] = useState("");
  const [planDate, setPlanDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [hydration, setHydration] = useState("");
  const [hydrationNote, setHydrationNote] = useState("");
  const [selectedNutritionAthleteId, setSelectedNutritionAthleteId] = useState<string | null>(null);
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
  const cycleGranted = view.consents.some(
    (consent) => consent.athleteId === athleteId && consent.cycle.nutrition,
  );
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
      const latest = latestCheckIn as (typeof latestCheckIn & { pain?: number; sleep?: number; fatigue?: number; cyclePhase?: string }) | undefined;
      const latestFull = [...state.checkIns].reverse().find((c) => c.athleteId === athleteId);
      const payload = {
        atleta_id: athleteId,
        nome: selectedNutritionAthlete.name,
        checkin: {
          energia: latest?.energy ?? 3,
          dor: latestFull?.pain ?? latest?.pain ?? 0,
          sono_h: latestFull?.sleep ?? latest?.sleep ?? 7,
          fase_ciclo: canUseCycle ? (latestFull?.cyclePhase ?? latestFull?.cycle ?? latest?.cyclePhase ?? latest?.cycle ?? "não informada") : "não informada (sem consentimento)",
          hidratacao_ml: latest?.hydrationMl ?? (hydration ? Number(hydration) : 0),
          observacoes: [
            athleteQuestion.trim() ? `Relato da atleta: ${athleteQuestion.trim()}` : null,
            planTitle.trim() ? `Foco do atendimento: ${planTitle.trim()}` : null,
            latestFull?.fatigue !== undefined ? `Recuperação percebida: ${latestFull.fatigue}/5` : null,
            latest?.recovery !== undefined ? `Recuperação percebida: ${latest.recovery}/5` : null,
          ].filter(Boolean).join(" | "),
        },
      };
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 20000);
      let response: Response;
      try {
        response = await fetch("http://localhost:8000/analisar-checkin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timeout);
      }
      if (!response.ok) throw new Error("Falha ao gerar sugestão");
      const data = (await response.json()) as Record<string, unknown>;
      const sugestao =
        (typeof data["sugestao_ia"] === "string" && data["sugestao_ia"]) ||
        (typeof data["rascunho_nutricional"] === "string" && data["rascunho_nutricional"]) ||
        (typeof data["rascunho"] === "string" && data["rascunho"]) ||
        (typeof data["rascunho_ia"] === "string" && data["rascunho_ia"]) ||
        (typeof data["sugestao"] === "string" && data["sugestao"]) ||
        "";
      setAiDraft(sugestao || "Sem sugestão retornada.");
      setIsEditingDraft(false);
      setAiApplied(false);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAiError("A IA demorou para responder (tempo limite de 20s). Verifique se o serviço local (http://localhost:8000) está ativo e tente novamente.");
      } else {
        setAiError("Não foi possível gerar a sugestão com IA. Verifique se o serviço local (http://localhost:8000) está ativo.");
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
        <div>
          <span className="nutrition-eyebrow">Equipe sub-20</span>
          <h2 id="nutrition-roster-title">Selecione uma atleta</h2>
        </div>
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
                  view.consents.some(
                    (consent) => consent.athleteId === athlete.id && consent.cycle.nutrition,
                  )
                ) {
                  logAccess(
                    {
                      viewer: viewerStamp,
                      dataViewed: `Registro do ciclo de ${athlete.name}`,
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
        <div className="nutrition-history-empty">Nenhuma atleta disponível para acompanhamento.</div>
      )}
    </section>
  );

  if (tab === "hydration") {
    return (
      <>
        <PageHeading
          title="Hidratação e check-ins"
          description="Monitoramento hídrico e relatos nutricionais recentes por atleta."
        />
        {rosterSection}
        {selectedNutritionAthlete && athleteId ? (
          <>
            <section className="panel nutrition-athlete-summary">
              <span className="nutrition-athlete-avatar large">
                {selectedNutritionAthlete.initials}
              </span>
              <div>
                <span className="nutrition-eyebrow">Acompanhamento hídrico</span>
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
                  <div>
                    <span className="nutrition-eyebrow">Relato da atleta</span>
                    <h2 id="nutrition-hydration-checkins-title">Check-ins</h2>
                  </div>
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
                  <div>
                    <span className="nutrition-eyebrow">Prontuário</span>
                    <h2 id="hydration-only-title">Hidratação registrada</h2>
                  </div>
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
                          <time dateTime={log.date}>
                            {formatStoredDateTime(log.date)}
                          </time>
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
            />
            {cycleGranted ? (
              <section className="panel nutrition-cycle-note">
                <LockKeyhole size={17} />
                <p>
                  Dados do ciclo compartilhados voluntariamente por {selectedNutritionAthlete.name}.
                  Use somente como contexto da conversa nutricional.
                </p>
              </section>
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
        description="Acompanhe cada atleta individualmente e registre os acordos de cada encontro."
      />
      {rosterSection}
      {selectedNutritionAthlete && athleteId ? (
        <>
          <section className="panel nutrition-athlete-summary">
            <span className="nutrition-athlete-avatar large">
              {selectedNutritionAthlete.initials}
            </span>
            <div>
              <span className="nutrition-eyebrow">Prontuário nutricional</span>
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
                  <div>
                    <span className="nutrition-eyebrow">Consulta individual</span>
                    <h2>Registrar atendimento</h2>
                  </div>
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
                      <div>
                        <span className="nutrition-ai-eyebrow">IA nutricional</span>
                        <h3>Sugestões com IA</h3>
                        <p>Gere um rascunho personalizado para revisar antes de salvar.</p>
                      </div>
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

                    {aiError ? <p className="nutri-error" role="alert">{aiError}</p> : null}

                    {aiDraft ? (
                      <div className="nutrition-ai-draft">
                        <div className="nutrition-ai-draft-head">
                          <strong className="nutrition-ai-draft-title">Sugestão gerada (rascunho)</strong>
                          {isEditingDraft ? (
                            <span className="nutrition-ai-status is-editing">Editando</span>
                          ) : aiApplied ? (
                            <span className="nutrition-ai-status is-applied">Aplicado</span>
                          ) : (
                            <span className="nutrition-ai-status is-pending">Aguardando revisão</span>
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
                              if (!planTitle.trim()) setPlanTitle("Plano nutricional sugerido (IA)");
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
                          Sugestão gerada por IA — revisão obrigatória pela nutricionista antes de publicar.
                        </p>
                      </div>
                    ) : (
                      <p className="muted small">Nenhuma sugestão gerada ainda. Use o botão acima para criar um rascunho com base no check-in mais recente.</p>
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
                  <div>
                    <span className="nutrition-eyebrow nutrition-eyebrow-checkins">Relato da atleta</span>
                    <h2 id="nutrition-checkins-title">Check-ins</h2>
                  </div>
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
                                <strong className="nutrition-metric-pill">{check.energy}/5</strong>
                              </div>
                              <div className="nutrition-metric-bar" aria-hidden="true">
                                <span style={{ width: energyPct }} />
                              </div>
                            </div>
                            <div className={`nutrition-checkin-metric is-${recoveryTone}`}>
                              <div className="nutrition-checkin-metric-head">
                                <small>Recuperação</small>
                                <strong className="nutrition-metric-pill">{check.recovery}/5</strong>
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
                            <p className="health-checkin-cycle">Ciclo compartilhado: {check.cycle}</p>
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
                  <div>
                    <span className="nutrition-eyebrow">Prontuário</span>
                    <h2 id="hydration-history-title">Hidratação recente</h2>
                  </div>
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
                            <time dateTime={log.date}>
                              {formatStoredDateTime(log.date)}
                            </time>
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
              />
            </aside>
          </div>
          ) : (
            <section className="panel nutrition-history nutrition-history-tab" aria-labelledby="nutrition-plans-title">
              <div className="nutrition-section-heading">
                <div>
                  <span className="nutrition-eyebrow">Prontuário</span>
                  <h2 id="nutrition-plans-title">Atendimentos anteriores</h2>
                </div>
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
                              <span className="nutrition-plan-ai-badge">Sugestão da IA aplicada</span>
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
                            <span className="nutrition-plan-content-label">Sugestão da IA aplicada</span>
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
            <section className="panel nutrition-cycle-note">
              <LockKeyhole size={17} />
              <p>
                Dados do ciclo compartilhados voluntariamente por {selectedNutritionAthlete.name}.
                Use somente como contexto da conversa nutricional.
              </p>
            </section>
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
}: {
  athleteId: string;
  questions: NutritionQuestion[];
  adherence: NutritionAdherence[];
}) {
  const { replyNutritionQuestion } = useDemo();
  const [replies, setReplies] = useState<Record<string, string>>({});
  const adherenceLabels: Record<NutritionAdherence["window"], string> = {
    recovery: "Reposição pós-treino",
    "pre-training": "Refeição pré-treino",
    "post-training": "Refeição pós-treino",
  };

  return (
    <section className="panel nutrition-athlete-activity">
      <div className="nutrition-section-heading">
        <div>
          <span className="nutrition-eyebrow">Acompanhamento</span>
          <h2>Adesão e dúvidas da atleta</h2>
        </div>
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
              <time dateTime={question.date}>
                {formatStoredDateTime(question.date)}
              </time>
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
