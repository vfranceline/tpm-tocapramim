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
export type Consent = { athleteId: string; cycle: boolean };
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
  athletes: Athlete[];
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
      },
    ],
    consents: [
      { athleteId: "camila", cycle: false },
      { athleteId: "beatriz", cycle: false },
      { athleteId: "larissa", cycle: false },
      { athleteId: "dandara", cycle: false },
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

  return {
    athletes,
    functional,
    alerts: state.alerts.filter((a) => profile === "health" || a.athleteId === athleteId),
    checkIns,
    injuries: state.injuries.filter((i) => profile === "health" || i.athleteId === athleteId),
    clinicalRecords: state.clinicalRecords.filter(
      (record) => profile === "health" || record.athleteId === athleteId,
    ),
    providencias: state.providencias.filter(
      (p) => profile === "health" || p.athleteId === athleteId,
    ),
    consents: state.consents.filter((c) => profile === "health" || c.athleteId === athleteId),
  };
}
export function sleepLabel(hours: number) {
  const total = Math.round(hours * 60);
  return `${Math.floor(total / 60)}h${String(total % 60).padStart(2, "0")}`;
}
