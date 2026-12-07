import { useState, type CSSProperties } from "react";
import {
  ArrowRight,
  Activity,
  Bell,
  Check,
  CircleCheck,
  ClipboardCheck,
  HeartPulse,
  LockKeyhole,
  Search,
  Users,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useDemo } from "./store";
import {
  Workspace,
  PageHeading,
  StatusBadge,
  statusConfig,
  EvolutionChart,
  CareNote,
} from "./shared";
import { selectForProfile, type Athlete, type Status } from "@/data/demo";
import { SquadParametersChart } from "./squad-chart";
const statuses: Status[] = ["Estável", "Atenção", "Em acompanhamento", "Avaliação necessária"];

function getLoadWidthPercent(load: number): number {
  return Math.max(0, Math.min(100, Math.round((load / 140) * 100)));
}

export function CoachWorkspace() {
  const { state, logAccess } = useDemo();
  const view = selectForProfile(state, "coach");
  const [tab, setTab] = useState("overview");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<Athlete | null>(null);
  const roster = view.athletes.filter((a) => filter === "all" || a.status === filter);
  const alertAthletes = view.athletes.filter(
    (a) => a.status === "Atenção" || a.status === "Avaliação necessária",
  );
  const current = view.athletes.find((a) => a.id === selected?.id);

  function openAthleteDetail(
    athlete: Pick<
      Athlete,
      "id" | "name" | "initials" | "number" | "position" | "status" | "availability" | "load"
    >,
  ) {
    const fullAthlete = view.athletes.find((item) => item.id === athlete.id);
    if (!fullAthlete) {
      throw new Error(`Atleta ${athlete.id} não encontrada na visão da comissão.`);
    }
    setSelected(fullAthlete);
    logAccess(
      {
        viewer: "Marcos Lima · Comissão técnica",
        dataViewed: `Status funcional, disponibilidade e recomendações de ${athlete.name}`,
        event: "viewed",
      },
      fullAthlete.id,
    );
  }

  function exportTeamSummary() {
    const rows = [
      [
        "Atleta",
        "Status",
        "Disponibilidade",
        "Carga relativa",
        "Orientação funcional",
        "Atualização",
      ],
      ...view.athletes.map((athlete) => [
        athlete.name,
        athlete.status,
        athlete.availability,
        `${athlete.load}%`,
        athlete.functional,
        athlete.updated,
      ]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tpm-resumo-funcional-elenco.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Workspace profile="coach" tab={tab} setTab={setTab} alertCount={alertAthletes.length}>
      <PageHeading
        title={tab === "overview" ? "Um time bem cuidado" : "Atenção ao elenco"}
        description={
          tab === "overview"
            ? "O panorama de hoje para planejar os próximos passos em campo."
            : "Orientações funcionais e próximos passos para a sua equipe."
        }
      />
      <div className="privacy-banner">
        <LockKeyhole />
        <span>Dados clínicos e íntimos não são exibidos para este perfil.</span>
        <ShieldIcon />
      </div>
      {tab === "overview" && (
        <>
          <div className="stat-grid">
            {statuses.map((status) => {
              const config = statusConfig[status];
              const count = view.athletes.filter((a) => a.status === status).length;
              return (
                <article
                  key={status}
                  className={`panel stat-card ${config.tone} ${status === "Avaliação necessária" ? "stat-eval" : ""}`}
                >
                  <div className="stat-top">
                    <span>{status}</span>
                    <div className={`stat-icon ${config.tone}`}>
                      <config.icon />
                    </div>
                  </div>
                  <div className="stat-bottom">
                    <strong className="stat-number">{String(count).padStart(2, "0")}</strong>
                    <span>{count === 1 ? "atleta" : "atletas"}</span>
                  </div>
                </article>
              );
            })}
          </div>
          <section className="panel impact-panel">
            <div>
              <span className="small-muted">Resumo de impacto · piloto</span>
              <h2>{view.athletes.length} atletas acompanhadas</h2>
              <p>
                {view.athletes.filter((athlete) => athlete.availability !== "Disponível").length}{" "}
                com planejamento adaptado ou em avaliação.
              </p>
            </div>
            <Button variant="outline" className="impact-export-btn" onClick={exportTeamSummary}>
              <Download /> Exportar resumo funcional
            </Button>
          </section>
          <SquadParametersChart
            athletes={roster.map(
              ({ id, name, initials, number, position, status, availability, load }) => ({
                id,
                name,
                initials,
                number,
                position,
                status,
                availability,
                load,
              }),
            )}
            totalAthletes={view.athletes.length}
            onSelectAthlete={openAthleteDetail}
          />
          <section className="panel table-panel">
            <div className="table-header">
              <div className="flex items-center gap-3">
                <Users size={20} />
                <h2>Seu elenco</h2>
                <span className="small-muted">
                  {view.athletes.length} {view.athletes.length === 1 ? "atleta" : "atletas"}
                </span>
              </div>
              <div className="search-control">
                <Search />
                <select
                  className="input min-w-48 text-sm"
                  aria-label="Filtrar por status"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option value="all">Todos os status</option>
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="table-wrap">
              <table className="roster">
                <thead>
                  <tr>
                    <th>ATLETA</th>
                    <th>STATUS</th>
                    <th>OLHAR FUNCIONAL</th>
                    <th>DISPONIBILIDADE</th>
                    <th>CARGA DA SEMANA</th>
                    <th>ATUALIZAÇÃO</th>
                    <th>
                      <span className="sr-only">Detalhes</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {roster.map((a) => {
                    const loadWidth = getLoadWidthPercent(a.load);
                    const loadClass =
                      a.load >= 110 ? "load-alert" : a.load >= 90 ? "load-moderate" : "load-ideal";
                    return (
                      <tr key={a.id}>
                        <td>
                          <div className="athlete-cell">
                            <span
                              className={`avatar ${
                                a.status === "Estável"
                                  ? "avatar-stable"
                                  : a.status === "Em acompanhamento"
                                    ? "avatar-follow"
                                    : "avatar-alert"
                              }`}
                            >
                              {a.initials}
                            </span>
                            <div>
                              <strong>{a.name}</strong>
                              <span>
                                #{a.number} · {a.position}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <StatusBadge
                            status={a.status}
                            onClick={() => openAthleteDetail(a)}
                            ariaLabel={`Status ${a.status} — abrir Um olhar para a atleta de ${a.name}`}
                          />
                        </td>
                        <td className="functional-cell">{a.functional}</td>
                        <td>
                          <span className="flex items-center gap-1.5 whitespace-nowrap">
                            {a.availability === "Disponível" ? (
                              <CircleCheck size={14} className="text-readiness" />
                            ) : a.availability === "Em avaliação" ? (
                              <ClipboardCheck size={14} className="text-primary" />
                            ) : (
                              <Activity size={14} className="text-data" />
                            )}
                            {a.availability}
                          </span>
                        </td>
                        <td className="load-cell">
                          <span className="font-medium">{a.load}%</span>
                          <div
                            className={`load-track ${loadClass}`}
                            role="progressbar"
                            aria-label={`Carga relativa de ${a.load}%`}
                            aria-valuenow={a.load}
                            aria-valuemin={0}
                            aria-valuemax={300}
                            style={{ "--load-width": `${loadWidth}%` } as CSSProperties}
                          >
                            <div />
                          </div>
                        </td>
                        <td className="small-muted whitespace-nowrap">{a.updated}</td>
                        <td>
                          <Button
                            variant="quiet"
                            size="icon"
                            aria-label={`Ver ${a.name}`}
                            onClick={() => openAthleteDetail(a)}
                          >
                            <ArrowRight />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {roster.length === 0 && (
                <div className="empty-state">
                  <Users />
                  <p>Nenhuma atleta com este status.</p>
                </div>
              )}
            </div>
            <div className="flex justify-between gap-3 border-t border-border px-6 py-4 text-xs text-muted-foreground">
              <span>
                {roster.length} de {view.athletes.length}{" "}
                {view.athletes.length === 1 ? "atleta" : "atletas"} · Base Sub-20
              </span>
              <span>Carga relativa à média de 4 semanas</span>
            </div>
          </section>
          <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
            <HeartPulse size={17} className="text-data" />
            Cuidar também é respeitar o ritmo de cada atleta.
          </div>
        </>
      )}
      {tab === "alerts" && (
        <>
          {alertAthletes.length === 0 ? (
            <div className="panel empty-state">
              <CircleCheck />
              <h2>Nenhum alerta novo.</h2>
              <p>As orientações de cuidado permanecem disponíveis no elenco.</p>
              <Button variant="outline" onClick={() => setTab("overview")}>
                Ver elenco
                <ArrowRight />
              </Button>
            </div>
          ) : (
            alertAthletes.map((person) => {
              const alert = view.alerts.find((a) => a.athleteId === person.id);
              const recommendation = view.functional
                .filter((p) => p.athleteId === person.id)
                .at(-1);
              const isResolved = alert?.resolved ?? false;
              return (
                <article className="panel alert-card" key={person.id}>
                  <div className="alert-card-head">
                    <div className="athlete-cell">
                      <span
                        className={`avatar ${
                          person.status === "Estável"
                            ? "avatar-stable"
                            : person.status === "Em acompanhamento"
                              ? "avatar-follow"
                              : "avatar-alert"
                        }`}
                      >
                        {person.initials}
                      </span>
                      <div>
                        <strong>{person.name}</strong>
                        <span>Planejamento e disponibilidade esportiva</span>
                      </div>
                    </div>
                    <StatusBadge
                      status={person.status}
                      onClick={() => openAthleteDetail(person)}
                      ariaLabel={`Status ${person.status} — abrir Um olhar para a atleta de ${person.name}`}
                    />
                  </div>
                  <h3>{isResolved ? "Cuidado em andamento" : "Atenção ao planejamento"}</h3>
                  <p>
                    {isResolved
                      ? "Encaminhada à fisioterapia, em andamento."
                      : "Aguardando orientação da equipe de saúde. Priorizar recuperação e revisar o planejamento."}
                  </p>
                  {isResolved && recommendation && (
                    <div className="guidance">
                      <p className="text-foreground">{recommendation.guidance}</p>
                      <time>{recommendation.date} · Orientação da fisioterapia</time>
                    </div>
                  )}
                  <div className="mt-5 flex justify-end">
                    <Button
                      variant="outline"
                      onClick={() => {
                        openAthleteDetail(person);
                      }}
                    >
                      Ver atleta
                      <ArrowRight />
                    </Button>
                  </div>
                </article>
              );
            })
          )}
        </>
      )}
      <Sheet
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <SheetContent className="detail-drawer">
          <SheetTitle>Um olhar para a atleta</SheetTitle>
          <SheetDescription>Disponibilidade, evolução e orientações funcionais.</SheetDescription>
          {current && (
            <>
              <div className="drawer-profile">
                <span className="avatar">{current.initials}</span>
                <div>
                  <h2 className="text-2xl mb-2">{current.name}</h2>
                  <StatusBadge status={current.status} />
                </div>
              </div>
              <section className="drawer-section">
                <h3>Disponibilidade esportiva</h3>
                <p className="flex items-center gap-2 text-base">
                  <Activity size={18} className="text-data" />
                  {current.availability}
                </p>
                <p className="small-muted mt-3">{current.functional}</p>
              </section>
              <section className="drawer-section">
                <h3>Carga e recuperação</h3>
                <EvolutionChart functional load={current.load} />
              </section>
              <section className="drawer-section">
                <h3>Orientações da equipe de saúde</h3>
                {view.functional
                  .filter((p) => p.athleteId === current.id)
                  .slice()
                  .reverse()
                  .map((p) => (
                    <div className="guidance" key={p.id}>
                      <p>{p.guidance}</p>
                      <time>
                        {p.date} · {p.authorName ?? "Dra. Helena Duarte"}
                        {p.authorSpecialty ? ` (${p.authorSpecialty})` : ""}
                      </time>
                    </div>
                  ))}
                {!view.functional.some((p) => p.athleteId === current.id) && (
                  <p className="text-sm text-muted-foreground">{current.functional}</p>
                )}
              </section>
              <div className="privacy-banner mt-7">
                <LockKeyhole />
                <span>Dados clínicos e íntimos não são exibidos para este perfil.</span>
              </div>
              <CareNote />
            </>
          )}
        </SheetContent>
      </Sheet>
    </Workspace>
  );
}
function ShieldIcon() {
  return <Check size={15} className="ml-auto shrink-0 text-readiness" />;
}
