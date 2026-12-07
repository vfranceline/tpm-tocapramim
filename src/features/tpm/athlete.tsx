import { useRef, useState, type CSSProperties } from "react";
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
  UserRound,
  Footprints,
  CalendarDays,
  Eye,
  EyeOff,
  Clock3,
  ClipboardList,
  Building2,
  ChevronRight,
  History as HistoryIcon,
  Watch,
  Smartphone,
  Info,
  CreditCard,
  RotateCcw,
  Share2,
  Download,
  BadgeCheck,
  Shield,
  QrCode,
  Droplets,
  Phone,
  Search,
  Stethoscope,
  Trash2,
  Utensils,
  BatteryCharging,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { useDemo } from "./store";
import { AccessibilityMenu } from "./accessibility";
import {
  Header,
  Brand,
  CareNote,
  Footer,
  EvolutionChart,
  CycleFatigueChart,
  StatusBadge,
} from "./shared";
import {
  FOOD_CATALOG,
  FOOD_MEAL_SLOTS,
  FOOD_PYRAMID_GROUP_ORDER,
  HORMONAL_FATIGUE_IMPACT_LABELS,
  sleepLabel,
  selectForProfile,
  type AccessLog,
  type Athlete,
  type ClubShareSections,
  type FoodMealSlot,
  type FoodWindow,
  type HormonalFatigueImpact,
  type HormonalFatigueSignal,
} from "@/data/demo";
import { WALLET_PDF_FOOTER_TEXT, generateWalletPdf, getWalletCardData } from "@/lib/wallet-pdf";
type Tab = "home" | "checkin" | "nutrition" | "history" | "identity" | "privacy" | "wallet";
type CheckInStep = 0 | 1 | 2;

const CHECKIN_STEPS: readonly { kicker: string; title: string }[] = [
  { kicker: "Energia e sono", title: "Como você acordou?" },
  { kicker: "Avaliação física", title: "Sinais do corpo" },
  { kicker: "Registro privado", title: "Ciclo menstrual (opcional)" },
];

type SleepValidation = {
  valid: boolean;
  error: string;
  hoursInvalid: boolean;
  minutesInvalid: boolean;
};

function validateSleep(hoursValue: string, minutesValue: string): SleepValidation {
  const hTrim = hoursValue.trim();
  const mTrim = minutesValue.trim();
  const hParsed = /^\d+$/.test(hTrim) ? Number(hTrim) : Number.NaN;
  const mParsed = /^\d+$/.test(mTrim) ? Number(mTrim) : Number.NaN;
  const hoursOutOfRange = !Number.isInteger(hParsed) || hParsed < 0 || hParsed > 24;
  const minutesOutOfRange = !Number.isInteger(mParsed) || mParsed < 0 || mParsed > 59;

  if (hoursOutOfRange && minutesOutOfRange) {
    return {
      valid: false,
      error: "Informe horas (0 a 24) e minutos (0 a 59) válidos.",
      hoursInvalid: true,
      minutesInvalid: true,
    };
  }
  if (hoursOutOfRange) {
    return {
      valid: false,
      error: "Informe um número inteiro de horas entre 0 e 24.",
      hoursInvalid: true,
      minutesInvalid: false,
    };
  }
  if (minutesOutOfRange) {
    return {
      valid: false,
      error: "Informe um número inteiro de minutos entre 0 e 59.",
      hoursInvalid: false,
      minutesInvalid: true,
    };
  }
  if (hParsed === 24 && mParsed !== 0) {
    return {
      valid: false,
      error: "Para 24 horas de sono, informe 0 minutos.",
      hoursInvalid: false,
      minutesInvalid: true,
    };
  }
  return { valid: true, error: "", hoursInvalid: false, minutesInvalid: false };
}

function ObservationDisclosure({
  id,
  topic,
  placeholder,
  value,
  open,
  onToggle,
  onChange,
}: {
  id: string;
  topic: string;
  placeholder: string;
  value: string;
  open: boolean;
  onToggle: () => void;
  onChange: (value: string) => void;
}) {
  return (
    <>
      <button
        type="button"
        className="checkin-observation-toggle"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
      >
        {open ? "Ocultar observação" : "+ Adicionar observação"}
        <span className="sr-only"> sobre {topic}</span>
      </button>
      {open && (
        <label className="checkin-observation" htmlFor={id}>
          <span>
            Observação (opcional)<span className="sr-only"> sobre {topic}</span>
          </span>
          <textarea
            id={id}
            className="input"
            rows={2}
            maxLength={280}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
          />
        </label>
      )}
    </>
  );
}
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
  const { state, activeAthleteId, setActiveAthleteId, checkIn } = useDemo();
  const view = selectForProfile(state, "athlete", activeAthleteId);
  const [tab, setTab] = useState<Tab>("home");
  const [sent, setSent] = useState(false);
  const [step, setStep] = useState<CheckInStep>(0);
  const [energy, setEnergy] = useState(3);
  const [fatigue, setFatigue] = useState(4);
  const [recovery, setRecovery] = useState(2);
  const [hours, setHours] = useState("5");
  const [minutes, setMinutes] = useState("40");
  const [sleepSource, setSleepSource] = useState("Health Connect");
  const [sleepSynced, setSleepSynced] = useState(false);
  const [sleepManualOpen, setSleepManualOpen] = useState(false);
  const [sleepError, setSleepError] = useState("");
  const [regions, setRegions] = useState<string[]>([]);
  const [pains, setPains] = useState<Record<string, number>>({});
  const [otherRegion, setOtherRegion] = useState("");
  const [energyObservation, setEnergyObservation] = useState("");
  const [fatigueObservation, setFatigueObservation] = useState("");
  const [recoveryObservation, setRecoveryObservation] = useState("");
  const [showEnergyObs, setShowEnergyObs] = useState(false);
  const [showFatigueObs, setShowFatigueObs] = useState(false);
  const [showRecoveryObs, setShowRecoveryObs] = useState(false);
  const [cyclePhase, setCyclePhase] = useState("");
  const [cycleSymptoms, setCycleSymptoms] = useState<string[]>([]);
  const [cycleIntensity, setCycleIntensity] = useState(4);
  const [cycleOther, setCycleOther] = useState("");
  const [hormonalFatigueImpact, setHormonalFatigueImpact] = useState<
    HormonalFatigueImpact | undefined
  >(undefined);
  const [privacyReturnTab, setPrivacyReturnTab] = useState<"home" | "history" | "identity">(
    "identity",
  );
  const [cycleDetailsHidden, setCycleDetailsHidden] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const phoneContentRef = useRef<HTMLDivElement | null>(null);
  const athlete = view.athletes[0];
  const athleteId = athlete?.id;
  const checks = view.checkIns ?? [];
  const activeHormonalSignal = view.hormonalFatigueSignals[0] ?? null;
  const guidance = view.functional.slice().reverse();
  if (!athlete) return null;
  const firstName = athlete.name.split(" ")[0] ?? athlete.name;
  const sleepAverage =
    checks.slice(-14).reduce((s, c) => s + c.sleep, 0) / Math.max(checks.slice(-14).length, 1);
  const sleepValidation = validateSleep(hours, minutes);
  const currentStepMeta = CHECKIN_STEPS[step] ?? CHECKIN_STEPS[0];
  const nav = [
    { key: "home" as const, label: "Início", icon: Home },
    { key: "checkin" as const, label: "Check-in", icon: ClipboardCheck },
    { key: "nutrition" as const, label: "Alimentação", icon: Utensils },
    { key: "history" as const, label: "Histórico", icon: History },
    { key: "identity" as const, label: "Identidade", icon: UserRound },
  ];
  function resetCheckInForm() {
    setStep(0);
    setEnergy(3);
    setFatigue(4);
    setRecovery(2);
    setHours("5");
    setMinutes("40");
    setSleepSource("Health Connect");
    setSleepSynced(false);
    setSleepManualOpen(false);
    setSleepError("");
    setRegions([]);
    setPains({});
    setOtherRegion("");
    setEnergyObservation("");
    setFatigueObservation("");
    setRecoveryObservation("");
    setShowEnergyObs(false);
    setShowFatigueObs(false);
    setShowRecoveryObs(false);
    setCyclePhase("");
    setCycleSymptoms([]);
    setCycleIntensity(4);
    setCycleOther("");
    setHormonalFatigueImpact(undefined);
  }
  function openPrivacyFrom(source: "home" | "history" | "identity") {
    setPrivacyReturnTab(source);
    setTab("privacy");
    setLiveAnnouncement("Aba Privacidade selecionada.");
  }
  function openCheckIn() {
    if (sent) resetCheckInForm();
    setSent(false);
    setTab("checkin");
  }
  function goToStep(nextStep: CheckInStep) {
    if (nextStep === 0) {
      if (energyObservation.trim()) setShowEnergyObs(true);
      if (fatigueObservation.trim()) setShowFatigueObs(true);
      if (recoveryObservation.trim()) setShowRecoveryObs(true);
    }
    setStep(nextStep);
    phoneContentRef.current?.scrollTo?.({ top: 0 });
  }
  function handleHoursChange(nextHours: string) {
    setHours(nextHours);
    if (sleepError) {
      setSleepError(validateSleep(nextHours, minutes).error);
    }
  }
  function handleMinutesChange(nextMinutes: string) {
    setMinutes(nextMinutes);
    if (sleepError) {
      setSleepError(validateSleep(hours, nextMinutes).error);
    }
  }
  function handleNextFromStep1() {
    if (!sleepValidation.valid) {
      setSleepManualOpen(true);
      setSleepError(sleepValidation.error);
      return;
    }
    setSleepError("");
    goToStep(1);
  }
  function submitCurrentCheckIn(includeCycle: boolean) {
    if (!athleteId) return;
    const savedRegions = regions.map((item) =>
      item === "outra" && otherRegion.trim() ? `outra: ${otherRegion.trim()}` : item,
    );
    const savedPains = Object.fromEntries(
      regions.map((item, index) => [savedRegions[index], pains[item] ?? 0]),
    );
    const trimmedCycleOther = cycleOther.trim();
    const cycleDetails = includeCycle
      ? [
          cyclePhase ? `Fase: ${cyclePhase}` : "",
          cycleSymptoms.length ? `Sintomas: ${cycleSymptoms.join(", ")}` : "",
          cycleSymptoms.length ? `Intensidade: ${cycleIntensity}/10` : "",
          hormonalFatigueImpact !== undefined
            ? `Impacto na fadiga: ${HORMONAL_FATIGUE_IMPACT_LABELS[hormonalFatigueImpact]}`
            : "",
          trimmedCycleOther ? `Outro: ${trimmedCycleOther}` : "",
        ]
          .filter(Boolean)
          .join(" · ")
      : "";
    checkIn({
      energy,
      fatigue,
      recovery,
      sleep: Number(hours) + Number(minutes) / 60,
      region: savedRegions[0] ?? "",
      pain: savedPains[savedRegions[0] ?? ""] ?? 0,
      regions: savedRegions,
      pains: savedPains,
      otherRegion: regions.includes("outra") ? otherRegion.trim() : "",
      energyObservation: energyObservation.trim(),
      fatigueObservation: fatigueObservation.trim(),
      recoveryObservation: recoveryObservation.trim(),
      sleepSource: sleepSynced ? sleepSource : "Informado pela atleta",
      ...(sleepSynced ? { sleepSyncedAt: new Date().toISOString() } : {}),
      cycle: cycleDetails,
      ...(includeCycle
        ? {
            ...(cyclePhase ? { cyclePhase } : {}),
            ...(cycleSymptoms.length ? { cycleSymptoms } : {}),
            ...(cycleSymptoms.length ? { cycleIntensity } : {}),
            ...(hormonalFatigueImpact !== undefined ? { hormonalFatigueImpact } : {}),
            ...(trimmedCycleOther ? { cycleOther: trimmedCycleOther } : {}),
          }
        : {
            cyclePhase: "",
            cycleSymptoms: [],
            cycleOther: "",
          }),
    });
    resetCheckInForm();
    setSent(true);
    setLiveAnnouncement("Check-in registrado com sucesso.");
    phoneContentRef.current?.scrollTo?.({ top: 0 });
  }
  function toggleRegion(region: string) {
    setRegions((selected) => {
      if (region === "sem") return [];
      if (selected.includes(region)) return selected.filter((item) => item !== region);
      return [...selected, region];
    });
    if (region !== "sem" && !regions.includes(region))
      setPains((current) => ({ ...current, [region]: 4 }));
  }
  function toggleCycleSymptom(symptom: string) {
    setCycleSymptoms((selected) =>
      selected.includes(symptom)
        ? selected.filter((item) => item !== symptom)
        : [...selected, symptom],
    );
  }
  return (
    <>
      <Header profile="athlete" />
      <main id="main-content" tabIndex={-1} className="athlete-stage" data-profile="athlete">
        <div className="stage-label flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <Footprints size={14} />
            Seu espaço de cuidado
          </span>
          <select
            className="input min-h-11 min-w-36 px-2 py-0 text-xs"
            aria-label="Selecionar atleta da demonstração"
            value={activeAthleteId}
            onChange={(e) => setActiveAthleteId(e.target.value)}
          >
            {state.athletes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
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
            <Brand
              onClick={() => {
                setTab("home");
                setLiveAnnouncement("Aba Início selecionada.");
              }}
              ariaLabel="Voltar ao início da atleta"
            />
            <div className="flex items-center gap-2">
              <AccessibilityMenu compact />
              <button
                type="button"
                className="avatar"
                aria-label={`Abrir perfil de ${athlete.name}`}
                aria-current={tab === "identity" ? "page" : undefined}
                onClick={() => {
                  setTab("identity");
                  setLiveAnnouncement("Aba Identidade selecionada.");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setTab("identity");
                    setLiveAnnouncement("Aba Identidade selecionada.");
                  }
                }}
              >
                {athlete.initials}
              </button>
            </div>
          </div>
          <div className="phone-content" key={tab} ref={phoneContentRef}>
            {tab === "home" && (
              <div className="fade-in">
                <div className="flex items-center justify-between">
                  <h1>
                    Olá, {firstName}
                    <span className="text-primary">.</span>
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
                      {athlete.status !== "Em acompanhamento" && (
                        <p>Um pouco mais de cuidado com você.</p>
                      )}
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
                {activeHormonalSignal && (
                  <HormonalFatigueCareCard
                    signal={activeHormonalSignal}
                    onOpenPrivacy={() => openPrivacyFrom("home")}
                  />
                )}
                <h2 className="phone-section-title">
                  <HeartPulse />
                  Quem cuida de você
                </h2>
                {guidance.slice(0, 2).map((p) => {
                  const authorName = p.authorName ?? "Dra. Helena Duarte";
                  const authorSpecialty = p.authorSpecialty ?? "Fisioterapia";
                  const authorInitials = authorName
                    .replace(/^Dra?\.\s*/i, "")
                    .split(" ")
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase() ?? "")
                    .join("");
                  return (
                    <article className="panel" key={p.id}>
                      <div className="recommendation-person">
                        <span className="avatar">{authorInitials || "HD"}</span>
                        <div>
                          <strong>{authorName}</strong>
                          <span>{authorSpecialty}</span>
                        </div>
                        <CircleCheck size={17} className="ml-auto text-data" />
                      </div>
                      <p className="recommendation-text">{p.guidance}</p>
                      <time className="recommendation-date">{p.date}</time>
                    </article>
                  );
                })}
                <CareNote className="phone-care-note" />
              </div>
            )}
            {tab === "checkin" &&
              (sent ? (
                <div className="checkin-success fade-in" role="status" aria-live="polite">
                  <span className="success-icon">
                    <Check />
                  </span>
                  <h1>Check-in registrado.</h1>
                  <p>Obrigada por se escutar, {firstName}. Seu registro ajuda a cuidar de você.</p>
                  <div className="panel text-left">
                    <div className="flex items-center gap-2 text-data">
                      <HeartPulse size={19} />
                      <strong className="text-base">Seu cuidado continua</strong>
                    </div>
                    <p className="mb-0 text-sm">
                      {view.alerts.some((a) => a.isNew)
                        ? "Sua equipe de saúde recebeu um alerta para acompanhar você de perto."
                        : "Sua equipe de saúde já pode ver seu registro."}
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
                  {step === 0 && (
                    <Button
                      type="button"
                      variant="quiet"
                      size="sm"
                      className="mb-3 -ml-3"
                      onClick={() => setTab("home")}
                    >
                      <ArrowLeft />
                      Voltar
                    </Button>
                  )}
                  <h1>Seu check-in de hoje</h1>
                  <div className="checkin-stepper">
                    <div className="checkin-stepper-top">
                      <span className="checkin-step-kicker">{currentStepMeta?.kicker}</span>
                      <span className="checkin-step-count">{step + 1}/3</span>
                    </div>
                    <h2 className="checkin-step-title">{currentStepMeta?.title}</h2>
                    <div
                      className="checkin-progress"
                      role="progressbar"
                      aria-label={`Etapa ${step + 1} de 3: ${currentStepMeta?.title ?? ""}`}
                      aria-valuemin={1}
                      aria-valuemax={3}
                      aria-valuenow={step + 1}
                    >
                      {CHECKIN_STEPS.map((item, index) => (
                        <span
                          key={item.title}
                          className={`checkin-progress-segment ${index <= step ? "active" : ""}`}
                        />
                      ))}
                    </div>
                  </div>
                  <form
                    className="phone-form"
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (step !== 2) return;
                      submitCurrentCheckIn(true);
                    }}
                  >
                    {step === 0 && (
                      <>
                        <div className="checkin-rating-group">
                          <Rating
                            label="Como está sua disposição?"
                            value={energy}
                            onChange={setEnergy}
                            low="Muito baixa"
                            high="Muito boa"
                          />
                          <ObservationDisclosure
                            id="energy-observation"
                            topic="disposição"
                            placeholder="Quer contar algo sobre sua disposição?"
                            value={energyObservation}
                            open={showEnergyObs}
                            onToggle={() => setShowEnergyObs((open) => !open)}
                            onChange={setEnergyObservation}
                          />
                        </div>
                        <div className="checkin-rating-group">
                          <Rating
                            label="Quanto cansaço você sente?"
                            value={fatigue}
                            onChange={setFatigue}
                            low="Pouco cansaço"
                            high="Muito cansaço"
                          />
                          <ObservationDisclosure
                            id="fatigue-observation"
                            topic="cansaço"
                            placeholder="Como o cansaço aparece para você?"
                            value={fatigueObservation}
                            open={showFatigueObs}
                            onToggle={() => setShowFatigueObs((open) => !open)}
                            onChange={setFatigueObservation}
                          />
                        </div>
                        <div className="checkin-rating-group">
                          <Rating
                            label="Como está sua recuperação?"
                            value={recovery}
                            onChange={setRecovery}
                            low="Pouco recuperada"
                            high="Bem recuperada"
                          />
                          <ObservationDisclosure
                            id="recovery-observation"
                            topic="recuperação"
                            placeholder="Quer registrar algo sobre sua recuperação?"
                            value={recoveryObservation}
                            open={showRecoveryObs}
                            onToggle={() => setShowRecoveryObs((open) => !open)}
                            onChange={setRecoveryObservation}
                          />
                        </div>
                        <div>
                          <span className="field-label">Sono registrado pelo relógio</span>
                          <div
                            className="sleep-sources"
                            role="group"
                            aria-label="Sistema de saúde do relógio"
                          >
                            {[
                              { name: "Health Connect", icon: Smartphone },
                              { name: "Apple Saúde", icon: HeartPulse },
                            ].map((source) => (
                              <Button
                                key={source.name}
                                type="button"
                                variant="outline"
                                className={`sleep-source ${sleepSource === source.name ? "selected" : ""}`}
                                aria-pressed={sleepSource === source.name}
                                onClick={() => {
                                  setSleepSource(source.name);
                                  setSleepSynced(false);
                                }}
                              >
                                <source.icon />
                                {source.name}
                              </Button>
                            ))}
                          </div>
                          <div className="sleep-reading">
                            <div className="sleep-reading-value">
                              <Watch />
                              <strong>
                                {hours.trim() || "0"}h{(minutes.trim() || "0").padStart(2, "0")}
                              </strong>
                            </div>
                            <Button
                              type="button"
                              variant={sleepSynced ? "outline" : "default"}
                              onClick={() => {
                                setHours("5");
                                setMinutes("40");
                                setSleepSynced(true);
                                setSleepManualOpen(false);
                                setSleepError("");
                              }}
                            >
                              {sleepSynced ? <CircleCheck /> : <Clock3 />}
                              {sleepSynced ? "Sincronizado agora" : "Sincronizar sono"}
                            </Button>
                          </div>
                          <p className="sleep-demo-note">
                            <Info />
                            Dados fictícios de demonstração (sem conexão real com o relógio).
                          </p>
                          {!sleepSynced && (
                            <details className="sleep-manual" open={sleepManualOpen}>
                              <summary
                                onClick={(event) => {
                                  event.preventDefault();
                                  setSleepManualOpen((open) => !open);
                                }}
                              >
                                Informar sono manualmente
                              </summary>
                              <div className="mt-3 grid grid-cols-2 gap-3">
                                <label className="field" htmlFor="sleep-hours">
                                  <span className="small-muted">Horas</span>
                                  <input
                                    id="sleep-hours"
                                    className="input"
                                    type="number"
                                    min="0"
                                    max="24"
                                    step="1"
                                    required
                                    value={hours}
                                    aria-invalid={
                                      sleepError && sleepValidation.hoursInvalid ? true : undefined
                                    }
                                    aria-describedby={sleepError ? "sleep-error" : undefined}
                                    onChange={(event) => handleHoursChange(event.target.value)}
                                  />
                                </label>
                                <label className="field" htmlFor="sleep-minutes">
                                  <span className="small-muted">Minutos</span>
                                  <input
                                    id="sleep-minutes"
                                    className="input"
                                    type="number"
                                    min="0"
                                    max="59"
                                    step="1"
                                    required
                                    value={minutes}
                                    aria-invalid={
                                      sleepError && sleepValidation.minutesInvalid
                                        ? true
                                        : undefined
                                    }
                                    aria-describedby={sleepError ? "sleep-error" : undefined}
                                    onChange={(event) => handleMinutesChange(event.target.value)}
                                  />
                                </label>
                              </div>
                              {sleepError && (
                                <p id="sleep-error" className="field-error" role="alert">
                                  <CircleAlert size={14} />
                                  <span>{sleepError}</span>
                                </p>
                              )}
                            </details>
                          )}
                        </div>
                        <Button
                          type="button"
                          size="lg"
                          className="w-full"
                          onClick={handleNextFromStep1}
                        >
                          Continuar
                          <ArrowRight />
                        </Button>
                      </>
                    )}
                    {step === 1 && (
                      <>
                        <div>
                          <span className="field-label">
                            Alguma dor ou desconforto? Marque onde sentir
                          </span>
                          <div className="regions" role="group" aria-label="Região do desconforto">
                            {[
                              "sem",
                              "coxa direita",
                              "coxa esquerda",
                              "joelho",
                              "tornozelo",
                              "quadril",
                              "outra",
                            ].map((r) => {
                              const label = r === "sem" ? "Sem desconforto" : r;
                              const selected =
                                r === "sem" ? regions.length === 0 : regions.includes(r);
                              return (
                                <Button
                                  key={r}
                                  type="button"
                                  variant="outline"
                                  className={`region-chip ${selected ? "selected" : ""}`}
                                  aria-pressed={selected}
                                  onClick={() => toggleRegion(r)}
                                >
                                  {label}
                                </Button>
                              );
                            })}
                          </div>
                          {regions.map((selectedRegion) => (
                            <div className="region-intensity" key={selectedRegion}>
                              <label htmlFor={`pain-${selectedRegion}`} className="range-label">
                                <span>
                                  Intensidade ·{" "}
                                  {selectedRegion === "outra"
                                    ? otherRegion || "outra região"
                                    : selectedRegion}
                                </span>
                                <strong>{pains[selectedRegion] ?? 4}/10</strong>
                              </label>
                              <input
                                id={`pain-${selectedRegion}`}
                                className="range"
                                type="range"
                                min="0"
                                max="10"
                                step="1"
                                value={pains[selectedRegion] ?? 4}
                                onChange={(event) =>
                                  setPains((current) => ({
                                    ...current,
                                    [selectedRegion]: Number(event.target.value),
                                  }))
                                }
                              />
                            </div>
                          ))}
                          {regions.includes("outra") && (
                            <label className="field mt-3">
                              <span className="field-label">Especifique a região</span>
                              <input
                                className="input"
                                maxLength={80}
                                value={otherRegion}
                                onChange={(event) => setOtherRegion(event.target.value)}
                                placeholder="Ex.: panturrilha esquerda"
                              />
                            </label>
                          )}
                        </div>
                        <div className="checkin-step-actions">
                          <Button type="button" variant="outline" onClick={() => goToStep(0)}>
                            <ArrowLeft />
                            Voltar
                          </Button>
                          <Button type="button" size="lg" onClick={() => goToStep(2)}>
                            Continuar
                            <ArrowRight />
                          </Button>
                        </div>
                      </>
                    )}
                    {step === 2 && (
                      <>
                        <div className="private-field">
                          <p className="flex items-center gap-2">
                            <LockKeyhole size={16} aria-hidden="true" />
                            <span>Só você vê. Você escolhe com quem compartilhar.</span>
                          </p>
                          <div className="field">
                            <label htmlFor="cycle-phase" className="field-label">
                              Fase do ciclo
                            </label>
                            <select
                              id="cycle-phase"
                              className="input"
                              value={cyclePhase}
                              onChange={(event) => setCyclePhase(event.target.value)}
                            >
                              <option value="">Prefiro não informar</option>
                              <option value="Menstrual">Menstrual</option>
                              <option value="Folicular">Folicular</option>
                              <option value="Ovulatória">Ovulatória</option>
                              <option value="Lútea">Lútea</option>
                              <option value="Não sei / prefiro não informar">
                                Não sei / prefiro não informar
                              </option>
                            </select>
                          </div>
                          <fieldset className="cycle-symptoms">
                            <legend>Sintomas</legend>
                            {[
                              "Cólicas",
                              "Dor de cabeça",
                              "Cansaço",
                              "Inchaço",
                              "Alteração de humor",
                              "Sensibilidade mamária",
                              "Outro",
                            ].map((symptom) => (
                              <label className="cycle-symptom-option" key={symptom}>
                                <input
                                  type="checkbox"
                                  checked={cycleSymptoms.includes(symptom)}
                                  onChange={() => toggleCycleSymptom(symptom)}
                                />
                                {symptom}
                              </label>
                            ))}
                          </fieldset>
                          {cycleSymptoms.length > 0 && (
                            <div className="region-intensity">
                              <label htmlFor="cycle-intensity" className="range-label">
                                <span>Intensidade dos sintomas</span>
                                <strong>{cycleIntensity}/10</strong>
                              </label>
                              <input
                                id="cycle-intensity"
                                className="range"
                                type="range"
                                min="0"
                                max="10"
                                step="1"
                                value={cycleIntensity}
                                onChange={(event) => setCycleIntensity(Number(event.target.value))}
                              />
                            </div>
                          )}
                          {cycleSymptoms.includes("Outro") && (
                            <label className="field">
                              <span className="field-label">Especifique o sintoma</span>
                              <input
                                className="input"
                                maxLength={120}
                                value={cycleOther}
                                onChange={(event) => setCycleOther(event.target.value)}
                                placeholder="Se quiser, descreva o sintoma"
                              />
                            </label>
                          )}
                          <div className="hormonal-impact-group">
                            <span id="hormonal-impact-label" className="field-label">
                              Impacto do ciclo na fadiga/disposição (opcional)
                            </span>
                            <p className="hormonal-impact-hint">
                              Se preferir, deixe sem seleção ou pule esta etapa.
                            </p>
                            <div
                              className="hormonal-impact-options"
                              role="group"
                              aria-labelledby="hormonal-impact-label"
                            >
                              {([0, 1, 2, 3] as const).map((level) => {
                                const label = HORMONAL_FATIGUE_IMPACT_LABELS[level];
                                const selected = hormonalFatigueImpact === level;
                                return (
                                  <Button
                                    key={level}
                                    type="button"
                                    variant="outline"
                                    className={`hormonal-impact-button ${selected ? "selected" : ""}`}
                                    aria-pressed={selected}
                                    onClick={() => {
                                      const next = selected ? undefined : level;
                                      setHormonalFatigueImpact(next);
                                      setLiveAnnouncement(
                                        next !== undefined
                                          ? `Impacto do ciclo na fadiga: ${label}.`
                                          : "Seleção de impacto do ciclo removida.",
                                      );
                                    }}
                                  >
                                    {label}
                                  </Button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                        <div className="checkin-final-actions">
                          <Button type="submit" size="lg" className="w-full">
                            <Check />
                            Enviar check-in
                          </Button>
                          <div className="checkin-final-secondary">
                            <Button type="button" variant="outline" onClick={() => goToStep(1)}>
                              <ArrowLeft />
                              Voltar
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => submitCurrentCheckIn(false)}
                            >
                              Pular e enviar check-in
                            </Button>
                          </div>
                        </div>
                      </>
                    )}
                    <CareNote />
                  </form>
                </div>
              ))}
            {tab === "nutrition" && <NutritionTab />}
            {tab === "history" && (
              <div className="fade-in">
                <h1>Sua trajetória</h1>
                <div className="panel">
                  <h2 className="text-lg mb-4">Últimos 14 dias</h2>
                  <EvolutionChart checks={checks} />
                </div>
                <CycleFatigueChart
                  checks={checks}
                  hidden={cycleDetailsHidden}
                  onToggleHidden={(nextHidden) => {
                    setCycleDetailsHidden(nextHidden);
                    setLiveAnnouncement(
                      nextHidden
                        ? "Dados do ciclo ocultos na tela."
                        : "Dados do ciclo visíveis na tela.",
                    );
                  }}
                  onOpenCheckIn={openCheckIn}
                />
                <h2 className="phone-section-title">
                  <History />
                  Histórico de cuidado
                </h2>
                <div className="timeline">
                  {(view.clinicalRecords ?? [])
                    .slice()
                    .reverse()
                    .map((record) => (
                      <div className="timeline-item" key={record.id}>
                        <span className="timeline-icon">
                          <ClipboardList />
                        </span>
                        <div>
                          <strong>{record.title}</strong>
                          <p>
                            {record.kind}
                            {record.region ? ` · ${record.region}` : ""}
                          </p>
                          <p>{record.details}</p>
                          {record.treatment && <p>{record.treatment}</p>}
                          <time>{record.date} · Equipe de saúde</time>
                        </div>
                      </div>
                    ))}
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
                  <p>
                    Último registro do ciclo:{" "}
                    {cycleDetailsHidden
                      ? "oculto na tela"
                      : checks.at(-1)?.cycle || "Não informado"}
                    .
                  </p>
                </div>
                {activeHormonalSignal && (
                  <HormonalFatigueCareCard
                    signal={activeHormonalSignal}
                    onOpenPrivacy={() => openPrivacyFrom("history")}
                  />
                )}
                <CareNote className="phone-care-note" />
              </div>
            )}
            {tab === "identity" && (
              <IdentityTab
                onOpenWallet={() => setTab("wallet")}
                onOpenPrivacy={() => openPrivacyFrom("identity")}
              />
            )}
            {tab === "privacy" && (
              <PrivacyTab
                onBack={() => setTab(privacyReturnTab)}
                backLabel={
                  privacyReturnTab === "home"
                    ? "Voltar ao início"
                    : privacyReturnTab === "history"
                      ? "Voltar ao histórico"
                      : "Voltar à identidade"
                }
              />
            )}
            {tab === "wallet" && <WalletTab onBack={() => setTab("identity")} />}
          </div>
          <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {liveAnnouncement}
          </p>
          <nav className="bottom-nav" aria-label="Navegação da atleta">
            {nav.map((n) => (
              <Button
                key={n.key}
                variant="ghost"
                className={`bottom-item ${
                  tab === n.key || (tab === "privacy" && n.key === "identity") ? "active" : ""
                }`}
                onClick={() => {
                  if (n.key === "checkin") openCheckIn();
                  else setTab(n.key);
                  setLiveAnnouncement(`Aba ${n.label} selecionada.`);
                }}
                aria-current={
                  tab === n.key || (tab === "privacy" && n.key === "identity") ? "page" : undefined
                }
                aria-label={n.label}
                title={n.label}
              >
                <n.icon aria-hidden="true" />
                <span className="sr-only">{n.label}</span>
              </Button>
            ))}
          </nav>
        </section>
        <Footer />
      </main>
    </>
  );
}

const CYCLE_NUTRITION_GUIDANCE: Record<
  "Menstrual" | "Folicular" | "Ovulatória" | "Lútea",
  { title: string; tip: string }
> = {
  Menstrual: {
    title: "Fase menstrual",
    tip: "Priorize ferro (feijões, folhas escuras, carnes) com vitamina C, magnésio e água para mais conforto e energia.",
  },
  Folicular: {
    title: "Fase folicular",
    tip: "Mantenha carboidratos variados e proteínas ao longo do dia para sustentar treinos mais intensos.",
  },
  Ovulatória: {
    title: "Fase ovulatória",
    tip: "Capriche na água antes e depois do treino e em refeições completas de recuperação.",
  },
  Lútea: {
    title: "Fase lútea",
    tip: "Prefira carboidratos complexos, fibras suaves e magnésio para conforto digestivo e energia estável.",
  },
};

const DAILY_HYDRATION_GOAL_ML = 2500;
const FOOD_WINDOW_LABELS: Record<FoodWindow, string> = {
  "pre-training": "Pré-treino",
  "post-training": "Pós-treino",
  daily: "Refeições",
};

function getCycleNutritionGuidance(cyclePhase?: string, cycleLabel?: string) {
  const normalized = `${cyclePhase ?? ""} ${cycleLabel ?? ""}`.toLowerCase();
  if (normalized.includes("menstrual")) return CYCLE_NUTRITION_GUIDANCE["Menstrual"];
  if (normalized.includes("folicular")) return CYCLE_NUTRITION_GUIDANCE["Folicular"];
  if (normalized.includes("ovulat")) return CYCLE_NUTRITION_GUIDANCE["Ovulatória"];
  if (normalized.includes("lútea") || normalized.includes("lutea"))
    return CYCLE_NUTRITION_GUIDANCE["Lútea"];
  return {
    title: "Escuta do corpo ao longo do ciclo",
    tip: "Se quiser, registre a fase do ciclo no check-in para receber dicas alinhadas ao seu momento.",
  };
}

export function NutritionTab() {
  const {
    state,
    activeAthleteId,
    logAthleteHydration,
    toggleMealAdherence,
    toggleAthleteFood,
    updateAthleteFoodQuantity,
    sendNutritionQuestion,
  } = useDemo();
  const [nutritionQuestion, setNutritionQuestion] = useState("");
  const [questionAnnouncement, setQuestionAnnouncement] = useState("");
  const [foodWindow, setFoodWindow] = useState<FoodWindow>("pre-training");
  const [dailyMealSlot, setDailyMealSlot] = useState<FoodMealSlot>("breakfast");
  const [foodSearch, setFoodSearch] = useState("");
  const [foodAnnouncement, setFoodAnnouncement] = useState("");
  const view = selectForProfile(state, "athlete", activeAthleteId);
  const athlete = view.athletes[0];
  if (!athlete) return null;

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayFoodLogs = view.foodLogs.filter((log) => log.date === todayKey);
  const selectedFoodItems = todayFoodLogs
    .filter(
      (log) =>
        log.window === foodWindow && (foodWindow !== "daily" || log.mealSlot === dailyMealSlot),
    )
    .flatMap((log) => log.items);
  const selectedFoodIds = new Set(selectedFoodItems.map((item) => item.foodId));
  const normalizedFoodSearch = foodSearch.trim().toLocaleLowerCase("pt-BR");
  const visibleFoods = FOOD_CATALOG.filter(
    (food) =>
      (food.window === foodWindow || food.additionalWindows?.includes(foodWindow)) &&
      (!normalizedFoodSearch ||
        `${food.name} ${food.group}`.toLocaleLowerCase("pt-BR").includes(normalizedFoodSearch)),
  );
  const visibleFoodGroups = FOOD_PYRAMID_GROUP_ORDER.filter((group) =>
    visibleFoods.some((food) => food.group === group),
  );
  const todayFoodSummary = todayFoodLogs
    .filter((log) => log.window === foodWindow)
    .flatMap((log) => [
      ...log.items.map((item) => {
        const catalogFood = FOOD_CATALOG.find((food) => food.id === item.foodId);
        const foodName = catalogFood?.name ?? item.foodId;
        const unit = catalogFood?.unit ?? item.unit ?? "porção";
        const mealLabel = FOOD_MEAL_SLOTS.find((slot) => slot.id === log.mealSlot)?.label;
        return {
          id: `${log.id}-${item.foodId}`,
          name: `${mealLabel ? `${mealLabel}: ` : ""}${item.quantity ? `${foodName} · ${item.quantity} ${unit}` : foodName}`,
        };
      }),
      ...(log.customItem ? [{ id: `${log.id}-custom`, name: log.customItem }] : []),
    ]);
  const latestHydrationLog = view.hydrationLogs.at(-1);
  const todayHydrationLogs = view.hydrationLogs.filter((log) => log.date.slice(0, 10) === todayKey);
  const latestCheckInHydration = [...view.checkIns]
    .reverse()
    .find((item) => typeof item.hydrationMl === "number" && item.hydrationMl > 0)?.hydrationMl;
  const dayKey = todayHydrationLogs.length
    ? todayKey
    : (latestHydrationLog?.date.slice(0, 10) ?? null);
  const loggedHydrationMl = dayKey
    ? view.hydrationLogs
        .filter((log) => log.date.slice(0, 10) === dayKey)
        .reduce((sum, log) => sum + log.amountMl + (log.baselineMl ?? 0), 0)
    : 0;
  const hydrationMl = loggedHydrationMl > 0 ? loggedHydrationMl : (latestCheckInHydration ?? 1800);
  const hydrationLiters = (Math.round(hydrationMl / 100) / 10).toFixed(1);
  const hydrationGoalLiters = (DAILY_HYDRATION_GOAL_ML / 1000).toFixed(1);
  const hydrationPercent = Math.min(100, Math.round((hydrationMl / DAILY_HYDRATION_GOAL_ML) * 100));
  const recoveryAdherence = view.nutritionAdherence.find(
    (item) =>
      item.date === todayKey && item.window === "recovery" && item.athleteId === activeAthleteId,
  );
  const nutritionQuestions = [...view.nutritionQuestions].reverse();

  const highLoadWeek = athlete.load >= 115;
  const weeklyFocusTitle = highLoadWeek
    ? "Semana de carga alta · prioridade em reposição"
    : "Ritmo equilibrado · foco em energia constante";
  const weeklyFocusNote = highLoadWeek
    ? "Treinos mais intensos pedem reposição caprichada para proteger sua recuperação."
    : "Refeições regulares ao longo do dia ajudam a manter sua disposição.";

  const latestCycleCheckIn = [...view.checkIns]
    .reverse()
    .find((item) => item.cyclePhase || item.cycle);
  const cycleGuidance = getCycleNutritionGuidance(
    latestCycleCheckIn?.cyclePhase,
    latestCycleCheckIn?.cycle,
  );

  const plans = [...(view.nutritionPlans ?? [])].reverse();

  return (
    <div className="fade-in athlete-nutrition">
      <div className="athlete-nutrition-header">
        <h1>Sua energia em campo</h1>
        <p className="intro-text">Nutrir o corpo é cuidar da sua força, sem pressões.</p>
      </div>

      <section
        className="panel athlete-nutrition-energy-card"
        aria-label="Resumo de energia e hidratação"
      >
        <div className="athlete-nutrition-hydration-row">
          <div className="athlete-nutrition-hydration-label">
            <Droplets size={17} className="text-data" />
            <span>Hidratação do dia</span>
          </div>
          <strong
            className="athlete-nutrition-hydration-value"
            aria-live="polite"
            aria-atomic="true"
          >
            {hydrationLiters}L / {hydrationGoalLiters}L
          </strong>
        </div>
        <div
          className="athlete-nutrition-hydration-track"
          role="progressbar"
          aria-label={`Hidratação: ${hydrationLiters}L de ${hydrationGoalLiters}L`}
          aria-valuenow={hydrationPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="athlete-nutrition-hydration-fill"
            style={{ "--hydration-width": `${hydrationPercent}%` } as CSSProperties}
          />
        </div>
        <div className="flex flex-wrap gap-2 mt-3" aria-label="Registrar hidratação">
          {[250, 500].map((amountMl) => (
            <Button
              key={amountMl}
              type="button"
              variant="outline"
              className="min-h-[44px] min-w-[44px]"
              onClick={() =>
                logAthleteHydration(
                  amountMl,
                  activeAthleteId,
                  todayHydrationLogs.length > 0 ? 0 : hydrationMl,
                )
              }
            >
              +{amountMl}ml
            </Button>
          ))}
        </div>
        <div className="athlete-nutrition-focus">
          <div className="athlete-nutrition-focus-badge">
            <BatteryCharging size={16} />
            <strong>{weeklyFocusTitle}</strong>
          </div>
          <p>{weeklyFocusNote}</p>
        </div>
      </section>

      <section
        className="panel athlete-nutrition-recovery"
        aria-labelledby="nutrition-recovery-title"
      >
        <div className="athlete-nutrition-recovery-copy">
          <span className="athlete-nutrition-recovery-icon" aria-hidden="true">
            <HeartPulse size={18} />
          </span>
          <div>
            <h2 id="nutrition-recovery-title">Recuperação</h2>
            <p>Pequenos combinados ajudam a cuidar da sua energia, no seu ritmo.</p>
          </div>
        </div>
        <Button
          type="button"
          variant={recoveryAdherence?.completed ? "default" : "outline"}
          className="min-h-[48px] athlete-nutrition-recovery-action"
          aria-pressed={recoveryAdherence?.completed ?? false}
          onClick={() => toggleMealAdherence("recovery", activeAthleteId)}
        >
          {recoveryAdherence?.completed
            ? "Reposição pós-treino registrada"
            : "Fiz minha reposição pós-treino"}
        </Button>
      </section>

      <section
        className="panel athlete-nutrition-food-log"
        aria-labelledby="nutrition-food-log-title"
      >
        <div className="athlete-nutrition-food-heading">
          <span className="athlete-nutrition-food-heading-icon" aria-hidden="true">
            <Utensils size={18} />
          </span>
          <div>
            <span className="athlete-nutrition-eyebrow">Seu registro alimentar</span>
            <h2 id="nutrition-food-log-title">O que você comeu hoje?</h2>
            <p>Registre o que fez parte do seu dia, sem certo ou errado.</p>
          </div>
        </div>
        <div className="athlete-nutrition-food-summary">
          <div className="athlete-nutrition-food-summary-heading">
            <CircleCheck size={17} aria-hidden="true" />
            <strong>Seu registro de hoje</strong>
          </div>
          <div className="athlete-nutrition-food-windows" aria-label="Período da alimentação">
            {(Object.keys(FOOD_WINDOW_LABELS) as FoodWindow[]).map((window) => (
              <Button
                key={window}
                type="button"
                variant={foodWindow === window ? "default" : "outline"}
                className="min-h-[44px] athlete-nutrition-food-window"
                aria-pressed={foodWindow === window}
                onClick={() => setFoodWindow(window)}
              >
                {FOOD_WINDOW_LABELS[window]}
              </Button>
            ))}
          </div>
          {todayFoodSummary.length ? (
            <ul className="athlete-nutrition-food-summary-list">
              {todayFoodSummary.map((food) => (
                <li key={food.id}>{food.name}</li>
              ))}
            </ul>
          ) : (
            <p>Nenhum alimento registrado nesta janela ainda.</p>
          )}
        </div>
        {foodWindow === "daily" && (
          <div className="athlete-nutrition-food-meals" role="group" aria-label="Refeição do dia">
            <span>Qual refeição?</span>
            <div>
              {FOOD_MEAL_SLOTS.map((meal) => (
                <Button
                  key={meal.id}
                  type="button"
                  variant={dailyMealSlot === meal.id ? "default" : "outline"}
                  className="min-h-[44px] athlete-nutrition-food-meal"
                  aria-pressed={dailyMealSlot === meal.id}
                  onClick={() => setDailyMealSlot(meal.id)}
                >
                  {meal.label}
                </Button>
              ))}
            </div>
          </div>
        )}
        <label className="athlete-nutrition-food-search" htmlFor="nutrition-food-search">
          <span>Buscar alimento</span>
          <span className="athlete-nutrition-food-search-control">
            <Search size={17} aria-hidden="true" />
            <input
              id="nutrition-food-search"
              className="input"
              type="search"
              value={foodSearch}
              onChange={(event) => setFoodSearch(event.target.value)}
              placeholder="Ex.: fruta, pão, iogurte"
            />
          </span>
        </label>
        <div className="athlete-nutrition-food-options" aria-label="Alimentos disponíveis">
          {visibleFoodGroups.length ? (
            visibleFoodGroups.map((group) => (
              <div className="athlete-nutrition-food-group" key={group}>
                <h3>{group}</h3>
                {visibleFoods
                  .filter((food) => food.group === group)
                  .map((food) => {
                    const isSelected = selectedFoodIds.has(food.id);
                    return (
                      <Button
                        key={food.id}
                        type="button"
                        variant={isSelected ? "default" : "outline"}
                        className="min-h-[44px] athlete-nutrition-food-chip"
                        aria-pressed={isSelected}
                        onClick={() => {
                          toggleAthleteFood(
                            foodWindow,
                            food.id,
                            activeAthleteId,
                            foodWindow === "daily" ? dailyMealSlot : undefined,
                          );
                          setFoodAnnouncement(
                            `${food.name} ${isSelected ? "removido do" : "adicionado ao"} registro de ${foodWindow === "daily" ? FOOD_MEAL_SLOTS.find((meal) => meal.id === dailyMealSlot)?.label : FOOD_WINDOW_LABELS[foodWindow]}.`,
                          );
                        }}
                      >
                        {food.name}
                      </Button>
                    );
                  })}
              </div>
            ))
          ) : (
            <p className="athlete-nutrition-food-empty">
              Nenhum alimento encontrado nesta janela. Tente outra busca.
            </p>
          )}
        </div>
        {selectedFoodItems.length > 0 && (
          <div className="athlete-nutrition-food-quantities">
            <h3>Quantidade de cada alimento</h3>
            {selectedFoodItems.map((item) => {
              const catalogFood = FOOD_CATALOG.find((food) => food.id === item.foodId);
              const foodName = catalogFood?.name ?? item.foodId;
              const unit = catalogFood?.unit ?? item.unit ?? "porção";
              return (
                <div className="athlete-nutrition-food-quantity" key={item.foodId}>
                  <strong>{foodName}</strong>
                  <label htmlFor={`food-quantity-${item.foodId}`}>
                    Quantidade de {foodName} ({unit})
                  </label>
                  <input
                    id={`food-quantity-${item.foodId}`}
                    className="input"
                    type="number"
                    min="0.1"
                    step="any"
                    value={item.quantity ?? ""}
                    onChange={(event) => {
                      const value = event.target.value;
                      const quantity = value === "" ? undefined : event.target.valueAsNumber;
                      if (quantity === undefined || (Number.isFinite(quantity) && quantity > 0)) {
                        updateAthleteFoodQuantity(
                          foodWindow,
                          item.foodId,
                          quantity,
                          activeAthleteId,
                          foodWindow === "daily" ? dailyMealSlot : undefined,
                        );
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>
        )}
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {foodAnnouncement}
        </p>
      </section>

      <section className="athlete-nutrition-section" aria-labelledby="nutrition-windows-title">
        <h2 id="nutrition-windows-title" className="phone-section-title">
          <Clock3 />
          Janelas de cuidado no treino
        </h2>
        <div className="timeline">
          <div className="timeline-item">
            <span className="timeline-icon">
              <BatteryCharging />
            </span>
            <div>
              <strong>Pré-treino · 60 a 90 min antes</strong>
              <p>Fruta, pão ou tapioca e um copo de água para começar com energia.</p>
            </div>
          </div>
          <div className="timeline-item">
            <span className="timeline-icon">
              <Droplets />
            </span>
            <div>
              <strong>Durante o treino · pausas e intervalo</strong>
              <p>Goles frequentes de água; em treinos longos ou quentes, faça reposição leve.</p>
            </div>
          </div>
          <div className="timeline-item">
            <span className="timeline-icon">
              <HeartPulse />
            </span>
            <div>
              <strong>Pós-treino · até 45 min após</strong>
              <p>
                Combine carboidrato e proteína (iogurte com aveia, vitamina ou refeição) para
                recuperar.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        className="panel athlete-nutrition-cycle-card"
        aria-labelledby="nutrition-cycle-title"
      >
        <div className="athlete-nutrition-cycle-header">
          <HeartPulse size={16} className="text-primary" />
          <span className="athlete-nutrition-eyebrow">Cuidado por fase do ciclo</span>
        </div>
        <h2 id="nutrition-cycle-title">{cycleGuidance.title}</h2>
        <p>{cycleGuidance.tip}</p>
      </section>

      <section className="athlete-nutrition-section" aria-labelledby="nutrition-guidance-title">
        <h2 id="nutrition-guidance-title" className="phone-section-title">
          <Stethoscope />
          Orientações da Nutrição
        </h2>
        {plans.length > 0 ? (
          <div className="timeline">
            {plans.map((plan) => {
              const author =
                !plan.authorName || plan.authorName === "Nutricionista esportiva"
                  ? "Nut. Sofia Ribeiro"
                  : plan.authorName;
              return (
                <article className="timeline-item" key={plan.id}>
                  <span className="timeline-icon">
                    <Utensils />
                  </span>
                  <div className="athlete-nutrition-plan-body">
                    <strong>{plan.title}</strong>
                    <p>{plan.plan}</p>
                    {plan.athleteQuestion && (
                      <p className="athlete-nutrition-question">
                        <MessageCircle size={13} />
                        <span>Sua dúvida: {plan.athleteQuestion}</span>
                      </p>
                    )}
                    <time>
                      {author} · {plan.date}
                    </time>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <article className="panel athlete-nutrition-empty">
            <strong>Suas orientações individuais aparecerão aqui</strong>
            <p>Quando Nut. Sofia Ribeiro publicar seu plano, ele aparecerá aqui.</p>
          </article>
        )}
      </section>

      <section
        className="panel athlete-nutrition-question-panel"
        aria-labelledby="nutrition-question-title"
      >
        <h2 id="nutrition-question-title">Converse com a Nutricionista</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            sendNutritionQuestion(nutritionQuestion, activeAthleteId);
            setNutritionQuestion("");
            setQuestionAnnouncement("Dúvida enviada para a nutricionista.");
          }}
        >
          <label className="field">
            <span>Sua dúvida ou percepção</span>
            <input
              className="input"
              value={nutritionQuestion}
              onChange={(event) => setNutritionQuestion(event.target.value)}
              placeholder="Ex.: senti desconforto no pré-treino"
              maxLength={280}
              required
            />
          </label>
          <Button type="submit" disabled={!nutritionQuestion.trim()}>
            Enviar para a nutricionista
          </Button>
        </form>
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {questionAnnouncement}
        </p>
        {nutritionQuestions.length > 0 && (
          <div className="athlete-nutrition-question-history" aria-live="polite">
            {nutritionQuestions.map((question) => (
              <article key={question.id}>
                <p>
                  <MessageCircle size={14} />
                  <span>{question.message}</span>
                </p>
                {question.reply && (
                  <p className="athlete-nutrition-reply">
                    <strong>{question.responderName ?? "Nut. Sofia Ribeiro"} respondeu:</strong>
                    <span>{question.reply}</span>
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <CareNote className="phone-care-note" />
    </div>
  );
}

const shareSectionLabels: { key: keyof ClubShareSections; label: string }[] = [
  { key: "injuries", label: "Lesões e ocorrências anteriores" },
  { key: "treatments", label: "Tratamentos e recuperações" },
  { key: "evaluations", label: "Avaliações físicas e funcionais" },
  { key: "recommendations", label: "Recomendações dos profissionais" },
  { key: "cycle", label: "Registro do ciclo" },
];
const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function IdentityTab({
  onOpenWallet,
  onOpenPrivacy,
}: {
  onOpenWallet: () => void;
  onOpenPrivacy: () => void;
}) {
  const { state, activeAthleteId, shareWithClub, revokeShare } = useDemo();
  const view = selectForProfile(state, "athlete", activeAthleteId);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [professionals, setProfessionals] = useState<string[]>(["Fisioterapeuta"]);
  const [sections, setSections] = useState<ClubShareSections>({
    injuries: true,
    treatments: true,
    evaluations: true,
    recommendations: true,
    cycle: false,
  });
  const [cycleUnlocked, setCycleUnlocked] = useState(false);
  const [validity, setValidity] = useState<30 | 90>(30);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [successUntil, setSuccessUntil] = useState<string | null>(null);
  const [shareAnnouncement, setShareAnnouncement] = useState("");
  const athlete = view.athletes[0];
  const injuries = view.injuries;
  const guidance = view.functional;
  const checks = view.checkIns;
  const shares = state.clubShares
    .filter((item) => item.athleteId === activeAthleteId)
    .slice()
    .reverse();
  const selectedSections = shareSectionLabels.filter(({ key }) => sections[key]);
  const previewShare = state.clubShares.find((item) => item.id === previewId);

  function toggleSection(key: keyof ClubShareSections, checked: boolean) {
    setSections((current) => ({ ...current, [key]: checked }));
  }
  function toggleProfessional(name: string) {
    setProfessionals((current) =>
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name],
    );
  }
  function createShare() {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + validity);
    const nextSections = { ...sections, cycle: cycleUnlocked && sections.cycle };
    shareWithClub(
      {
        club: "Atlântico FC",
        professionals,
        sections: nextSections,
        validUntil: expiresAt.toISOString(),
      },
      activeAthleteId,
    );
    setSuccessUntil(expiresAt.toISOString());
    setShareAnnouncement(
      `Acesso concedido para Atlântico FC até ${formatDate(expiresAt.toISOString())}.`,
    );
    setWizardOpen(false);
    setPreviewId(null);
  }

  if (!athlete) return null;
  return (
    <div className="fade-in athlete-identity">
      <div className="identity-heading">
        <span className="identity-mark">
          <ShieldCheck />
        </span>
        <div>
          <p className="eyebrow">Seu perfil portátil</p>
          <h1>Identidade de Saúde Esportiva Digital</h1>
        </div>
      </div>
      <section className="panel identity-profile">
        <span className="avatar">{athlete.initials}</span>
        <div>
          <h2>{athlete.name}</h2>
          <p>{athlete.position} · Categoria Sub-20</p>
          <span className="identity-club">
            <Building2 size={15} />
            Clube Exemplo FC
          </span>
        </div>
      </section>

      <Button className="identity-wallet-button" size="lg" onClick={onOpenWallet}>
        <CreditCard />
        Acessar carteira
        <ChevronRight className="ml-auto" />
      </Button>
      <Button
        variant="outline"
        className="identity-privacy-button"
        size="lg"
        onClick={onOpenPrivacy}
      >
        <ShieldCheck />
        Privacidade e LGPD
        <ChevronRight className="ml-auto" />
      </Button>

      <section className="identity-section">
        <h2 className="phone-section-title">
          <HistoryIcon />
          Minha trajetória
        </h2>
        <div className="identity-timeline">
          <article>
            <span className="identity-timeline-dot" />
            <time>2023–2024</time>
            <strong>Escolinha Exemplo</strong>
            <p>Início da trajetória no futebol.</p>
          </article>
          <article>
            <span className="identity-timeline-dot current" />
            <time>2025–atual</time>
            <strong>Clube Exemplo FC · Sub-20</strong>
            <p>Meio-campo, desenvolvimento e cuidado contínuo.</p>
          </article>
        </div>
      </section>

      <section className="identity-section">
        <h2 className="phone-section-title">
          <Activity />
          Lesões e ocorrências anteriores
        </h2>
        {injuries.length ? (
          injuries.map((item) => (
            <article className="panel identity-record" key={item.id}>
              <span className="identity-record-icon">
                <Activity />
              </span>
              <div>
                <strong>{item.description}</strong>
                <p>
                  {item.region} · {item.date}
                </p>
              </div>
            </article>
          ))
        ) : (
          <p className="small-muted">Nenhuma ocorrência registrada.</p>
        )}
      </section>

      <section className="identity-section">
        <h2 className="phone-section-title">
          <HeartPulse />
          Tratamentos e recuperações
        </h2>
        {injuries.length ? (
          injuries.map((item) => (
            <article className="panel identity-record" key={`${item.id}-treatment`}>
              <span className="identity-record-icon">
                <CircleCheck />
              </span>
              <div>
                <strong>{item.date}</strong>
                <p>{item.treatment}</p>
              </div>
            </article>
          ))
        ) : (
          <p className="small-muted">Nenhum tratamento registrado.</p>
        )}
      </section>

      <section className="identity-section">
        <h2 className="phone-section-title">
          <ClipboardList />
          Avaliações físicas e funcionais
        </h2>
        {(view.clinicalRecords ?? [])
          .slice()
          .reverse()
          .map((record) => (
            <article className="panel identity-record" key={record.id}>
              <span className="identity-record-icon">
                <ClipboardList />
              </span>
              <div>
                <strong>{record.title}</strong>
                <p>
                  {record.kind}
                  {record.region ? ` · ${record.region}` : ""}
                </p>
                <p>{record.details}</p>
                {record.treatment && <p>{record.treatment}</p>}
                <time>{record.date} · Equipe de saúde</time>
              </div>
            </article>
          ))}
        <article className="panel">
          <div className="identity-evaluation">
            <span>
              <Activity />
              Carga semanal
            </span>
            <strong>{athlete.load}% da média</strong>
          </div>
          <div className="identity-evaluation">
            <span>
              <Moon />
              Sono médio · 14 dias
            </span>
            <strong>
              {sleepLabel(
                checks.slice(-14).reduce((sum, item) => sum + item.sleep, 0) /
                  Math.max(checks.slice(-14).length, 1),
              )}
            </strong>
          </div>
          <p className="identity-disclaimer">
            Registros de acompanhamento; não representam diagnóstico.
          </p>
        </article>
      </section>

      <section className="identity-section">
        <h2 className="phone-section-title">
          <Stethoscope />
          Recomendações dos profissionais
        </h2>
        {guidance.length ? (
          guidance
            .slice()
            .reverse()
            .map((item) => (
              <article className="panel identity-recommendation" key={item.id}>
                <strong>
                  {item.authorName ?? "Dra. Helena Duarte"} ·{" "}
                  {item.authorSpecialty ?? "Fisioterapia"}
                </strong>
                <p>{item.guidance}</p>
                <time>{item.date}</time>
              </article>
            ))
        ) : (
          <p className="small-muted">As orientações compartilhadas aparecerão aqui.</p>
        )}
      </section>

      <Button
        className="identity-share-button"
        size="lg"
        onClick={() => {
          setWizardOpen((open) => !open);
          setStep(0);
          setSuccessUntil(null);
        }}
      >
        <Building2 />
        Compartilhar com novo clube
        <ChevronRight className="ml-auto" />
      </Button>

      {successUntil && (
        <div className="success identity-success" role="status" aria-live="polite">
          <CircleCheck />
          <div>
            <strong>Acesso concedido até {formatDate(successUntil)}</strong>
            <p>Salvo no histórico de acessos abaixo.</p>
          </div>
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {shareAnnouncement}
      </p>

      {wizardOpen && (
        <section className="panel share-wizard">
          <div className="share-wizard-heading">
            <h2>Compartilhar identidade</h2>
            <Button
              variant="quiet"
              size="icon"
              aria-label="Fechar compartilhamento"
              onClick={() => setWizardOpen(false)}
            >
              <ArrowLeft />
            </Button>
          </div>
          <div className="share-steps" aria-label={`Etapa ${step + 1} de 3`}>
            {["Destinatário", "Dados", "Validade"].map((label, index) => (
              <div className={index <= step ? "active" : ""} key={label}>
                <span>{index < step ? <Check /> : index + 1}</span>
                {label}
              </div>
            ))}
          </div>

          {step === 0 && (
            <div className="share-step-content">
              <label className="field">
                <span>Clube destinatário</span>
                <input className="input" value="Atlântico FC (fictício)" readOnly />
              </label>
              <div className="field">
                <span className="field-label">Profissionais autorizados</span>
                {[
                  "Fisioterapeuta",
                  "Médico / Médica",
                  "Nutricionista",
                  "Psicólogo / Psicóloga",
                  "Preparador físico",
                ].map((professional) => (
                  <label className="share-choice" key={professional}>
                    <input
                      type="checkbox"
                      checked={professionals.includes(professional)}
                      onChange={() => toggleProfessional(professional)}
                    />
                    <span>{professional}</span>
                  </label>
                ))}
              </div>
              <Button
                size="lg"
                className="w-full"
                disabled={professionals.length === 0}
                onClick={() => setStep(1)}
              >
                Continuar
                <ArrowRight />
              </Button>
            </div>
          )}

          {step === 1 && (
            <div className="share-step-content">
              <p className="small-muted">Escolha o que compartilhar.</p>
              {shareSectionLabels.map(({ key, label }) => (
                <div
                  className={`share-section-choice ${key === "cycle" ? "private" : ""}`}
                  key={key}
                >
                  <div>
                    <strong>{label}</strong>
                    {key === "cycle" && (
                      <p>
                        <LockKeyhole size={14} />
                        Dado íntimo: só compartilhe se quiser
                      </p>
                    )}
                  </div>
                  {key === "cycle" && !cycleUnlocked ? (
                    <Button variant="outline" size="sm" onClick={() => setCycleUnlocked(true)}>
                      Desbloquear escolha
                    </Button>
                  ) : (
                    <Switch
                      checked={sections[key]}
                      onCheckedChange={(checked) => toggleSection(key, checked)}
                      aria-label={`Compartilhar ${label}`}
                      disabled={key === "cycle" && !cycleUnlocked}
                    />
                  )}
                </div>
              ))}
              <div className="share-step-actions">
                <Button variant="outline" onClick={() => setStep(0)}>
                  <ArrowLeft />
                  Voltar
                </Button>
                <Button
                  size="lg"
                  disabled={selectedSections.length === 0}
                  onClick={() => setStep(2)}
                >
                  Continuar
                  <ArrowRight />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="share-step-content">
              <p className="small-muted">
                O acesso expira no prazo escolhido e você pode revogar antes.
              </p>
              <div className="share-validity-options" role="group" aria-label="Validade do acesso">
                {([30, 90] as const).map((days) => (
                  <button
                    type="button"
                    className={validity === days ? "selected" : ""}
                    key={days}
                    aria-pressed={validity === days}
                    onClick={() => setValidity(days)}
                  >
                    <Clock3 />
                    {days} dias
                  </button>
                ))}
              </div>
              <div className="share-summary">
                <strong>Atlântico FC</strong>
                <p>{professionals.join(" e ")}</p>
                <p>{selectedSections.map((item) => item.label).join(" · ")}</p>
              </div>
              <div className="share-step-actions">
                <Button variant="outline" onClick={() => setStep(1)}>
                  <ArrowLeft />
                  Voltar
                </Button>
                <Button size="lg" onClick={createShare} disabled={selectedSections.length === 0}>
                  <ShieldCheck />
                  Confirmar acesso
                </Button>
              </div>
            </div>
          )}
        </section>
      )}

      {shares.length > 0 && (
        <section className="identity-section">
          <h2 className="phone-section-title">
            <HistoryIcon />
            Histórico de acessos
          </h2>
          {shares.map((share) => {
            const expired = Date.parse(share.validUntil) <= Date.now();
            const active = !share.revokedAt && !expired;
            return (
              <article className="panel club-share-card" key={share.id}>
                <div>
                  <strong>{share.club}</strong>
                  <span>{share.professionals.join(" e ")}</span>
                  <p>
                    {share.revokedAt
                      ? `Revogado em ${formatDate(share.revokedAt)}`
                      : expired
                        ? `Expirado em ${formatDate(share.validUntil)}`
                        : `Acesso concedido até ${formatDate(share.validUntil)}`}
                  </p>
                </div>
                <div className="club-share-actions">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!active}
                    onClick={() => setPreviewId(previewId === share.id ? null : share.id)}
                  >
                    <Eye />
                    {previewId === share.id ? "Fechar prévia" : "Pré-visualizar como o novo clube"}
                  </Button>
                  {active && (
                    <Button
                      variant="quiet"
                      size="sm"
                      onClick={() => {
                        revokeShare(share.id);
                        setShareAnnouncement(`Acesso de ${share.club} revogado.`);
                      }}
                    >
                      <EyeOff />
                      Revogar
                    </Button>
                  )}
                </div>
                {previewShare?.id === share.id && (
                  <ClubPreview
                    athlete={athlete}
                    sections={share.sections}
                    injuries={injuries}
                    guidance={guidance}
                    checkIns={checks}
                  />
                )}
              </article>
            );
          })}
        </section>
      )}
      <CareNote className="phone-care-note" />
    </div>
  );
}

function ClubPreview({
  athlete,
  sections,
  injuries,
  guidance,
  checkIns,
}: {
  athlete: Athlete;
  sections: ClubShareSections;
  injuries: ReturnType<typeof useDemo>["state"]["injuries"];
  guidance: { id: string; guidance: string }[];
  checkIns: ReturnType<typeof useDemo>["state"]["checkIns"];
}) {
  const sharedInjuries = sections.injuries || sections.treatments;
  return (
    <div className="club-preview">
      <div className="club-preview-heading">
        <Eye size={17} />
        <div>
          <strong>Prévia para fisioterapeuta · Atlântico FC</strong>
          <p>Somente as informações selecionadas por você.</p>
        </div>
      </div>
      <div className="club-preview-content">
        <strong>
          {athlete.name} · {athlete.position} · Sub-20
        </strong>
        {sections.injuries && (
          <div>
            <h4>Lesões e ocorrências anteriores</h4>
            {injuries.map((item) => (
              <p key={item.id}>
                {item.description} · {item.date}
              </p>
            ))}
            {!injuries.length && <p>Nenhuma ocorrência registrada.</p>}
          </div>
        )}
        {sections.treatments && (
          <div>
            <h4>Tratamentos e recuperações</h4>
            {injuries.map((item) => (
              <p key={item.id}>{item.treatment}</p>
            ))}
            {!injuries.length && <p>Nenhum tratamento registrado.</p>}
          </div>
        )}
        {sections.evaluations && (
          <div>
            <h4>Avaliações físicas e funcionais</h4>
            <p>Carga semanal: {athlete.load}% da média</p>
            <EvolutionChart checks={checkIns} />
          </div>
        )}
        {sections.recommendations && (
          <div>
            <h4>Recomendações dos profissionais</h4>
            {guidance.map((item) => (
              <p key={item.id}>{item.guidance}</p>
            ))}
            {!guidance.length && <p>Nenhuma recomendação disponível.</p>}
          </div>
        )}
        {sections.cycle && (
          <div>
            <h4>Registro do ciclo · compartilhado com sua autorização</h4>
            {checkIns.filter((item) => item.cycle).length ? (
              checkIns
                .filter((item) => item.cycle)
                .map((item) => (
                  <p key={item.id}>
                    {item.day}: {item.cycle}
                  </p>
                ))
            ) : (
              <p>Nenhum registro disponível.</p>
            )}
          </div>
        )}
        {!sharedInjuries &&
          !sections.evaluations &&
          !sections.recommendations &&
          !sections.cycle && <p>Nenhuma seção foi autorizada para compartilhamento.</p>}
      </div>
    </div>
  );
}

function WalletTab({ onBack }: { onBack: () => void }) {
  const { state, activeAthleteId, logAccess } = useDemo();
  const athlete = selectForProfile(state, "athlete", activeAthleteId).athletes[0];
  const cardData = getWalletCardData(athlete);
  const [flipped, setFlipped] = useState(false);
  const [includeHealthSummary, setIncludeHealthSummary] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function handleDownloadPdf() {
    if (isGenerating) return;
    setIsGenerating(true);
    setNotice("");
    setError("");

    try {
      await generateWalletPdf(cardData, { includeHealthSummary });
      logAccess(
        {
          viewer: `${cardData.name} · Atleta`,
          dataViewed: includeHealthSummary
            ? "Carteira em PDF exportada localmente (frente e resumo de saúde)"
            : "Carteira em PDF exportada localmente (somente identificação · verso omitido)",
          event: "exported",
        },
        activeAthleteId,
      );
      setNotice("Carteira em PDF baixada no dispositivo.");
    } catch (cause) {
      console.error("Falha ao gerar a carteira em PDF.", cause);
      setError("Não foi possível gerar o PDF da carteira neste dispositivo. Tente novamente.");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="fade-in wallet-page">
      <header className="wallet-topbar">
        <Button variant="quiet" size="sm" className="wallet-back" onClick={onBack}>
          <ArrowLeft /> Voltar
        </Button>
        <span className="wallet-active-badge">
          <span /> Ativa
        </span>
      </header>

      <div className="wallet-title">
        <h1>Carteira da Atleta</h1>
      </div>

      <button
        type="button"
        className={`cie-card ${flipped ? "is-flipped" : ""}`}
        onClick={() => setFlipped((value) => !value)}
        aria-label={flipped ? "Mostrar frente da carteira" : "Mostrar verso da carteira"}
        style={{ perspective: "1000px" }}
      >
        <span
          className="cie-card-inner"
          style={{
            transformStyle: "preserve-3d",
            transition: "transform 0.6s ease",
          }}
        >
          <span
            className="cie-face cie-front"
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              background: "var(--card)",
              opacity: flipped ? 0 : 1,
              visibility: flipped ? "hidden" : "visible",
              pointerEvents: flipped ? "none" : "auto",
              zIndex: flipped ? 1 : 2,
            }}
          >
            <span className="cie-organic cie-organic-pink" />
            <span className="cie-organic cie-organic-blue" />
            <span className="cie-organic cie-organic-green" />
            <span className="cie-header">
              <span className="cie-brand">
                <span className="cie-brand-mark">
                  <Activity />
                </span>{" "}
                TPM
              </span>
              <span className="cie-year">{cardData.year}</span>
            </span>
            <span className="cie-document-title">Carteira de Saúde Esportiva</span>
            <span className="cie-body">
              <span className="cie-photo">{cardData.initials}</span>
              <span className="cie-data">
                <strong>{cardData.name}</strong>
                <span>
                  {cardData.position} · {cardData.category}
                </span>
                <span>{cardData.club}</span>
                <span>Nasc. {cardData.birthDate}</span>
              </span>
            </span>
            <span className="cie-validation">
              <span className="cie-qr" aria-label="QR Code de validação">
                <span className="cie-qr-pattern" />
              </span>
              <span>
                Cód. TPM: <strong>{cardData.tpmCode}</strong>
              </span>
            </span>
          </span>

          <span
            className="cie-face cie-back"
            style={{
              transform: "rotateY(180deg)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              background: "var(--card)",
              opacity: flipped ? 1 : 0,
              visibility: flipped ? "visible" : "hidden",
              pointerEvents: flipped ? "auto" : "none",
              zIndex: flipped ? 2 : 1,
            }}
          >
            <span className="cie-organic cie-organic-pink" />
            <span className="cie-organic cie-organic-blue" />
            <span className="cie-back-header">
              <span className="cie-brand">
                <span className="cie-brand-mark">
                  <Activity />
                </span>{" "}
                TPM
              </span>
              <Shield />
            </span>
            <span className="cie-back-title">Resumo de segurança e saúde</span>
            <span className="cie-health-list">
              <span>
                <small>Tipo sanguíneo</small>
                <strong>{cardData.bloodType}</strong>
              </span>
              <span>
                <small>Alergias / Observações</small>
                <strong>{cardData.allergies}</strong>
              </span>
              <span>
                <small>Contato de emergência</small>
                <strong>{cardData.emergencyContact}</strong>
              </span>
              <span>
                <small>Profissional responsável</small>
                <strong>{cardData.responsibleProfessional}</strong>
              </span>
            </span>
            <span className="cie-back-seal">
              Documento portátil · Protegido pelo seu consentimento
            </span>
          </span>
        </span>
      </button>

      <p className="wallet-flip-hint">Toque na carteira para virar</p>

      <label htmlFor="wallet-include-health-summary" className="wallet-privacy-option">
        <Checkbox
          id="wallet-include-health-summary"
          checked={includeHealthSummary}
          onCheckedChange={(checked) => {
            setIncludeHealthSummary(checked === true);
            setNotice("");
            setError("");
          }}
          aria-labelledby="wallet-privacy-label"
          aria-describedby="wallet-privacy-helper"
        />
        <span className="wallet-privacy-copy">
          <strong id="wallet-privacy-label">
            Incluir resumo de saúde e contato de emergência (verso)
          </strong>
          <small id="wallet-privacy-helper">
            Minimização LGPD: desmarque para exportar apenas a frente de identificação.
          </small>
        </span>
      </label>

      <Button
        type="button"
        variant="outline"
        className="wallet-pdf-button"
        size="lg"
        disabled={isGenerating}
        aria-busy={isGenerating}
        onClick={() => void handleDownloadPdf()}
      >
        <Download aria-hidden="true" />{" "}
        {isGenerating ? "Gerando PDF localmente…" : "Baixar carteira em PDF"}
      </Button>

      <div className="wallet-feedback" role="status" aria-live="polite" aria-atomic="true">
        {notice && (
          <p className="wallet-toast">
            <Check aria-hidden="true" /> {notice}
          </p>
        )}
      </div>
      {error && (
        <p className="wallet-error" role="alert">
          <CircleAlert aria-hidden="true" /> {error}
        </p>
      )}
      <p className="wallet-local-note">{WALLET_PDF_FOOTER_TEXT}</p>
    </div>
  );
}

function HormonalFatigueCareCard({
  signal,
  onOpenPrivacy,
}: {
  signal: HormonalFatigueSignal;
  onOpenPrivacy: () => void;
}) {
  return (
    <article className="panel hormonal-care-card" aria-label="Cuidado com fadiga no ciclo">
      <div className="hormonal-care-head">
        <span className="hormonal-care-eyebrow">
          <HeartPulse size={15} aria-hidden="true" />
          Cuidado com fadiga no ciclo
        </span>
        {signal.latestImpactLabel && (
          <span className="hormonal-care-pill">Impacto {signal.latestImpactLabel}</span>
        )}
      </div>
      <p className="hormonal-care-summary">{signal.summary}</p>
      <ul className="hormonal-care-list">
        {signal.recommendations.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
      <p className="hormonal-care-disclaimer">{signal.disclaimer}</p>
      <Button
        type="button"
        variant="outline"
        className="hormonal-care-privacy-btn"
        onClick={onOpenPrivacy}
      >
        <ShieldCheck size={16} aria-hidden="true" />
        <span>Revisar permissões em Privacidade e LGPD</span>
        <ChevronRight size={16} aria-hidden="true" />
      </Button>
    </article>
  );
}

export function PrivacyTab({
  onBack,
  backLabel = "Voltar à identidade",
}: {
  onBack: () => void;
  backLabel?: string;
}) {
  const { state, activeAthleteId, setCycleConsent, logAccess, reset } = useDemo();
  const [consentAnnouncement, setConsentAnnouncement] = useState("");
  const view = selectForProfile(state, "athlete", activeAthleteId);
  const athlete = view.athletes[0];
  const consent = view.consents.find((item) => item.athleteId === activeAthleteId);
  const cycleAllowed = consent?.cycle.medicalPhysio ?? false;
  const cyclePsychologyAllowed = consent?.cycle.psychology ?? false;
  const cycleNutritionAllowed = consent?.cycle.nutrition ?? false;
  const accessEntries = state.accessLog
    .filter((item) => item.athleteId === activeAthleteId)
    .slice()
    .sort((a, b) => Date.parse(b.accessedAt) - Date.parse(a.accessedAt));
  const statusLabel: Record<AccessLog["event"], string> = {
    viewed: "Acesso registrado",
    granted: "Acesso concedido",
    revoked: "Acesso revogado",
    consent: "Preferência atualizada",
    exported: "Exportação local",
  };

  function exportData() {
    const exportable = {
      athlete,
      checkIns: view.checkIns,
      injuries: view.injuries,
      clinicalRecords: view.clinicalRecords,
      consents: view.consents,
      clubShares: state.clubShares.filter((item) => item.athleteId === activeAthleteId),
      accessLog: state.accessLog.filter((item) => item.athleteId === activeAthleteId),
    };
    const blob = new Blob([JSON.stringify(exportable, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tpm-${activeAthleteId}-dados.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function deleteDemoData() {
    if (window.confirm("Excluir os dados desta demonstração e restaurar o protótipo inicial?")) {
      reset();
    }
  }

  const cycleSpecialties = [
    {
      key: "medicalPhysio" as const,
      label: "Medicina e Fisioterapia",
      checked: cycleAllowed,
    },
    {
      key: "psychology" as const,
      label: "Psicologia Esportiva",
      checked: cyclePsychologyAllowed,
    },
    {
      key: "nutrition" as const,
      label: "Nutrição Esportiva",
      checked: cycleNutritionAllowed,
    },
  ];
  const categories: {
    title: string;
    recipients: {
      name: string;
      access: string;
      consent?: (typeof cycleSpecialties)[number];
    }[];
  }[] = [
    {
      title: "Check-in físico e sono",
      recipients: [
        { name: "Comissão técnica", access: "Somente status funcional" },
        { name: "Medicina e Fisioterapia", access: "Dados clínicos e de recuperação" },
        { name: "Psicologia Esportiva", access: "Sono e indicadores emocionais" },
        { name: "Nutrição Esportiva", access: "Hidratação e contexto nutricional" },
      ],
    },
    {
      title: "Ciclo menstrual",
      recipients: [
        { name: "Comissão técnica", access: "Nunca" },
        ...cycleSpecialties.map((consent) => ({
          name: consent.label,
          access: consent.checked ? "Autorizado" : "Não autorizado",
          consent,
        })),
      ],
    },
    {
      title: "Lesões e condutas médicas",
      recipients: [
        { name: "Comissão técnica", access: "Somente restrições funcionais" },
        { name: "Medicina e Fisioterapia", access: "Registros e condutas clínicas" },
        { name: "Psicologia Esportiva", access: "Sem acesso a dados clínicos" },
        { name: "Nutrição Esportiva", access: "Sem acesso a dados de lesões" },
      ],
    },
    {
      title: "Acolhimento psicológico e nutrição",
      recipients: [
        { name: "Comissão técnica", access: "Nunca acessa conteúdo confidencial" },
        { name: "Medicina e Fisioterapia", access: "Orientações publicadas para o cuidado" },
        { name: "Psicologia Esportiva", access: "Registros e orientações psicológicas" },
        { name: "Nutrição Esportiva", access: "Planos e orientações nutricionais" },
      ],
    },
  ];

  return (
    <div className="fade-in athlete-privacy">
      <Button
        variant="ghost"
        className="privacy-back-button"
        onClick={onBack}
        aria-label={backLabel}
      >
        <ArrowLeft />
        {backLabel}
      </Button>
      <div className="identity-heading">
        <span className="identity-mark">
          <LockKeyhole />
        </span>
        <div>
          <p className="eyebrow">Seus dados, suas escolhas</p>
          <h1>Privacidade</h1>
        </div>
      </div>
      <p className="privacy-intro">
        Você decide quem vê. Pode revogar a qualquer momento. Tratamento conforme a LGPD.
      </p>
      <section className="panel privacy-matrix">
        <h2>Quem pode ver cada dado</h2>
        <div className="privacy-matrix-cards">
          {categories.map((category) => (
            <article className="privacy-category-card" key={category.title}>
              <h3>{category.title}</h3>
              <dl className="privacy-recipient-list">
                {category.recipients.map((item) => {
                  const consent = item.consent;
                  const blocked = /^(Nunca|Sem acesso)/.test(item.access);
                  return (
                    <div className="privacy-recipient" key={item.name}>
                      <dt>{item.name}</dt>
                      <dd>
                        {consent ? (
                          <label className="privacy-cycle-control">
                            <Switch
                              checked={consent.checked}
                              onCheckedChange={(checked) => {
                                setCycleConsent(consent.key, checked, activeAthleteId);
                                const status = checked ? "autorizado" : "não autorizado";
                                setConsentAnnouncement(
                                  `Ciclo menstrual para ${consent.label}: ${status}.`,
                                );
                                logAccess(
                                  {
                                    viewer: `${athlete?.name ?? "Atleta"} · Atleta`,
                                    dataViewed: `Autorização de ciclo para ${consent.label}: ${
                                      checked ? "concedida" : "revogada"
                                    }`,
                                    event: "consent",
                                  },
                                  activeAthleteId,
                                );
                              }}
                              aria-label={`Autorizar ciclo menstrual para ${consent.label}`}
                            />
                            <span>{consent.checked ? "Autorizado" : "Não autorizado"}</span>
                          </label>
                        ) : (
                          <span className={`privacy-value ${blocked ? "blocked" : ""}`}>
                            {blocked ? <LockKeyhole /> : <CircleCheck />}
                            {item.access}
                          </span>
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </article>
          ))}
        </div>
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {consentAnnouncement}
        </p>
      </section>
      <section className="identity-section">
        <h2 className="phone-section-title">
          <HistoryIcon />
          Registro de acessos
        </h2>
        {accessEntries.length ? (
          <div className="privacy-access-list">
            {accessEntries.map((entry) => (
              <article className="panel privacy-access-entry" key={entry.id}>
                <span className="privacy-access-icon">
                  {entry.event === "viewed" ? (
                    <Eye />
                  ) : entry.event === "exported" ? (
                    <Download />
                  ) : (
                    <ShieldCheck />
                  )}
                </span>
                <div>
                  <strong>{entry.viewer}</strong>
                  <p>{entry.dataViewed}</p>
                  <time>
                    {statusLabel[entry.event] ?? "Acesso registrado"} ·{" "}
                    {formatDateTime(entry.accessedAt)}
                  </time>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="panel privacy-empty">
            <Eye size={20} />
            <p>Nenhum acesso registrado ainda.</p>
            <span>Os acessos autorizados aparecerão aqui.</span>
          </div>
        )}
      </section>
      <section className="panel longitudinal-privacy-note">
        <ShieldCheck />
        <div>
          <h2>Acompanhamento do ciclo com segurança</h2>
          <p>
            O registro do ciclo ajuda a notar padrões, mas não prevê lesões nem substitui avaliação
            profissional.
          </p>
        </div>
      </section>
      <section className="panel privacy-data-controls">
        <div>
          <h2>Controle dos seus dados</h2>
        </div>
        <div className="privacy-control-actions">
          <Button variant="outline" onClick={exportData}>
            <Download /> Exportar meus dados
          </Button>
          <Button variant="outline" onClick={deleteDemoData}>
            <Trash2 /> Excluir dados da demo
          </Button>
        </div>
      </section>
    </div>
  );
}
