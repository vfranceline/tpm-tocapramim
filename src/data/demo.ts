export type Profile = "athlete" | "health" | "coach";
export type Status = "Estável" | "Atenção" | "Em acompanhamento" | "Avaliação necessária";
export type Athlete = {
  id: string;
  name: string;
  initials: string;
  number: string;
  position: string;
  status: Status;
  availability: string;
  load: number;
  functional: string;
  updated: string;
};
export type CheckIn = {
  id: string;
  athleteId: string;
  day: string;
  energy: number;
  fatigue: number;
  recovery: number;
  sleep: number;
  region: string;
  pain: number;
  cycle: string;
  regions?: string[];
  pains?: Record<string, number>;
  otherRegion?: string;
  energyObservation?: string;
  fatigueObservation?: string;
  recoveryObservation?: string;
  sleepSource?: string;
  sleepSyncedAt?: string;
  cyclePhase?: string;
  cycleSymptoms?: string[];
  cycleIntensity?: number;
  cycleOther?: string;
};
export type Injury = {
  id: string;
  athleteId: string;
  date: string;
  region: string;
  description: string;
  treatment: string;
};
export type ClinicalRecord = {
  id: string;
  athleteId: string;
  kind: "Lesão/ocorrência" | "Avaliação funcional" | "Tratamento/recuperação";
  date: string;
  title: string;
  region: string;
  details: string;
  treatment: string;
};
export type Alert = {
  id: string;
  athleteId: string;
  region: string;
  consecutive: number;
  loadIncrease: number;
  sleepAverage: number;
  isNew: boolean;
  resolved: boolean;
};
export type Providencia = {
  id: string;
  athleteId: string;
  action: string;
  note: string;
  guidance: string;
  published: boolean;
  date: string;
};
export type Consent = { athleteId: string; cycle: boolean; nutrition?: boolean };
export type ShareGrant = { athleteId: string; profile: Profile; functional: boolean };
export type ClubShareSections = {
  injuries: boolean;
  treatments: boolean;
  evaluations: boolean;
  recommendations: boolean;
  cycle: boolean;
};
export type ClubShare = {
  id: string;
  athleteId: string;
  club: string;
  professionals: string[];
  sections: ClubShareSections;
  validUntil: string;
  createdAt: string;
  revokedAt?: string;
};
export type AccessLog = {
  id: string;
  athleteId: string;
  viewer: string;
  dataViewed: string;
  accessedAt: string;
  event: "viewed" | "granted" | "revoked" | "consent";
};
export type NutritionalRisk = {
  athleteId: string;
  risco: "Baixo" | "Atenção" | "Alto";
  confianca_pct: number;
};
export type NutritionDraft = {
  id: string;
  athleteId: string;
  atleta_nome?: string;
  nome_atleta?: string;
  risco: "Baixo" | "Atenção" | "Alto";
  rascunho_ia: string;
  status: "pendente" | "enviado";
};
export type ApprovedNutrition = {
  id: string;
  athleteId: string;
  texto_final: string;
  nutricionista: string;
  date: string;
};

export type RedsRiskLevel = "Baixo" | "Atenção" | "Alto";
export type NutritionWeekPhase = "treino_regenerativo" | "carga_intensa" | "pre_jogo" | "jogo_pos_jogo";
export type CycleNutritionPhase = "menstrual" | "folicular" | "ovulatoria" | "lutea";

export type NutritionPhasePlan = {
  phase: NutritionWeekPhase;
  label: string;
  foco: string;
  preTreino: string;
  posTreino: string;
  hidratacao: string;
};

export type CycleNutritionGuidance = {
  phase: CycleNutritionPhase;
  label: string;
  guidance: string;
};

export type NutritionPlan = {
  athleteId: string;
  hydrationTargetMl: number;
  hydrationAdherencePct: number;
  redsRisk: RedsRiskLevel;
  redsReason: string;
  energyAvailability: "adequada" | "em atenção" | "baixa";
  weekPlans: NutritionPhasePlan[];
  cycleGuidance: CycleNutritionGuidance[];
  publishedAt?: string;
  publishedBy?: string;
  approvedByAI?: boolean;
  publishedText?: string;
  activePhase: NutritionWeekPhase;
  logisticNote?: string;
  logisticPublishedAt?: string;
};

export type DemoState = {
  athletes: Athlete[];
  nutritionalRisk?: NutritionalRisk;
  approvedNutrition?: ApprovedNutrition[];
  nutritionPlans?: NutritionPlan[];
  checkIns: CheckIn[];
  injuries: Injury[];
  clinicalRecords: ClinicalRecord[];
  alerts: Alert[];
  providencias: Providencia[];
  consents: Consent[];
  grants: ShareGrant[];
  clubShares: ClubShare[];
  accessLog: AccessLog[];
};

export type SanitizedAlert = Pick<Alert, "id" | "athleteId" | "isNew" | "resolved">;
export type FunctionalProvidencia = {
  id: string;
  athleteId: string;
  guidance: string;
  action: string;
  date: string;
};
export type CoachProfileView = {
  athletes: Athlete[];
  functional: FunctionalProvidencia[];
  alerts: SanitizedAlert[];
};
export type HealthProfileView = {
  athletes: Athlete[];
  functional: FunctionalProvidencia[];
  alerts: Alert[];
  checkIns: CheckIn[];
  injuries: Injury[];
  clinicalRecords: ClinicalRecord[];
  providencias: Providencia[];
  consents: Consent[];
  nutritionPlans: NutritionPlan[];
};
export type AthleteProfileView = {
  athletes: Athlete[];
  functional: FunctionalProvidencia[];
  alerts: Alert[];
  checkIns: CheckIn[];
  injuries: Injury[];
  clinicalRecords: ClinicalRecord[];
  providencias: Providencia[];
  consents: Consent[];
  nutritionPlans: NutritionPlan[];
};
const baseWeekPlans: NutritionPhasePlan[] = [
  {
    phase: "treino_regenerativo",
    label: "Treino regenerativo",
    foco: "Repor energia com regularidade e apoiar a recuperação muscular sem restrição.",
    preTreino: "Lanche leve 60–90 min antes: fruta + fonte de carboidrato (pão, tapioca ou aveia) e água.",
    posTreino: "Até 60 min após: carboidrato + proteína (ex.: iogurte com fruta, sanduíche natural) para recuperação.",
    hidratacao: "Distribuir líquidos ao longo do dia; incluir água ou bebida com eletrólitos se houver suor.",
  },
  {
    phase: "carga_intensa",
    label: "Carga intensa",
    foco: "Aumentar energia disponível antes e depois da sessão para proteger desempenho e recuperação.",
    preTreino: "Refeição completa 2–3 h antes (carboidrato + proteína + cor). Reforço leve 30–45 min antes se necessário.",
    posTreino: "Priorizar refeição de recuperação em até 1 h: carboidrato + proteína + alimento colorido.",
    hidratacao: "Aumentar oferta de líquidos nas 24 h do treino; meta fracionada antes, durante e após.",
  },
  {
    phase: "pre_jogo",
    label: "Pré-jogo",
    foco: "Garantir energia disponível e conforto gastrointestinal, com rotina alimentar conhecida.",
    preTreino: "Refeição pré-jogo familiar 3–4 h antes; lanche simples 60 min antes (banana, pão, suco).",
    posTreino: "Recuperação imediata após o jogo: carboidrato fácil + proteína + líquidos.",
    hidratacao: "Começar a hidratação no dia anterior; 500 ml nas 2 h antes e pequenos goles no aquecimento.",
  },
  {
    phase: "jogo_pos_jogo",
    label: "Jogo / Pós-jogo",
    foco: "Recuperação rápida: reposição de energia, proteína e líquidos após esforço de jogo.",
    preTreino: "Se houver treino leve, manter lanche com carboidrato e hidratação regular.",
    posTreino: "Nos 30–60 min pós-jogo: refeição/lanches com carboidrato + proteína; jantar completo na sequência.",
    hidratacao: "Repor líquidos gradualmente após o jogo; observar cor da urina e sede ao longo do dia.",
  },
];

const baseCycleGuidance: CycleNutritionGuidance[] = [
  { phase: "menstrual", label: "Fase menstrual", guidance: "Priorizar energia disponível regular, ferro alimentar (feijão, carnes, folhas escuras) e vitamina C nas refeições. Respeitar fadiga com refeições menores e frequentes." },
  { phase: "folicular", label: "Fase folicular", guidance: "Boa janela para variar refeições completas e carboidratos de qualidade ao redor do treino, mantendo proteína em todas as refeições." },
  { phase: "ovulatoria", label: "Fase ovulatória", guidance: "Manter hidratação reforçada e refeições leves pré-treino; incluir fibras e cores no prato para suporte de recuperação." },
  { phase: "lutea", label: "Fase lútea", guidance: "Aumentar atenção à energia disponível e carboidratos complexos; lanches planejados podem reduzir queda de energia e melhorar recuperação." },
];

export const NUTRITIONIST_NAME = "Nut. Sofia Ribeiro";
export const NUTRITIONIST_ROLE = "Nutricionista Esportiva";

export function createSeed(): DemoState {
  return {
    athletes: [
      {
        id: "camila",
        name: "Camila S.",
        initials: "CS",
        number: "07",
        position: "Meio-campista",
        status: "Atenção",
        availability: "Treino adaptado",
        load: 124,
        functional: "Revisar carga e priorizar a recuperação",
        updated: "Hoje, 08:15",
      },
      {
        id: "beatriz",
        name: "Beatriz M.",
        initials: "BM",
        number: "10",
        position: "Atacante",
        status: "Estável",
        availability: "Disponível",
        load: 92,
        functional: "Pronta para o planejamento da semana",
        updated: "Hoje, 08:02",
      },
      {
        id: "larissa",
        name: "Larissa P.",
        initials: "LP",
        number: "04",
        position: "Zagueira",
        status: "Em acompanhamento",
        availability: "Treino adaptado",
        load: 68,
        functional: "Retorno progressivo às atividades",
        updated: "Hoje, 07:54",
      },
      {
        id: "dandara",
        name: "Dandara L.",
        initials: "DL",
        number: "11",
        position: "Ponta",
        status: "Avaliação necessária",
        availability: "Em avaliação",
        load: 112,
        functional: "Priorizar recuperação antes de avançar a carga",
        updated: "Hoje, 07:48",
      },
    ],
    checkIns: Array.from({ length: 14 }, (_, i) => ({
      id: `seed-${i}`,
      athleteId: "camila",
      day: `${23 + i > 30 ? 23 + i - 30 : 23 + i}/${23 + i > 30 ? "12" : "11"}`,
      energy: 3,
      fatigue: [2, 3, 2, 3, 2, 3, 3, 4, 3, 4, 3, 4, 4, 4][i] ?? 3,
      recovery: 2,
      sleep: [6.5, 6, 5.5, 6, 5, 6, 5.5, 5, 6, 5.5, 5.5, 5, 5.5, 6.33][i] ?? 5.67,
      region: i >= 12 ? "coxa direita" : "",
      pain: i >= 12 ? 4 : 0,
      cycle: "",
    })),
    injuries: [
      {
        id: "injury-1",
        athleteId: "camila",
        date: "12 mar 2025",
        region: "coxa direita",
        description: "Lesão muscular na coxa direita",
        treatment: "Fisioterapia e retorno gradual. Tratamento concluído em maio de 2025.",
      },
      {
        id: "injury-2",
        athleteId: "larissa",
        date: "18 out 2026",
        region: "tornozelo",
        description: "Entorse de tornozelo",
        treatment: "Fisioterapia em andamento; retorno progressivo.",
      },
    ],
    clinicalRecords: [],
    alerts: [],
    providencias: [
      {
        id: "seed-guidance",
        athleteId: "camila",
        action: "Revisar a carga de treino",
        note: "Orientação preventiva da fisioterapia.",
        guidance: "Treino adaptado por 7 dias.",
        published: true,
        date: "04 dez · 14:30",
      },
    ],
    consents: [
      { athleteId: "camila", cycle: false, nutrition: true },
      { athleteId: "beatriz", cycle: true, nutrition: false },
      { athleteId: "larissa", cycle: false, nutrition: true },
      { athleteId: "dandara", cycle: false, nutrition: true },
    ],
    nutritionPlans: [
      {
        athleteId: "camila",
        hydrationTargetMl: 2800,
        hydrationAdherencePct: 62,
        redsRisk: "Atenção",
        redsReason: "Energia disponível em atenção + fadiga alta recente + sono curto. Priorizar regularidade alimentar e recuperação.",
        energyAvailability: "em atenção",
        activePhase: "carga_intensa",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "beatriz",
        hydrationTargetMl: 2600,
        hydrationAdherencePct: 88,
        redsRisk: "Baixo",
        redsReason: "Boa energia disponível, recuperação estável e adesão hídrica consistente.",
        energyAvailability: "adequada",
        activePhase: "treino_regenerativo",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "larissa",
        hydrationTargetMl: 2500,
        hydrationAdherencePct: 74,
        redsRisk: "Atenção",
        redsReason: "Retorno progressivo com energia oscilante; manter energia disponível e hidratação para apoiar recuperação.",
        energyAvailability: "em atenção",
        activePhase: "pre_jogo",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "dandara",
        hydrationTargetMl: 3000,
        hydrationAdherencePct: 48,
        redsRisk: "Alto",
        redsReason: "Combinação de baixa energia disponível, fadiga alta e queda de recuperação. Reforçar oferta energética e hidratação (sinal preventivo de RED-S).",
        energyAvailability: "baixa",
        activePhase: "jogo_pos_jogo",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
    ],
    grants: [{ athleteId: "camila", profile: "coach", functional: true }],
    clubShares: [],
    accessLog: [],
  };
}
export function updateCycleConsent(state: DemoState, athleteId: string, cycle: boolean): DemoState {
  const consent = state.consents.find((item) => item.athleteId === athleteId);
  return {
    ...state,
    consents: consent
      ? state.consents.map((item) => (item.athleteId === athleteId ? { ...item, cycle } : item))
      : [...state.consents, { athleteId, cycle }],
  };
}
export function addClubShare(state: DemoState, share: ClubShare): DemoState {
  return {
    ...state,
    clubShares: [...state.clubShares, share],
    accessLog: [
      ...state.accessLog,
      {
        id: `access-${share.id}`,
        athleteId: share.athleteId,
        viewer: share.club,
        dataViewed: `Acesso concedido a ${share.professionals.join(", ")}`,
        accessedAt: share.createdAt,
        event: "granted",
      },
    ],
  };
}
export function revokeClubShare(state: DemoState, shareId: string, revokedAt: string): DemoState {
  const share = state.clubShares.find((item) => item.id === shareId);
  if (!share || share.revokedAt) return state;
  return {
    ...state,
    clubShares: state.clubShares.map((item) =>
      item.id === shareId ? { ...item, revokedAt } : item,
    ),
    accessLog: [
      ...state.accessLog,
      {
        id: `revoke-${shareId}`,
        athleteId: share.athleteId,
        viewer: share.club,
        dataViewed: "Acesso revogado",
        accessedAt: revokedAt,
        event: "revoked",
      },
    ],
  };
}
export function addAccessLog(state: DemoState, entry: AccessLog): DemoState {
  return { ...state, accessLog: [...state.accessLog, entry] };
}
export function evaluateAlert(
  state: DemoState,
  athleteId: string,
): Omit<Alert, "id" | "isNew" | "resolved"> | null {
  const athlete = state.athletes.find((a) => a.id === athleteId);
  const checks = state.checkIns.filter((c) => c.athleteId === athleteId);
  const lastThree = checks.slice(-3);
  const first = lastThree[0];
  if (!athlete || lastThree.length !== 3 || !first) return null;
  const reportedRegions = (check: CheckIn) => check.regions ?? (check.region ? [check.region] : []);
  const firstRegions = reportedRegions(first).filter(
    (region) => (first.pains?.[region] ?? (first.region === region ? first.pain : 0)) > 0,
  );
  const recurringRegion = firstRegions.find((region) =>
    lastThree.every(
      (check) =>
        reportedRegions(check).includes(region) &&
        (check.pains?.[region] ?? (check.region === region ? check.pain : 0)) > 0,
    ),
  );
  if (!recurringRegion) return null;
  const recent = checks.slice(-14);
  const sleepAverage = recent.reduce((sum, c) => sum + c.sleep, 0) / recent.length;
  const loadIncrease = athlete.load - 100;
  if (loadIncrease < 20 || sleepAverage >= 6) return null;
  return { athleteId, region: recurringRegion, consecutive: 3, loadIncrease, sleepAverage };
}
export function submitCheckIn(state: DemoState, checkIn: CheckIn): DemoState {
  const next = {
    ...state,
    checkIns: [...state.checkIns, checkIn],
    athletes: state.athletes.map((a) =>
      a.id === checkIn.athleteId ? { ...a, updated: "Agora" } : a,
    ),
  };
  const result = evaluateAlert(next, checkIn.athleteId);
  if (result && !next.alerts.some((a) => a.athleteId === checkIn.athleteId && !a.resolved))
    return {
      ...next,
      alerts: [
        ...next.alerts,
        { ...result, id: `alert-${checkIn.id}`, isNew: true, resolved: false },
      ],
    };
  return next;
}
export function saveProvidencia(state: DemoState, item: Providencia): DemoState {
  return {
    ...state,
    providencias: [...state.providencias, item],
    athletes: state.athletes.map((a) =>
      a.id === item.athleteId
        ? {
            ...a,
            status: "Em acompanhamento",
            availability: "Treino adaptado",
            functional: item.published ? item.guidance : a.functional,
            updated: "Agora",
          }
        : a,
    ),
    alerts: state.alerts.map((a) =>
      a.athleteId === item.athleteId ? { ...a, isNew: false, resolved: true } : a,
    ),
  };
}
export function saveClinicalRecord(
  state: DemoState,
  record: ClinicalRecord,
  update: Pick<Athlete, "status" | "availability" | "load" | "functional">,
  publishedGuidance?: Providencia,
): DemoState {
  return {
    ...state,
    clinicalRecords: [...state.clinicalRecords, record],
    providencias: publishedGuidance
      ? [...state.providencias, publishedGuidance]
      : state.providencias,
    athletes: state.athletes.map((athlete) =>
      athlete.id === record.athleteId ? { ...athlete, ...update, updated: "Agora" } : athlete,
    ),
  };
}
export function selectForProfile(
  state: DemoState,
  profile: "coach",
  athleteId?: string,
): CoachProfileView;
export function selectForProfile(
  state: DemoState,
  profile: "health",
  athleteId?: string,
): HealthProfileView;
export function selectForProfile(
  state: DemoState,
  profile: "athlete",
  athleteId?: string,
): AthleteProfileView;
export function selectForProfile(
  state: DemoState,
  profile: Profile,
  athleteId = "camila",
): CoachProfileView | HealthProfileView | AthleteProfileView {
  const athletes =
    profile === "athlete" ? state.athletes.filter((a) => a.id === athleteId) : state.athletes;
  const functional: FunctionalProvidencia[] = state.providencias
    .filter((p) => p.published && (profile !== "athlete" || p.athleteId === athleteId))
    .map(({ id, athleteId: idAthlete, guidance, action, date }) => ({
      id,
      athleteId: idAthlete,
      guidance,
      action,
      date,
    }));

  if (profile === "coach") {
    const alerts: SanitizedAlert[] = state.alerts.map(
      ({ id, athleteId: idAthlete, isNew, resolved }) => ({
        id,
        athleteId: idAthlete,
        isNew,
        resolved,
      }),
    );
    return { athletes, functional, alerts };
  }

  const sanitizeCycle = (checkIn: CheckIn): CheckIn => {
    const consented = state.consents.some((s) => s.athleteId === checkIn.athleteId && s.cycle);
    if (profile === "athlete" || consented) return checkIn;

    return {
      id: checkIn.id,
      athleteId: checkIn.athleteId,
      day: checkIn.day,
      energy: checkIn.energy,
      fatigue: checkIn.fatigue,
      recovery: checkIn.recovery,
      sleep: checkIn.sleep,
      region: checkIn.region,
      pain: checkIn.pain,
      cycle: "",
      ...(checkIn.regions ? { regions: checkIn.regions } : {}),
      ...(checkIn.pains ? { pains: checkIn.pains } : {}),
      ...(checkIn.otherRegion ? { otherRegion: checkIn.otherRegion } : {}),
      ...(checkIn.energyObservation ? { energyObservation: checkIn.energyObservation } : {}),
      ...(checkIn.fatigueObservation ? { fatigueObservation: checkIn.fatigueObservation } : {}),
      ...(checkIn.recoveryObservation ? { recoveryObservation: checkIn.recoveryObservation } : {}),
      ...(checkIn.sleepSource ? { sleepSource: checkIn.sleepSource } : {}),
      ...(checkIn.sleepSyncedAt ? { sleepSyncedAt: checkIn.sleepSyncedAt } : {}),
    };
  };

  const checkIns = state.checkIns
    .filter((c) => profile === "health" || c.athleteId === athleteId)
    .map(sanitizeCycle);

  const nutritionPlans = (state.nutritionPlans ?? []).filter(
    (plan) => profile === "health" || plan.athleteId === athleteId,
  );

  return {
    athletes,
    functional,
    alerts: state.alerts.filter((a) => profile === "health" || a.athleteId === athleteId),
    checkIns,
    injuries: state.injuries.filter((i) => profile === "health" || i.athleteId === athleteId),
    clinicalRecords: state.clinicalRecords.filter((record) => record.athleteId === athleteId),
    providencias: state.providencias.filter(
      (p) => profile === "health" || p.athleteId === athleteId,
    ),
    consents: state.consents.filter((c) => profile === "health" || c.athleteId === athleteId),
    nutritionPlans,
  };
}
export function sleepLabel(hours: number) {
  const total = Math.round(hours * 60);
  return `${Math.floor(total / 60)}h${String(total % 60).padStart(2, "0")}`;
}

export function hasNutritionCycleConsent(state: DemoState, athleteId: string) {
  return state.consents.some((c) => c.athleteId === athleteId && c.nutrition === true);
}

export function hasClinicalCycleConsent(state: DemoState, athleteId: string) {
  return state.consents.some((c) => c.athleteId === athleteId && c.cycle === true);
}

export function publishNutritionPlan(
  state: DemoState,
  athleteId: string,
  patch: Partial<Omit<NutritionPlan, "athleteId">> & {
    publishedText?: string | undefined;
    approvedByAI?: boolean | undefined;
    logisticNoteForStaff?: string | undefined;
  },
): DemoState {
  const existing = (state.nutritionPlans ?? []).find((plan) => plan.athleteId === athleteId);
  const base: NutritionPlan = existing ?? {
    athleteId,
    hydrationTargetMl: 2600,
    hydrationAdherencePct: 0,
    redsRisk: "Baixo",
    redsReason: "Sem sinal preventivo identificado no momento.",
    energyAvailability: "adequada",
    activePhase: "treino_regenerativo",
    weekPlans: baseWeekPlans,
    cycleGuidance: baseCycleGuidance,
  };
  const now = "Hoje · agora";
  const { logisticNoteForStaff, publishedText, approvedByAI, ...planPatch } = patch;
  const nextPlan: NutritionPlan = {
    ...base,
    ...planPatch,
    athleteId,
    ...(publishedText ? { publishedAt: now, publishedBy: NUTRITIONIST_NAME, publishedText } : {}),
    ...(approvedByAI !== undefined ? { approvedByAI } : {}),
    ...(logisticNoteForStaff ? { logisticNote: logisticNoteForStaff, logisticPublishedAt: now } : {}),
  };

  const plans = (state.nutritionPlans ?? []).some((plan) => plan.athleteId === athleteId)
    ? (state.nutritionPlans ?? []).map((plan) => (plan.athleteId === athleteId ? nextPlan : plan))
    : [...(state.nutritionPlans ?? []), nextPlan];

  const logisticProvidencia: Providencia | null = logisticNoteForStaff
    ? {
        id: `logistic-${athleteId}-${Date.now()}`,
        athleteId,
        action: "Orientação logística de nutrição",
        note: "Orientação logística publicada pela nutrição (sem dados clínicos).",
        guidance: logisticNoteForStaff,
        published: true,
        date: now,
      }
    : null;

  return {
    ...state,
    nutritionPlans: plans,
    providencias: logisticProvidencia ? [...state.providencias, logisticProvidencia] : state.providencias,
  };
}
