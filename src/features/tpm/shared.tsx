import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowDownUp,
  ArrowRight,
  RotateCcw,
  ShieldCheck,
  ChevronDown,
  Check,
  CircleCheck,
  CircleAlert,
  HeartPulse,
  ClipboardCheck,
  Users,
  LayoutDashboard,
  Bell,
  Stethoscope,
  BookOpenCheck,
  Footprints,
  CalendarDays,
  LockKeyhole,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ClientOnly } from "@tanstack/react-router";
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useDemo } from "./store";
import { AccessibilityMenu } from "./accessibility";
import { ThemeToggle } from "./theme-toggle";
import type { Profile, Status, CheckIn, HormonalFatigueSignal } from "@/data/demo";
export const profiles = [
  {
    key: "athlete" as const,
    path: "/atleta" as const,
    label: "Atleta",
    icon: Footprints,
    tone: "tone-pink",
    description: "Sua saúde, sua história e seus cuidados em campo.",
  },
  {
    key: "coach" as const,
    path: "/comissao" as const,
    label: "Comissão Técnica",
    icon: Users,
    tone: "tone-green",
    description: "Panorama funcional do elenco para planejar treinos.",
  },
  {
    key: "medical-physio" as const,
    path: "/saude" as const,
    label: "Profissional de Saúde",
    icon: Stethoscope,
    tone: "tone-blue",
    description: "Triagem de sinais, prontuário e orientação de cuidado.",
  },
];
type VisualProfile = "athlete" | "coach" | "health";
function toVisualProfile(profile?: Profile): VisualProfile | undefined {
  if (profile === "medical-physio") return "health";
  if (profile === "athlete" || profile === "coach") return profile;
  return undefined;
}
export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | TPM — Toca Pra Mim` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | TPM — Toca Pra Mim` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
export function Brand({
  onClick,
  ariaLabel = "TPM — Toca Pra Mim — início",
}: {
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const content = (
    <>
      <span className="brand-icon">
        <svg
          className="brand-mark"
          viewBox="0 0 100 100"
          role="img"
          aria-label="Símbolo TPM: flor e três faíscas"
        >
          <circle className="brand-mark-disc" cx="50" cy="50" r="44" />
          <circle className="brand-mark-ring" cx="50" cy="50" r="47.5" />
          <path
            className="brand-spark brand-spark-pink"
            d="M33 8c1.2 7.2 4.8 10.8 12 12-7.2 1.2-10.8 4.8-12 12-1.2-7.2-4.8-10.8-12-12 7.2-1.2 10.8-4.8 12-12Z"
          />
          <path
            className="brand-spark brand-spark-green"
            d="M50 2c1.4 8.4 5.6 12.6 14 14-8.4 1.4-12.6 5.6-14 14-1.4-8.4-5.6-12.6-14-14C44.4 14.6 48.6 10.4 50 2Z"
          />
          <path
            className="brand-spark brand-spark-blue"
            d="M67 8c1.2 7.2 4.8 10.8 12 12-7.2 1.2-10.8 4.8-12 12-1.2-7.2-4.8-10.8-12-12 7.2-1.2 10.8-4.8 12-12Z"
          />
          <g className="brand-flower" transform="translate(50 56) scale(.48)">
            <ellipse cy="-26" rx="17" ry="24" />
            <ellipse cy="-26" rx="17" ry="24" transform="rotate(72)" />
            <ellipse cy="-26" rx="17" ry="24" transform="rotate(144)" />
            <ellipse cy="-26" rx="17" ry="24" transform="rotate(216)" />
            <ellipse cy="-26" rx="17" ry="24" transform="rotate(288)" />
          </g>
          <circle className="brand-flower-center" cx="50" cy="56" r="5.3" />
          <circle className="brand-flower-core" cx="50" cy="56" r="1.9" />
        </svg>
      </span>
      <span>
        <span className="brand-name" aria-label="TPM">
          <span className="brand-letter-pink">T</span>
          <span className="brand-letter-green">P</span>
          <span className="brand-letter-blue">M</span>
        </span>
        <span className="brand-subtitle block">
          <span className="brand-letter-pink">Toca</span>
          <span className="brand-letter-green">Pra</span>
          <span className="brand-letter-blue">Mim</span>
        </span>
      </span>
    </>
  );
  if (onClick) {
    return (
      <button type="button" className="brand" onClick={onClick} aria-label={ariaLabel}>
        {content}
      </button>
    );
  }
  return (
    <Link to="/" className="brand" aria-label={ariaLabel}>
      {content}
    </Link>
  );
}
export function DemoLabel() {
  return (
    <span className="demo-label">
      <ShieldCheck size={14} />
      Dados fictícios de demonstração
    </span>
  );
}
export function SkipLink({ profile }: { profile?: Profile }) {
  return (
    <a href="#main-content" className="skip-link" data-profile={toVisualProfile(profile)}>
      Pular para o conteúdo principal
    </a>
  );
}
export function Header({ profile, profileLabel }: { profile?: Profile; profileLabel?: string }) {
  const selected = profiles.find((p) => p.key === profile);
  const ProfileIcon = selected?.icon;
  return (
    <>
      <SkipLink profile={profile} />
      <header className="app-header" data-profile={toVisualProfile(profile)}>
        <div className="header-left">
          <Brand />
          {profile && (
            <>
              <span className="header-divider" />
              <span className="header-context text-sm text-muted-foreground">
                {ProfileIcon && <ProfileIcon className="header-profile-icon" aria-hidden="true" />}
                {profileLabel ?? selected?.label}
              </span>
            </>
          )}
        </div>
        <div className="header-right">
          <AccessibilityMenu />
          <ThemeToggle />
          <DemoLabel />
          {profile && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="header-profile-trigger gap-1.5 px-2.5 text-xs min-[480px]:gap-2 min-[480px]:px-4 min-[480px]:text-sm"
                >
                  <ArrowDownUp />
                  Trocar perfil
                  <ChevronDown className="hidden min-[480px]:inline-block" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72 rounded-xl p-2">
                {profiles.map((p) => (
                  <DropdownMenuItem key={p.key} asChild className="p-3 text-base">
                    <Link to={p.path}>
                      <p.icon
                        className={p.key === profile ? "text-primary" : "text-muted-foreground"}
                      />
                      {p.label}
                      {p.key === profile && <Check className="ml-auto" />}
                    </Link>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem asChild className="p-3 text-base">
                  <Link to="/">
                    Voltar à entrada
                    <ArrowRight className="ml-auto" />
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </header>
    </>
  );
}
export function CareNote({ className = "" }: { className?: string }) {
  return (
    <p className={`care-note ${className}`}>
      <ShieldCheck />
      <span>O TPM identifica padrões e apoia decisões. Não substitui avaliação profissional.</span>
    </p>
  );
}
export function ResetDemo() {
  const [open, setOpen] = useState(false);
  const { reset } = useDemo();
  const navigate = useNavigate();
  return (
    <>
      <Button variant="quiet" size="sm" onClick={() => setOpen(true)}>
        <RotateCcw />
        Reiniciar demo
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="confirm-modal">
          <DialogTitle>Reiniciar a demonstração?</DialogTitle>
          <DialogDescription>
            Check-ins e providências da demo serão apagados e os dados iniciais restaurados.
          </DialogDescription>
          <div className="flex justify-end gap-3 pt-3">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                reset();
                setOpen(false);
                void navigate({ to: "/" });
              }}
            >
              Reiniciar demo
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
export function Footer({ entry = false }: { entry?: boolean }) {
  return (
    <footer className={entry ? "global-footer" : "workspace-footer"}>
      {entry ? (
        <span>
          TPM — Toca Pra Mim <span className="mx-2">/</span> Futebol feminino, cuidado coletivo.
        </span>
      ) : (
        <CareNote />
      )}
      <ResetDemo />
    </footer>
  );
}
export const statusConfig: Record<Status, { icon: LucideIcon; className: string; tone: string }> = {
  Estável: { icon: CircleCheck, className: "status-stable", tone: "tone-green" },
  Atenção: { icon: CircleAlert, className: "status-attention", tone: "tone-pink" },
  "Em acompanhamento": { icon: HeartPulse, className: "status-follow", tone: "tone-blue" },
  "Avaliação necessária": {
    icon: ClipboardCheck,
    className: "status-evaluation",
    tone: "tone-pink",
  },
};
export function StatusBadge({
  status,
  onClick,
  ariaLabel,
  ariaHasPopup,
}: {
  status: Status;
  onClick?: () => void;
  ariaLabel?: string;
  ariaHasPopup?: React.AriaAttributes["aria-haspopup"];
}) {
  const config = statusConfig[status];
  if (onClick) {
    return (
      <button
        type="button"
        className={`status ${config.className}`}
        onClick={onClick}
        aria-label={ariaLabel}
        aria-haspopup={ariaHasPopup ?? "dialog"}
      >
        <config.icon />
        {status}
      </button>
    );
  }
  return (
    <span className={`status ${config.className}`}>
      <config.icon />
      {status}
    </span>
  );
}
export type WorkspaceTab = {
  id: string;
  label: string;
  icon: LucideIcon;
  count?: number;
};
export type WorkspaceUser = {
  name: string;
  role: string;
  initials: string;
};
export function Workspace({
  profile,
  tab,
  setTab,
  alertCount = 0,
  tabs: customTabs,
  user: customUser,
  sidebarLabel,
  profileLabel,
  children,
}: {
  profile: "coach" | "medical-physio";
  tab: string;
  setTab: (value: string) => void;
  alertCount?: number;
  tabs?: WorkspaceTab[];
  user?: WorkspaceUser;
  sidebarLabel?: string;
  profileLabel?: string;
  children: ReactNode;
}) {
  const health = profile === "medical-physio";
  const resolvedUser: WorkspaceUser =
    customUser ??
    (health
      ? { name: "Profissional de Saúde", role: "Equipe de Saúde", initials: "PS" }
      : { name: "Marcos Lima", role: "Treinador · Sub-20", initials: "ML" });
  const defaultTabs: WorkspaceTab[] = health
    ? [
        { id: "alerts", label: "Alertas", icon: Bell, count: alertCount },
        { id: "athletes", label: "Atletas", icon: Users },
        { id: "contents", label: "Conteúdos preventivos", icon: BookOpenCheck },
      ]
    : [
        { id: "overview", label: "Visão geral", icon: LayoutDashboard },
        { id: "alerts", label: "Alertas", icon: Bell, count: alertCount },
      ];
  const tabs = customTabs ?? defaultTabs;
  const resolvedProfileLabel = profileLabel ?? (health ? resolvedUser.role : undefined);
  const ProfileIcon = profiles.find((item) => item.key === profile)?.icon;
  const [tabAnnouncement, setTabAnnouncement] = useState("");
  return (
    <>
      <Header
        profile={profile}
        {...(resolvedProfileLabel ? { profileLabel: resolvedProfileLabel } : {})}
      />
      <div className="workspace" data-profile={toVisualProfile(profile)}>
        <aside className="sidebar">
          <p className="sidebar-label">
            {ProfileIcon && <ProfileIcon aria-hidden="true" />}
            {sidebarLabel ?? (health ? "Cuidado e acompanhamento" : "Gestão do elenco")}
          </p>
          <nav aria-label="Navegação principal">
            {tabs.map((t) => {
              const badgeCount = t.count ?? (t.id === "alerts" ? alertCount : 0);
              return (
                <Button
                  key={t.id}
                  variant="ghost"
                  className={`nav-item ${tab === t.id ? "active" : ""}`}
                  onClick={() => {
                    setTab(t.id);
                    setTabAnnouncement(`Aba ${t.label} selecionada.`);
                  }}
                  aria-current={tab === t.id ? "page" : undefined}
                >
                  <t.icon />
                  {t.label}
                  {badgeCount > 0 && <span className="nav-count">{badgeCount}</span>}
                </Button>
              );
            })}
          </nav>
          <div className="sidebar-bottom">
            <div className="sidebar-user">
              <div className="avatar">{resolvedUser.initials}</div>
              <div>
                <strong>{resolvedUser.name}</strong>
                <span>{resolvedUser.role}</span>
              </div>
            </div>
          </div>
        </aside>
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {tabAnnouncement}
        </p>
        <main id="main-content" tabIndex={-1} className="page-content fade-in">
          {children}
          <Footer />
        </main>
      </div>
    </>
  );
}
export function PageHeading({
  title,
  description,
  eyebrow = "Clube Exemplo FC · Sub-20",
}: {
  title: string;
  description?: string;
  eyebrow?: string;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      <span className="date-tag">
        <CalendarDays size={17} />
        06 de dezembro de 2026
      </span>
    </div>
  );
}
export function Sparkline({ values, dashed = false }: { values: number[]; dashed?: boolean }) {
  const max = Math.max(...values, 1),
    min = Math.min(...values, 0);
  const points = values
    .map(
      (v, i) =>
        `${(i * 180) / Math.max(values.length - 1, 1)},${35 - ((v - min) / (max - min || 1)) * 28}`,
    )
    .join(" ");
  return (
    <div className="sparkline" aria-hidden="true">
      <svg viewBox="0 0 180 40" preserveAspectRatio="none">
        <polyline
          points={points}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeDasharray={dashed ? "4 3" : undefined}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
export function EvolutionChart({
  checks,
  functional = false,
  load = 124,
  mode,
}: {
  checks?: Array<
    Pick<CheckIn, "day" | "sleep"> &
      Partial<Pick<CheckIn, "fatigue" | "energy" | "mentalFatigue" | "preGameStress">>
  >;
  functional?: boolean;
  load?: number;
  mode?: "clinical" | "functional" | "psychology";
}) {
  const resolvedMode = mode ?? (functional ? "functional" : "clinical");
  const data =
    resolvedMode === "functional"
      ? [
          { day: "09 nov", load: 85, recovery: 85 },
          { day: "16 nov", load: 96, recovery: 78 },
          { day: "23 nov", load: 100, recovery: 72 },
          { day: "30 nov", load: 108, recovery: 65 },
          { day: "06 dez", load, recovery: load > 100 ? 58 : 80 },
        ]
      : resolvedMode === "psychology"
        ? (checks ?? []).slice(-14).map((c) => ({
            day: c.day,
            sleep: +c.sleep.toFixed(1),
            preGameStress: c.preGameStress ?? 0,
            energy: c.energy ?? 0,
          }))
        : (checks ?? [])
            .slice(-14)
            .map((c) => ({ day: c.day, sleep: +c.sleep.toFixed(1), fatigue: c.fatigue ?? 0 }));
  return (
    <>
      <div className="chart-legend">
        <span>
          <i className="legend-line" />
          {resolvedMode === "functional" ? "Carga relativa (%)" : "Sono (horas)"}
        </span>
        <span>
          <i className="legend-line dashed" />
          {resolvedMode === "functional"
            ? "Recuperação (%)"
            : resolvedMode === "psychology"
              ? "Estresse pré-jogo (1–5)"
              : "Fadiga (1–5)"}
        </span>
        {resolvedMode === "psychology" && (
          <span>
            <i className="legend-line dotted" />
            Disposição (1–5)
          </span>
        )}
      </div>
      <div className="chart">
        <ClientOnly fallback={<div className="h-full bg-background" />}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: -30, bottom: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 5" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                minTickGap={20}
              />
              <YAxis
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--card)",
                  border: ".5px solid var(--border)",
                  borderRadius: 12,
                  fontSize: 12,
                }}
                formatter={(value, name) => [
                  value,
                  name === "load"
                    ? "Carga (%)"
                    : name === "recovery"
                      ? "Recuperação (%)"
                      : name === "sleep"
                        ? "Sono (h)"
                        : name === "preGameStress"
                          ? "Estresse pré-jogo"
                          : name === "energy"
                            ? "Disposição"
                            : "Fadiga",
                ]}
              />
              <Line
                type="monotone"
                dataKey={resolvedMode === "functional" ? "load" : "sleep"}
                stroke="var(--data)"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey={
                  resolvedMode === "functional"
                    ? "recovery"
                    : resolvedMode === "psychology"
                      ? "preGameStress"
                      : "fatigue"
                }
                stroke="var(--data)"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
              />
              {resolvedMode === "psychology" && (
                <Line
                  type="monotone"
                  dataKey="energy"
                  stroke="var(--readiness)"
                  strokeWidth={2}
                  strokeDasharray="2 3"
                  dot={false}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </ClientOnly>
      </div>
    </>
  );
}
export type TimelineEntry = {
  id: string;
  icon: ReactNode;
  title: string;
  lines: string[];
  time: string;
};
export function Timeline({ items }: { items: TimelineEntry[] }) {
  return (
    <div className="timeline">
      {items.map((item) => (
        <div className="timeline-item" key={item.id}>
          <span className="timeline-icon">{item.icon}</span>
          <div>
            <strong>{item.title}</strong>
            {item.lines.map((line, index) => (
              <p key={`${item.id}-${index}`}>{line}</p>
            ))}
            <time>{item.time}</time>
          </div>
        </div>
      ))}
    </div>
  );
}
export function LockedCycle() {
  return (
    <div className="locked">
      <LockKeyhole />
      <div>
        <h3>Registro do ciclo</h3>
        <p>Sem autorização da atleta</p>
      </div>
    </div>
  );
}
export function HormonalFatigueSignalPanel({
  signal,
  headingLevel = "h4",
}: {
  signal: HormonalFatigueSignal;
  headingLevel?: "h3" | "h4";
}) {
  return (
    <article
      className="hormonal-signal-panel"
      aria-label="Sinal explicável de fadiga associada ao ciclo"
    >
      <div className="hormonal-signal-head">
        <span className="hormonal-signal-eyebrow">
          <HeartPulse size={15} aria-hidden="true" />
          Sinal explicável · Consentimento LGPD ativo
        </span>
        {signal.latestImpactLabel && (
          <span className="hormonal-signal-pill">Impacto {signal.latestImpactLabel}</span>
        )}
      </div>
      {headingLevel === "h3" ? (
        <h3>Fadiga associada ao ciclo hormonal</h3>
      ) : (
        <h4>Fadiga associada ao ciclo hormonal</h4>
      )}
      <p className="hormonal-signal-summary">{signal.summary}</p>
      <ul className="hormonal-signal-criteria">
        {signal.criteria.map((criterion) => (
          <li key={criterion}>{criterion}</li>
        ))}
      </ul>
      <p className="hormonal-signal-disclaimer">{signal.disclaimer}</p>
    </article>
  );
}

export type HealthMetricTone = "good" | "moderate" | "alert";

export type HealthRosterItem = {
  id: string;
  name: string;
  initials: string;
  number: number | string;
  position: string;
};

export type HealthPageTabItem<T extends string> = {
  id: T;
  label: string;
  count?: number | undefined;
  controlsId?: string | undefined;
};

/** Região acessível para anúncios dinâmicos sem poluir o layout visual. */
export function HealthLiveRegion({ message }: { message: string }) {
  return (
    <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {message}
    </p>
  );
}

/** Avatar circular padronizado para o módulo Profissional de Saúde. */
export function HealthAvatar({
  initials,
  size = "md",
  className = "",
}: {
  initials: string;
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <span
      className={`health-avatar${size === "lg" ? " is-large" : ""}${className ? ` ${className}` : ""}`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

/** Cabeçalho padronizado de seção com eyebrow opcional, título semântico e metadados à direita. */
export function HealthSectionHeading({
  eyebrow,
  eyebrowAccent = false,
  title,
  titleId,
  headingLevel = "h2",
  count,
  icon: Icon,
  action,
  className = "",
}: {
  eyebrow?: string;
  eyebrowAccent?: boolean;
  title: string;
  titleId?: string;
  headingLevel?: "h2" | "h3";
  count?: number;
  icon?: LucideIcon;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`health-section-heading${className ? ` ${className}` : ""}`}>
      <div>
        {eyebrow && (
          <span className={`health-eyebrow${eyebrowAccent ? " is-accent" : ""}`}>{eyebrow}</span>
        )}
        {headingLevel === "h3" ? <h3 id={titleId}>{title}</h3> : <h2 id={titleId}>{title}</h2>}
      </div>
      {(action || count !== undefined || Icon) && (
        <div className="health-heading-meta">
          {action}
          {count !== undefined && <span className="health-count-badge">{count}</span>}
          {Icon && <Icon size={18} aria-hidden="true" />}
        </div>
      )}
    </div>
  );
}

/** Seletor horizontal de atletas compartilhado no módulo de Saúde. */
export function HealthAthleteRoster<T extends HealthRosterItem>({
  athletes,
  selectedId,
  onSelect,
  title = "Selecione uma atleta",
  eyebrow = "Elenco acompanhado",
  titleId = "health-roster-title",
  emptyMessage = "Nenhuma atleta disponível para acompanhamento.",
}: {
  athletes: T[];
  selectedId?: string | null | undefined;
  onSelect: (athlete: T) => void;
  title?: string;
  eyebrow?: string;
  titleId?: string;
  emptyMessage?: string;
}) {
  return (
    <section className="health-roster" aria-labelledby={titleId}>
      <HealthSectionHeading eyebrow={eyebrow} eyebrowAccent title={title} titleId={titleId} />
      {athletes.length > 0 ? (
        <div className="health-roster-list">
          {athletes.map((athlete) => {
            const isSelected = athlete.id === selectedId;
            return (
              <Button
                key={athlete.id}
                type="button"
                variant="outline"
                className={`health-athlete-option${isSelected ? " is-selected" : ""}`}
                aria-pressed={isSelected}
                onClick={() => onSelect(athlete)}
              >
                <HealthAvatar initials={athlete.initials} />
                <span className="health-athlete-option-copy">
                  <strong>{athlete.name}</strong>
                  <small>
                    #{athlete.number} · {athlete.position}
                  </small>
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </Button>
            );
          })}
        </div>
      ) : (
        <div className="health-empty-inline">{emptyMessage}</div>
      )}
    </section>
  );
}

/** Banner resumo da atleta selecionada (uso em página principal ou dentro de drawers). */
export function HealthAthleteSummary({
  initials,
  name,
  subtitle,
  eyebrow,
  titleAs = "h2",
  meta,
  className = "",
}: {
  initials: string;
  name: string;
  subtitle: string;
  eyebrow?: string;
  titleAs?: "h2" | "h3" | "p";
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel health-athlete-summary${className ? ` ${className}` : ""}`}>
      <HealthAvatar initials={initials} size="lg" />
      <div className="health-athlete-summary-copy">
        {eyebrow && <span className="health-eyebrow is-accent">{eyebrow}</span>}
        {titleAs === "p" ? (
          <p className="health-athlete-summary-name">{name}</p>
        ) : titleAs === "h3" ? (
          <h3>{name}</h3>
        ) : (
          <h2>{name}</h2>
        )}
        <p className="health-athlete-summary-sub">{subtitle}</p>
      </div>
      {meta && <div className="health-athlete-summary-meta">{meta}</div>}
    </section>
  );
}

/** Abas internas segmentadas com navegação completa por teclado (WAI-ARIA Tabs) e alvo >= 44px. */
export function HealthPageTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  ariaLabel,
  idPrefix = "health-tab",
}: {
  tabs: Array<HealthPageTabItem<T>>;
  activeTab: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  idPrefix?: string;
}) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (tabs.length === 0) return;
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    const targetTab = tabs[nextIndex];
    if (!targetTab) return;
    onChange(targetTab.id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="health-page-tabs" role="tablist" aria-label={ariaLabel}>
      {tabs.map((item, index) => {
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={`${idPrefix}-${item.id}`}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={item.controlsId}
            tabIndex={isActive ? 0 : -1}
            className={`health-page-tab${isActive ? " is-active" : ""}`}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span className="health-page-tab-badge">{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Card de métrica com badge tonal e barra visual proporcional. */
export function HealthMetricTile({
  label,
  value,
  tone,
  percent,
}: {
  label: string;
  value: string;
  tone: HealthMetricTone;
  percent: number;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div className={`health-metric-tile is-${tone}`}>
      <div className="health-metric-tile-head">
        <small>{label}</small>
        <strong className="health-metric-pill">{value}</strong>
      </div>
      <div className="health-metric-bar" aria-hidden="true">
        <span style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}
