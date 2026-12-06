export type Profile = "athlete" | "coach" | "medical-physio" | "psychology" | "nutrition";
export type HealthSpecialtyKey = "physio" | "medical" | "psychology" | "nutrition";
export type CycleSpecialty = "medicalPhysio" | "psychology" | "nutrition";
export type CycleConsentMatrix = Record<CycleSpecialty, boolean>;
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
  hydrationMl?: number;
  emotionalState?: string;
  mentalFatigue?: number;
  preGameStress?: number;
  nutritionQuestion?: string;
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
export type PsychologyRecord = {
  id: string;
  athleteId: string;
  date: string;
  authorName: string;
  emotionalIndicators: string[];
  preGameStress?: number;
  confidentialNotes: string;
  followUp?: string;
};
export type NutritionPlan = {
  id: string;
  athleteId: string;
  date: string;
  authorName: string;
  title: string;
  plan: string;
  athleteQuestion?: string;
};
export type HydrationLog = {
  id: string;
  athleteId: string;
  date: string;
  amountMl: number;
  note?: string;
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
  authorRole: Profile;
  authorName: string;
  authorSpecialty?: string;
};
export type Consent = { athleteId: string; cycle: CycleConsentMatrix };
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
export type DemoState = {
  schemaVersion: 2;
  athletes: Athlete[];
  checkIns: CheckIn[];
  injuries: Injury[];
  clinicalRecords: ClinicalRecord[];
  psychologyRecords: PsychologyRecord[];
  nutritionPlans: NutritionPlan[];
  hydrationLogs: HydrationLog[];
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
  authorName?: string;
  authorSpecialty?: string;
};
export type AthleteIdentity = Pick<Athlete, "id" | "name" | "initials">;
export type NutritionAthleteIdentity = Pick<
  Athlete,
  "id" | "name" | "initials" | "number" | "position"
>;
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
};
export type MedicalPhysioCheckIn = Omit<
  CheckIn,
  "emotionalState" | "mentalFatigue" | "preGameStress" | "nutritionQuestion" | "hydrationMl"
>;
export type MedicalPhysioProfileView = Omit<HealthProfileView, "checkIns"> & {
  checkIns: MedicalPhysioCheckIn[];
};
export type PsychologyCheckIn = Pick<
  CheckIn,
  | "id"
  | "athleteId"
  | "day"
  | "sleep"
  | "fatigue"
  | "emotionalState"
  | "mentalFatigue"
  | "preGameStress"
  | "cycle"
  | "cyclePhase"
  | "cycleSymptoms"
  | "cycleIntensity"
  | "cycleOther"
>;
export type PsychologyProfileView = {
  athletes: AthleteIdentity[];
  checkIns: PsychologyCheckIn[];
  psychologyRecords: PsychologyRecord[];
  consents: Consent[];
};
export type NutritionCheckIn = Pick<
  CheckIn,
  | "id"
  | "athleteId"
  | "day"
  | "energy"
  | "recovery"
  | "cycle"
  | "cyclePhase"
  | "cycleSymptoms"
  | "cycleIntensity"
  | "cycleOther"
  | "hydrationMl"
  | "nutritionQuestion"
>;
export type NutritionProfileView = {
  athletes: NutritionAthleteIdentity[];
  checkIns: NutritionCheckIn[];
  nutritionPlans: NutritionPlan[];
  hydrationLogs: HydrationLog[];
  consents: Consent[];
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
  psychologyRecords: PsychologyRecord[];
  nutritionPlans: NutritionPlan[];
  hydrationLogs: HydrationLog[];
};
function createAthleteCheckIns(
  athleteId: string,
  config: {
    energy: number;
    fatigue: number | number[];
    recovery: number | ((index: number) => number);
    sleep: number | number[];
    region?: (index: number) => string;
    pain?: (index: number) => number;
  },
): CheckIn[] {
  return Array.from({ length: 14 }, (_, i) => {
    const dayNum = 23 + i > 30 ? 23 + i - 30 : 23 + i;
    const month = 23 + i > 30 ? "12" : "11";
    const fatigue = Array.isArray(config.fatigue) ? (config.fatigue[i] ?? 3) : config.fatigue;
    const sleep = Array.isArray(config.sleep) ? (config.sleep[i] ?? 6) : config.sleep;
    const recovery = typeof config.recovery === "function" ? config.recovery(i) : config.recovery;
    return {
      id: `seed-${athleteId}-${i}`,
      athleteId,
      day: `${dayNum}/${month}`,
      energy: config.energy,
      fatigue,
      recovery,
      sleep,
      region: config.region ? config.region(i) : "",
      pain: config.pain ? config.pain(i) : 0,
      cycle: "",
    };
  });
}

export function createSeed(): DemoState {
  return {
    schemaVersion: 2,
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
    checkIns: [
      ...createAthleteCheckIns("camila", {
        energy: 3,
        fatigue: [2, 3, 2, 3, 2, 3, 3, 4, 3, 4, 3, 4, 4, 4],
        recovery: 2,
        sleep: [6.5, 6, 5.5, 6, 5, 6, 5.5, 5, 6, 5.5, 5.5, 5, 5.5, 6.33],
        region: (i) => (i >= 11 ? "coxa direita" : ""),
        pain: (i) => (i >= 11 ? 4 : 0),
      }),
      ...createAthleteCheckIns("beatriz", {
        energy: 4,
        fatigue: 2,
        recovery: 4,
        sleep: 7.5,
      }),
      ...createAthleteCheckIns("larissa", {
        energy: 3,
        fatigue: 3,
        recovery: 3,
        sleep: 7,
        region: (i) => (i >= 12 ? "tornozelo" : ""),
        pain: (i) => (i >= 12 ? 2 : 0),
      }),
      ...createAthleteCheckIns("dandara", {
        energy: 2,
        fatigue: 4,
        recovery: (i) => (i >= 11 ? 1 : 2),
        sleep: 5.6,
        region: (i) => (i >= 11 ? "posterior da coxa" : ""),
        pain: (i) => (i >= 11 ? 5 : 0),
      }),
    ],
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
    psychologyRecords: [],
    nutritionPlans: [],
    hydrationLogs: [],
    alerts: [
      {
        id: "seed-alert-camila",
        athleteId: "camila",
        region: "coxa direita",
        consecutive: 3,
        loadIncrease: 24,
        sleepAverage: 5.67,
        isNew: true,
        resolved: false,
      },
      {
        id: "seed-alert-dandara",
        athleteId: "dandara",
        region: "posterior da coxa",
        consecutive: 3,
        loadIncrease: 12,
        sleepAverage: 5.6,
        isNew: true,
        resolved: false,
      },
    ],
    providencias: [
      {
        id: "seed-guidance",
        athleteId: "camila",
        action: "Revisar a carga de treino",
        note: "Orientação preventiva da fisioterapia.",
        guidance: "Treino adaptado por 7 dias.",
        published: true,
        date: "04 dez · 14:30",
        authorRole: "medical-physio",
        authorName: "Dra. Helena Duarte",
        authorSpecialty: "Fisioterapia",
      },
    ],
    consents: [
      {
        athleteId: "camila",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
      {
        athleteId: "beatriz",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
      {
        athleteId: "larissa",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
      {
        athleteId: "dandara",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
    ],
    grants: [
      { athleteId: "camila", profile: "coach", functional: true },
      { athleteId: "beatriz", profile: "coach", functional: true },
      { athleteId: "larissa", profile: "coach", functional: true },
      { athleteId: "dandara", profile: "coach", functional: true },
    ],
    clubShares: [],
    accessLog: [],
  };
}
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isArrayOfObjects(value: unknown): value is Record<string, unknown>[] {
  return Array.isArray(value) && value.every(isObject);
}
export function migrateDemoState(payload: unknown, fromVersion: 1 | 2): DemoState | null {
  if (!isObject(payload)) return null;
  const requiredArrays = [
    "athletes",
    "checkIns",
    "injuries",
    "alerts",
    "providencias",
    "consents",
    "grants",
  ];
  if (!requiredArrays.every((key) => isArrayOfObjects(payload[key]))) return null;

  const legacy = payload as Record<string, unknown>;
  const consents = (legacy["consents"] as Record<string, unknown>[]).map((consent) => {
    const rawCycle = consent["cycle"];
    if (typeof rawCycle === "boolean") {
      if (fromVersion === 2) return null;
      return {
        athleteId: consent["athleteId"],
        cycle: { medicalPhysio: rawCycle, psychology: false, nutrition: false },
      };
    }
    if (isObject(rawCycle)) {
      if (
        fromVersion === 2 &&
        !["medicalPhysio", "psychology", "nutrition"].every(
          (key) => typeof rawCycle[key] === "boolean",
        )
      )
        return null;
      return {
        athleteId: consent["athleteId"],
        cycle: {
          medicalPhysio: rawCycle["medicalPhysio"] === true,
          psychology: rawCycle["psychology"] === true,
          nutrition: rawCycle["nutrition"] === true,
        },
      };
    }
    return null;
  });
  if (
    consents.some(
      (consent) =>
        !consent ||
        typeof consent.athleteId !== "string" ||
        !consent.cycle ||
        typeof consent.cycle !== "object",
    )
  )
    return null;

  const grants = (legacy["grants"] as Record<string, unknown>[]).map((grant) => {
    const profile = grant["profile"];
    return {
      ...grant,
      profile: profile === "health" ? "medical-physio" : profile,
    } as Record<string, unknown>;
  });
  if (
    grants.some(
      (grant) =>
        typeof grant["athleteId"] !== "string" ||
        !["athlete", "coach", "medical-physio", "psychology", "nutrition"].includes(
          String(grant["profile"]),
        ) ||
        typeof grant["functional"] !== "boolean",
    )
  )
    return null;
  const athletes = legacy["athletes"] as Record<string, unknown>[];
  const checkIns = legacy["checkIns"] as Record<string, unknown>[];
  const injuries = legacy["injuries"] as Record<string, unknown>[];
  const alerts = legacy["alerts"] as Record<string, unknown>[];
  const providencias = legacy["providencias"] as Record<string, unknown>[];
  if (
    athletes.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["name"] !== "string" ||
        typeof item["status"] !== "string" ||
        typeof item["load"] !== "number",
    ) ||
    checkIns.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["day"] !== "string" ||
        typeof item["sleep"] !== "number" ||
        typeof item["cycle"] !== "string",
    ) ||
    injuries.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["description"] !== "string",
    ) ||
    alerts.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["region"] !== "string" ||
        typeof item["isNew"] !== "boolean",
    ) ||
    providencias.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["action"] !== "string" ||
        typeof item["published"] !== "boolean",
    )
  )
    return null;

  const optionalArrays = [
    "clinicalRecords",
    "psychologyRecords",
    "nutritionPlans",
    "hydrationLogs",
    "clubShares",
    "accessLog",
  ];
  for (const key of optionalArrays) {
    if (legacy[key] !== undefined && !isArrayOfObjects(legacy[key])) return null;
  }
  if (fromVersion === 2 && !optionalArrays.every((key) => isArrayOfObjects(legacy[key])))
    return null;
  const psychologyRecords = (legacy["psychologyRecords"] ?? []) as Record<string, unknown>[];
  const nutritionPlans = (legacy["nutritionPlans"] ?? []) as Record<string, unknown>[];
  const hydrationLogs = (legacy["hydrationLogs"] ?? []) as Record<string, unknown>[];
  const clubShares = (legacy["clubShares"] ?? []) as Record<string, unknown>[];
  const accessLog = (legacy["accessLog"] ?? []) as Record<string, unknown>[];
  const clinicalRecords = (legacy["clinicalRecords"] ?? []) as Record<string, unknown>[];
  if (
    clinicalRecords.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["title"] !== "string" ||
        typeof item["details"] !== "string",
    ) ||
    psychologyRecords.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["confidentialNotes"] !== "string",
    ) ||
    nutritionPlans.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["title"] !== "string" ||
        typeof item["plan"] !== "string",
    ) ||
    hydrationLogs.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["amountMl"] !== "number",
    ) ||
    clubShares.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["club"] !== "string" ||
        !Array.isArray(item["professionals"]),
    ) ||
    accessLog.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["viewer"] !== "string" ||
        typeof item["dataViewed"] !== "string",
    )
  )
    return null;
  if (fromVersion === 2 && legacy["schemaVersion"] !== 2) return null;

  return {
    schemaVersion: 2,
    athletes: legacy["athletes"] as Athlete[],
    checkIns: legacy["checkIns"] as CheckIn[],
    injuries: legacy["injuries"] as Injury[],
    clinicalRecords: clinicalRecords as ClinicalRecord[],
    psychologyRecords: psychologyRecords as PsychologyRecord[],
    nutritionPlans: nutritionPlans as NutritionPlan[],
    hydrationLogs: hydrationLogs as HydrationLog[],
    alerts: legacy["alerts"] as Alert[],
    providencias: providencias.map((item) => ({
      ...item,
      authorRole: item["authorRole"] ?? "medical-physio",
      authorName: item["authorName"] ?? "Profissional de saúde",
    })) as Providencia[],
    consents: consents as Consent[],
    grants: grants as ShareGrant[],
    clubShares: clubShares as ClubShare[],
    accessLog: accessLog as AccessLog[],
  };
}
export function updateCycleConsent(
  state: DemoState,
  athleteId: string,
  specialty: CycleSpecialty,
  allowed: boolean,
): DemoState {
  const consent = state.consents.find((item) => item.athleteId === athleteId);
  const cycle = consent?.cycle ?? {
    medicalPhysio: false,
    psychology: false,
    nutrition: false,
  };
  return {
    ...state,
    consents: consent
      ? state.consents.map((item) =>
          item.athleteId === athleteId
            ? { ...item, cycle: { ...cycle, [specialty]: allowed } }
            : item,
        )
      : [...state.consents, { athleteId, cycle: { ...cycle, [specialty]: allowed } }],
  };
}
export function savePsychologyRecord(state: DemoState, record: PsychologyRecord): DemoState {
  return { ...state, psychologyRecords: [...state.psychologyRecords, record] };
}
export function saveNutritionPlan(state: DemoState, plan: NutritionPlan): DemoState {
  return { ...state, nutritionPlans: [...state.nutritionPlans, plan] };
}
export function addHydrationLog(state: DemoState, log: HydrationLog): DemoState {
  return { ...state, hydrationLogs: [...state.hydrationLogs, log] };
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
  profile: "medical-physio",
  athleteId?: string,
): MedicalPhysioProfileView;
export function selectForProfile(
  state: DemoState,
  profile: "psychology",
  athleteId?: string,
): PsychologyProfileView;
export function selectForProfile(
  state: DemoState,
  profile: "nutrition",
  athleteId?: string,
): NutritionProfileView;
export function selectForProfile(
  state: DemoState,
  profile: "athlete",
  athleteId?: string,
): AthleteProfileView;
export function selectForProfile(
  state: DemoState,
  profile: "health",
  options: { specialty: "physio" | "medical"; athleteId?: string },
): MedicalPhysioProfileView;
export function selectForProfile(
  state: DemoState,
  profile: "health",
  options: { specialty: "psychology"; athleteId?: string },
): PsychologyProfileView;
export function selectForProfile(
  state: DemoState,
  profile: "health",
  options: { specialty: "nutrition"; athleteId?: string },
): NutritionProfileView;
export function selectForProfile(
  state: DemoState,
  profile: "health",
  options: { specialty: HealthSpecialtyKey; athleteId?: string },
): MedicalPhysioProfileView | PsychologyProfileView | NutritionProfileView;
export function selectForProfile(
  state: DemoState,
  profile: Profile | "health",
  athleteIdOrOptions: string | { specialty: HealthSpecialtyKey; athleteId?: string } = "camila",
):
  | CoachProfileView
  | MedicalPhysioProfileView
  | PsychologyProfileView
  | NutritionProfileView
  | AthleteProfileView {
  if (profile === "health") {
    const { specialty, athleteId = "camila" } =
      typeof athleteIdOrOptions === "object"
        ? athleteIdOrOptions
        : { specialty: "physio" as HealthSpecialtyKey, athleteId: athleteIdOrOptions };
    const mappedProfile: Exclude<Profile, "athlete" | "coach"> =
      specialty === "psychology"
        ? "psychology"
        : specialty === "nutrition"
          ? "nutrition"
          : "medical-physio";
    return selectForProfile(state, mappedProfile as never, athleteId);
  }
  const athleteId = typeof athleteIdOrOptions === "string" ? athleteIdOrOptions : "camila";
  const athletes =
    profile === "athlete" ? state.athletes.filter((a) => a.id === athleteId) : state.athletes;
  const functional: FunctionalProvidencia[] = state.providencias
    .filter((p) => p.published && (profile !== "athlete" || p.athleteId === athleteId))
    .map(({ id, athleteId: idAthlete, guidance, action, date, authorName, authorSpecialty }) => ({
      id,
      athleteId: idAthlete,
      guidance,
      action,
      date,
      ...(authorName ? { authorName } : {}),
      ...(authorSpecialty ? { authorSpecialty } : {}),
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
    const specialty: CycleSpecialty | null =
      profile === "medical-physio"
        ? "medicalPhysio"
        : profile === "psychology"
          ? "psychology"
          : profile === "nutrition"
            ? "nutrition"
            : null;
    const consented =
      profile === "athlete" ||
      (specialty !== null &&
        state.consents.some(
          (item) => item.athleteId === checkIn.athleteId && item.cycle[specialty],
        ));
    if (consented) return checkIn;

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
      ...(checkIn.hydrationMl !== undefined ? { hydrationMl: checkIn.hydrationMl } : {}),
      ...(checkIn.emotionalState ? { emotionalState: checkIn.emotionalState } : {}),
      ...(checkIn.mentalFatigue !== undefined ? { mentalFatigue: checkIn.mentalFatigue } : {}),
      ...(checkIn.preGameStress !== undefined ? { preGameStress: checkIn.preGameStress } : {}),
      ...(checkIn.nutritionQuestion ? { nutritionQuestion: checkIn.nutritionQuestion } : {}),
    };
  };

  const athleteChecks = state.checkIns
    .filter((c) => (profile === "athlete" ? c.athleteId === athleteId : true))
    .map(sanitizeCycle);
  const consentForProfile = state.consents
    .filter((item) => profile === "athlete" || item.athleteId === athleteId)
    .map((item) => {
      if (profile === "athlete") return item;
      const currentSpecialty =
        profile === "medical-physio"
          ? "medicalPhysio"
          : profile === "psychology"
            ? "psychology"
            : "nutrition";
      return {
        athleteId: item.athleteId,
        cycle: {
          medicalPhysio: currentSpecialty === "medicalPhysio" && item.cycle.medicalPhysio,
          psychology: currentSpecialty === "psychology" && item.cycle.psychology,
          nutrition: currentSpecialty === "nutrition" && item.cycle.nutrition,
        },
      };
    });
  const common = {
    athletes,
    functional,
  };
  if (profile === "medical-physio") {
    return {
      ...common,
      alerts: state.alerts,
      checkIns: athleteChecks.map(
        ({
          emotionalState: _emotionalState,
          mentalFatigue: _mentalFatigue,
          preGameStress: _preGameStress,
          nutritionQuestion: _nutritionQuestion,
          hydrationMl: _hydrationMl,
          ...checkIn
        }) => checkIn,
      ),
      injuries: state.injuries,
      clinicalRecords: state.clinicalRecords,
      providencias: state.providencias,
      consents: consentForProfile,
    };
  }
  if (profile === "psychology") {
    const checkIns = athleteChecks.map((checkIn) => ({
      id: checkIn.id,
      athleteId: checkIn.athleteId,
      day: checkIn.day,
      sleep: checkIn.sleep,
      fatigue: checkIn.fatigue,
      ...(checkIn.emotionalState ? { emotionalState: checkIn.emotionalState } : {}),
      ...(checkIn.mentalFatigue !== undefined ? { mentalFatigue: checkIn.mentalFatigue } : {}),
      ...(checkIn.preGameStress !== undefined ? { preGameStress: checkIn.preGameStress } : {}),
      cycle: checkIn.cycle,
      ...(checkIn.cyclePhase ? { cyclePhase: checkIn.cyclePhase } : {}),
      ...(checkIn.cycleSymptoms ? { cycleSymptoms: checkIn.cycleSymptoms } : {}),
      ...(checkIn.cycleIntensity !== undefined ? { cycleIntensity: checkIn.cycleIntensity } : {}),
      ...(checkIn.cycleOther ? { cycleOther: checkIn.cycleOther } : {}),
    }));
    return {
      athletes: athletes.map(({ id, name, initials }) => ({ id, name, initials })),
      checkIns,
      psychologyRecords: state.psychologyRecords,
      consents: consentForProfile,
    };
  }
  if (profile === "nutrition") {
    const checkIns = athleteChecks.map((checkIn) => ({
      id: checkIn.id,
      athleteId: checkIn.athleteId,
      day: checkIn.day,
      energy: checkIn.energy,
      recovery: checkIn.recovery,
      cycle: checkIn.cycle,
      ...(checkIn.cyclePhase ? { cyclePhase: checkIn.cyclePhase } : {}),
      ...(checkIn.cycleSymptoms ? { cycleSymptoms: checkIn.cycleSymptoms } : {}),
      ...(checkIn.cycleIntensity !== undefined ? { cycleIntensity: checkIn.cycleIntensity } : {}),
      ...(checkIn.cycleOther ? { cycleOther: checkIn.cycleOther } : {}),
      ...(checkIn.hydrationMl !== undefined ? { hydrationMl: checkIn.hydrationMl } : {}),
      ...(checkIn.nutritionQuestion ? { nutritionQuestion: checkIn.nutritionQuestion } : {}),
    }));
    return {
      athletes: athletes.map(({ id, name, initials, number, position }) => ({
        id,
        name,
        initials,
        number,
        position,
      })),
      checkIns,
      nutritionPlans: state.nutritionPlans,
      hydrationLogs: state.hydrationLogs,
      consents: consentForProfile,
    };
  }
  return {
    ...common,
    alerts: state.alerts.filter((a) => a.athleteId === athleteId),
    checkIns: athleteChecks.filter((checkIn) => checkIn.athleteId === athleteId),
    injuries: state.injuries.filter((i) => i.athleteId === athleteId),
    clinicalRecords: state.clinicalRecords.filter((record) => record.athleteId === athleteId),
    providencias: state.providencias.filter((p) => p.athleteId === athleteId),
    consents: consentForProfile,
    psychologyRecords: state.psychologyRecords.filter((record) => record.athleteId === athleteId),
    nutritionPlans: state.nutritionPlans.filter((plan) => plan.athleteId === athleteId),
    hydrationLogs: state.hydrationLogs.filter((log) => log.athleteId === athleteId),
  };
}
export function sleepLabel(hours: number) {
  const total = Math.round(hours * 60);
  return `${Math.floor(total / 60)}h${String(total % 60).padStart(2, "0")}`;
}
