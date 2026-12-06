import { useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BatteryFull,
  Check,
  CircleCheck,
  CircleAlert,
  ClipboardCheck,
  HeartPulse,
  History,
  Home,
  LockKeyhole,
  Moon,
  ShieldCheck,
  Signal,
  Sparkles,
  UserRound,
  Footprints,
  CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDemo } from "./store";
import { Header, Brand, CareNote, Footer, EvolutionChart, StatusBadge } from "./shared";
import { sleepLabel, selectForProfile } from "@/data/demo";
type Tab = "home" | "checkin" | "history" | "identity" | "privacy";
function Rating({
  label,
  value,
  onChange,
  low,
  high,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  low: string;
  high: string;
}) {
  return (
    <div>
      <span className="field-label">{label}</span>
      <div className="rating" role="group" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Button
            type="button"
            key={n}
            variant="outline"
            className={`rating-button ${value === n ? "selected" : ""}`}
            aria-label={`${label}: ${n}`}
            aria-pressed={value === n}
            onClick={() => onChange(n)}
          >
            {n}
          </Button>
        ))}
      </div>
      <div className="scale-ends">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  );
}
export function AthleteApp() {
  const { state, checkIn } = useDemo();
  const view = selectForProfile(state, "athlete");
  const [tab, setTab] = useState<Tab>("home");
  const [sent, setSent] = useState(false);
  const [energy, setEnergy] = useState(3);
  const [fatigue, setFatigue] = useState(4);
  const [recovery, setRecovery] = useState(2);
  const [hours, setHours] = useState("5");
  const [minutes, setMinutes] = useState("40");
  const [region, setRegion] = useState("");
  const [pain, setPain] = useState(0);
  const [cycle, setCycle] = useState("");
  const athlete = view.athletes[0];
  const checks = view.checkIns ?? [];
  const guidance = view.functional
    .filter((p) => p.athleteId === "camila")
    .slice()
    .reverse();
  if (!athlete) return null;
  const sleepAverage =
    checks.slice(-14).reduce((s, c) => s + c.sleep, 0) / Math.max(checks.slice(-14).length, 1);
  const nav = [
    { key: "home" as const, label: "Início", icon: Home },
    { key: "checkin" as const, label: "Check-in", icon: ClipboardCheck },
    { key: "history" as const, label: "Histórico", icon: History },
    { key: "identity" as const, label: "Identidade", icon: UserRound },
    { key: "privacy" as const, label: "Privacidade", icon: ShieldCheck },
  ];
  function openCheckIn() {
    setSent(false);
    setTab("checkin");
  }
  return (
    <>
      <Header profile="athlete" />
      <main className="athlete-stage">
        <div className="stage-label">
          <Footprints size={14} />
          Seu espaço de cuidado
        </div>
        <section className="phone" aria-label="Aplicativo da atleta">
          <div className="phone-statusbar">
            <span>9:41</span>
            <span className="phone-island" />
            <span className="flex items-center gap-1">
              <Signal />
              <BatteryFull />
            </span>
          </div>
          <div className="phone-toolbar">
            <Brand />
            <span className="avatar">CS</span>
          </div>
          <div className="phone-content" key={tab}>
            {tab === "home" && (
              <div className="fade-in">
                <div className="flex items-center justify-between">
                  <h1>
                    Olá, Camila<span className="text-primary">.</span>
                  </h1>
                  <span className="small-muted">06 dez</span>
                </div>
                <p className="intro-text">Como você está se sentindo hoje?</p>
                <div className="panel">
                  <div className="week-title">
                    <h2>Sua semana em campo</h2>
                    <CalendarDays size={17} className="text-muted-foreground" />
                  </div>
                  <div className="week-status">
                    {athlete.status === "Em acompanhamento" ? (
                      <HeartPulse className="text-data" />
                    ) : (
                      <CircleAlert />
                    )}
                    <div>
                      <strong>{athlete.status}</strong>
                      <p>
                        {athlete.status === "Em acompanhamento"
                          ? "Você está sendo acompanhada pela equipe."
                          : "Um pouco mais de cuidado com você."}
                      </p>
                    </div>
                  </div>
                  <div className="week-metrics">
                    <div>
                      <span className="flex items-center gap-1">
                        <Moon size={13} /> Sono médio
                      </span>
                      <strong>{sleepLabel(sleepAverage)}</strong>
                    </div>
                    <div>
                      <span className="flex items-center gap-1">
                        <Activity size={13} /> Carga semanal
                      </span>
                      <strong className="text-data">+{athlete.load - 100}%</strong>
                    </div>
                  </div>
                </div>
                <Button className="checkin-cta" size="lg" onClick={openCheckIn}>
                  <ClipboardCheck />
                  Fazer check-in de hoje
                  <ArrowRight className="ml-auto" />
                </Button>
                <h2 className="phone-section-title">
                  <HeartPulse />
                  Quem cuida de você
                </h2>
                {guidance.slice(0, 2).map((p) => (
                  <article className="panel" key={p.id}>
                    <div className="recommendation-person">
                      <span className="avatar">HD</span>
                      <div>
                        <strong>Dra. Helena Duarte</strong>
                        <span>Orientação da fisioterapia</span>
                      </div>
                      <CircleCheck size={17} className="ml-auto text-data" />
                    </div>
                    <p className="recommendation-text">{p.guidance}</p>
                    <time className="recommendation-date">{p.date}</time>
                  </article>
                ))}
                <CareNote className="phone-care-note" />
              </div>
            )}
            {tab === "checkin" &&
              (sent ? (
                <div className="checkin-success fade-in">
                  <span className="success-icon">
                    <Check />
                  </span>
                  <h1>Check-in registrado.</h1>
                  <p>
                    Obrigada por ouvir o seu corpo, Camila. Cada registro ajuda a cuidar da sua
                    trajetória.
                  </p>
                  <div className="panel text-left">
                    <div className="flex items-center gap-2 text-data">
                      <HeartPulse size={19} />
                      <strong className="text-base">Seu cuidado continua</strong>
                    </div>
                    <p className="mb-0 text-sm">
                      {state.alerts.some((a) => a.athleteId === "camila" && a.isNew)
                        ? "Os sinais registrados sugerem avaliação. Sua equipe de saúde recebeu um alerta de atenção."
                        : "Seu registro já está disponível para o acompanhamento da equipe de saúde."}
                    </p>
                  </div>
                  <Button size="lg" className="w-full" onClick={() => setTab("home")}>
                    Voltar ao início
                    <ArrowRight />
                  </Button>
                  <CareNote className="phone-care-note text-left" />
                </div>
              ) : (
                <div className="fade-in">
                  <Button
                    variant="quiet"
                    size="sm"
                    className="mb-4 -ml-3"
                    onClick={() => setTab("home")}
                  >
                    <ArrowLeft />
                    Voltar
                  </Button>
                  <h1>Seu check-in de hoje</h1>
                  <p className="intro-text">Um momento para ouvir o seu corpo.</p>
                  <form
                    className="phone-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      checkIn({
                        energy,
                        fatigue,
                        recovery,
                        sleep: Number(hours) + Number(minutes) / 60,
                        region: pain > 0 ? region : "",
                        pain: region ? pain : 0,
                        cycle,
                      });
                      setSent(true);
                    }}
                  >
                    <Rating
                      label="Como está sua disposição?"
                      value={energy}
                      onChange={setEnergy}
                      low="Muito baixa"
                      high="Muito boa"
                    />
                    <Rating
                      label="Quanto cansaço você sente?"
                      value={fatigue}
                      onChange={setFatigue}
                      low="Pouco cansaço"
                      high="Muito cansaço"
                    />
                    <Rating
                      label="Como está sua recuperação?"
                      value={recovery}
                      onChange={setRecovery}
                      low="Pouco recuperada"
                      high="Bem recuperada"
                    />
                    <div>
                      <label className="field-label" htmlFor="sleep-hours">
                        Quanto você dormiu?
                      </label>
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <div className="field">
                          <input
                            className="input"
                            id="sleep-hours"
                            type="number"
                            min="0"
                            max="24"
                            step="1"
                            required
                            value={hours}
                            onChange={(e) => setHours(e.target.value)}
                          />
                          <label className="small-muted" htmlFor="sleep-hours">
                            Horas
                          </label>
                        </div>
                        <div className="field">
                          <input
                            className="input"
                            id="sleep-minutes"
                            type="number"
                            min="0"
                            max="59"
                            step="1"
                            required
                            value={minutes}
                            onChange={(e) => setMinutes(e.target.value)}
                          />
                          <label className="small-muted" htmlFor="sleep-minutes">
                            Minutos
                          </label>
                        </div>
                      </div>
                    </div>
                    <div>
                      <span className="field-label">Dor ou desconforto?</span>
                      <div className="regions" role="group" aria-label="Região do desconforto">
                        {[
                          "Sem desconforto",
                          "coxa direita",
                          "coxa esquerda",
                          "joelho",
                          "tornozelo",
                          "quadril",
                          "outra",
                        ].map((r) => {
                          const value = r === "Sem desconforto" ? "" : r;
                          return (
                            <Button
                              key={r}
                              type="button"
                              variant="outline"
                              className={`region-chip ${region === value ? "selected" : ""}`}
                              aria-pressed={region === value}
                              onClick={() => {
                                setRegion(value);
                                setPain(value ? 4 : 0);
                              }}
                            >
                              {r}
                            </Button>
                          );
                        })}
                      </div>
                      {region && (
                        <>
                          <label htmlFor="pain" className="range-label">
                            <span>Intensidade do desconforto</span>
                            <strong>{pain}/10</strong>
                          </label>
                          <input
                            id="pain"
                            className="range"
                            type="range"
                            min="0"
                            max="10"
                            step="1"
                            value={pain}
                            onChange={(e) => setPain(Number(e.target.value))}
                          />
                          <div className="scale-ends">
                            <span>Sem dor</span>
                            <span>Muito intenso</span>
                          </div>
                        </>
                      )}
                    </div>
                    <div className="private-field">
                      <label htmlFor="cycle" className="field-label">
                        <LockKeyhole size={16} />
                        Sintomas do ciclo <span className="small-muted">· opcional</span>
                      </label>
                      <p>Só você vê. Nunca aparece para a comissão técnica.</p>
                      <select
                        id="cycle"
                        className="input"
                        value={cycle}
                        onChange={(e) => setCycle(e.target.value)}
                      >
                        <option value="">Prefiro não registrar</option>
                        <option>Sem sintomas</option>
                        <option>Cólicas</option>
                        <option>Sensibilidade</option>
                        <option>Outro sintoma</option>
                      </select>
                    </div>
                    <Button type="submit" size="lg" className="w-full">
                      <Check />
                      Enviar check-in
                    </Button>
                    <CareNote />
                  </form>
                </div>
              ))}
            {tab === "history" && (
              <div className="fade-in">
                <h1>Sua trajetória</h1>
                <p className="intro-text">Cada passo faz parte da sua história.</p>
                <div className="panel">
                  <h2 className="text-lg mb-4">Últimos 14 dias</h2>
                  <EvolutionChart checks={checks} />
                </div>
                <h2 className="phone-section-title">
                  <History />
                  Histórico de cuidado
                </h2>
                <div className="timeline">
                  {(view.providencias ?? [])
                    .slice()
                    .reverse()
                    .map((p) => (
                      <div className="timeline-item" key={p.id}>
                        <span className="timeline-icon">
                          <HeartPulse />
                        </span>
                        <div>
                          <strong>{p.action}</strong>
                          <p>{p.guidance}</p>
                          <time>{p.date}</time>
                        </div>
                      </div>
                    ))}
                  {(view.injuries ?? []).map((i) => (
                    <div className="timeline-item" key={i.id}>
                      <span className="timeline-icon">
                        <Activity />
                      </span>
                      <div>
                        <strong>{i.description}</strong>
                        <p>{i.treatment}</p>
                        <time>{i.date} · Tratada</time>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="private-field mt-6">
                  <div className="field-label">
                    <LockKeyhole size={16} />
                    Seus registros privados
                  </div>
                  <p>Último registro do ciclo: {checks.at(-1)?.cycle || "Não informado"}.</p>
                </div>
                <CareNote className="phone-care-note" />
              </div>
            )}
            {(tab === "identity" || tab === "privacy") && (
              <div className="mobile-coming fade-in">
                {tab === "identity" ? <UserRound /> : <LockKeyhole />}
                <h1>{tab === "identity" ? "Identidade" : "Privacidade"}</h1>
                <StatusBadge status="Em acompanhamento" />
                <h2 className="text-xl">Em breve</h2>
                <p>
                  {tab === "identity"
                    ? "Sua trajetória também é feita de quem você é."
                    : "Seus dados íntimos permanecem privados nesta demonstração."}
                </p>
                <Button variant="outline" onClick={() => setTab("home")}>
                  <ArrowLeft />
                  Voltar ao início
                </Button>
              </div>
            )}
          </div>
          <nav className="bottom-nav" aria-label="Navegação da atleta">
            {nav.map((n) => (
              <Button
                key={n.key}
                variant="ghost"
                className={`bottom-item ${tab === n.key ? "active" : ""}`}
                onClick={() => {
                  if (n.key === "checkin") openCheckIn();
                  else setTab(n.key);
                }}
                aria-current={tab === n.key ? "page" : undefined}
                title={
                  n.key === "privacy" || n.key === "identity" ? `${n.label} — Em breve` : n.label
                }
              >
                <n.icon />
                {n.label}
              </Button>
            ))}
          </nav>
        </section>
        <Footer />
      </main>
    </>
  );
}
