export type Profile = "athlete" | "coach" | "medical-physio" | "psychology" | "nutrition";
export type HealthSpecialtyKey = "physio" | "medical" | "psychology" | "nutrition";
export type CycleSpecialty = "medicalPhysio" | "psychology" | "nutrition";
export type CycleConsentMatrix = Record<CycleSpecialty, boolean>;
export type HormonalFatigueImpact = 0 | 1 | 2 | 3;

export const HORMONAL_FATIGUE_IMPACT_LABELS: Record<HormonalFatigueImpact, string> = {
  0: "Nenhum",
  1: "Leve",
  2: "Moderado",
  3: "Intenso",
};

export type HormonalFatigueSignal = {
  athleteId: string;
  occurrences: number;
  windowSize: number;
  fatigueAverage: number;
  recoveryAverage: number;
  sleepAverage: number;
  latestPhase?: string;
  latestImpact?: HormonalFatigueImpact;
  latestImpactLabel?: string;
  summary: string;
  criteria: string[];
  recommendations: string[];
  disclaimer: string;
};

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
  hormonalFatigueImpact?: HormonalFatigueImpact;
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
  hydrationVolumeMl?: number;
  hydrationNote?: string;
  aiSuggestion?: string;
};
export type HydrationLog = {
  id: string;
  athleteId: string;
  date: string;
  amountMl: number;
  baselineMl?: number;
  note?: string;
};
export type NutritionAdherence = {
  id: string;
  athleteId: string;
  date: string;
  window: "recovery" | "pre-training" | "post-training";
  completed: boolean;
};
export type FoodWindow = "pre-training" | "post-training" | "daily";
export const FOOD_MEAL_SLOTS = [
  { id: "breakfast", label: "Café da manhã" },
  { id: "lunch", label: "Almoço" },
  { id: "snack", label: "Lanche" },
  { id: "dinner", label: "Jantar" },
  { id: "supper", label: "Ceia" },
] as const;
export type FoodMealSlot = (typeof FOOD_MEAL_SLOTS)[number]["id"];
export type FoodQuantityUnit =
  "unidade" | "g" | "ml" | "fatia" | "colher de sopa" | "copo" | "porção";
export type FoodPyramidGroup =
  | "Cereais, pães e tubérculos"
  | "Frutas"
  | "Verduras e legumes"
  | "Leite e derivados"
  | "Carnes e ovos"
  | "Leguminosas"
  | "Bebidas";
export const FOOD_PYRAMID_GROUP_ORDER: readonly FoodPyramidGroup[] = [
  "Cereais, pães e tubérculos",
  "Verduras e legumes",
  "Frutas",
  "Leguminosas",
  "Carnes e ovos",
  "Leite e derivados",
  "Bebidas",
];
export type FoodCatalogItem = {
  id: string;
  name: string;
  group: FoodPyramidGroup;
  window: FoodWindow;
  additionalWindows?: FoodWindow[];
  unit: Exclude<FoodQuantityUnit, "porção">;
};
export type FoodLogItem = {
  foodId: string;
  quantity?: number;
  unit?: FoodQuantityUnit;
};
export type FoodLog = {
  id: string;
  athleteId: string;
  date: string;
  window: FoodWindow;
  mealSlot?: FoodMealSlot;
  items: FoodLogItem[];
  customItem?: string;
};
export const FOOD_CATALOG: FoodCatalogItem[] = [
  {
    id: "banana",
    name: "Banana",
    group: "Frutas",
    window: "pre-training",
    additionalWindows: ["daily", "post-training"],
    unit: "unidade",
  },
  {
    id: "apple",
    name: "Maçã",
    group: "Frutas",
    window: "pre-training",
    additionalWindows: ["daily"],
    unit: "unidade",
  },
  {
    id: "papaya",
    name: "Mamão",
    group: "Frutas",
    window: "pre-training",
    additionalWindows: ["daily"],
    unit: "g",
  },
  {
    id: "orange",
    name: "Laranja",
    group: "Frutas",
    window: "pre-training",
    additionalWindows: ["daily"],
    unit: "unidade",
  },
  {
    id: "pear",
    name: "Pera",
    group: "Frutas",
    window: "pre-training",
    additionalWindows: ["daily"],
    unit: "unidade",
  },
  {
    id: "grapes",
    name: "Uvas",
    group: "Frutas",
    window: "daily",
    additionalWindows: ["pre-training"],
    unit: "g",
  },
  { id: "strawberry", name: "Morango", group: "Frutas", window: "daily", unit: "g" },
  { id: "mango", name: "Manga", group: "Frutas", window: "daily", unit: "g" },
  { id: "pineapple", name: "Abacaxi", group: "Frutas", window: "daily", unit: "g" },
  {
    id: "tapioca",
    name: "Tapioca",
    group: "Cereais, pães e tubérculos",
    window: "pre-training",
    additionalWindows: ["daily"],
    unit: "g",
  },
  {
    id: "wholegrain-bread",
    name: "Pão integral",
    group: "Cereais, pães e tubérculos",
    window: "pre-training",
    additionalWindows: ["daily"],
    unit: "fatia",
  },
  {
    id: "french-bread",
    name: "Pão francês",
    group: "Cereais, pães e tubérculos",
    window: "pre-training",
    additionalWindows: ["daily"],
    unit: "unidade",
  },
  {
    id: "toast",
    name: "Torrada",
    group: "Cereais, pães e tubérculos",
    window: "pre-training",
    additionalWindows: ["daily"],
    unit: "unidade",
  },
  {
    id: "couscous",
    name: "Cuscuz",
    group: "Cereais, pães e tubérculos",
    window: "daily",
    additionalWindows: ["pre-training", "post-training"],
    unit: "g",
  },
  {
    id: "granola",
    name: "Granola",
    group: "Cereais, pães e tubérculos",
    window: "daily",
    additionalWindows: ["pre-training"],
    unit: "g",
  },
  {
    id: "sweet-potato",
    name: "Batata-doce",
    group: "Cereais, pães e tubérculos",
    window: "daily",
    additionalWindows: ["pre-training", "post-training"],
    unit: "g",
  },
  {
    id: "cassava",
    name: "Mandioca",
    group: "Cereais, pães e tubérculos",
    window: "daily",
    additionalWindows: ["pre-training"],
    unit: "g",
  },
  {
    id: "pasta",
    name: "Macarrão",
    group: "Cereais, pães e tubérculos",
    window: "daily",
    unit: "g",
  },
  {
    id: "oats",
    name: "Aveia",
    group: "Cereais, pães e tubérculos",
    window: "post-training",
    additionalWindows: ["daily"],
    unit: "g",
  },
  {
    id: "yogurt",
    name: "Iogurte",
    group: "Leite e derivados",
    window: "post-training",
    additionalWindows: ["daily"],
    unit: "g",
  },
  {
    id: "milk",
    name: "Leite",
    group: "Leite e derivados",
    window: "post-training",
    additionalWindows: ["daily", "pre-training"],
    unit: "ml",
  },
  {
    id: "minas-cheese",
    name: "Queijo minas",
    group: "Leite e derivados",
    window: "daily",
    unit: "g",
  },
  {
    id: "rice",
    name: "Arroz",
    group: "Cereais, pães e tubérculos",
    window: "daily",
    additionalWindows: ["post-training"],
    unit: "g",
  },
  {
    id: "beans",
    name: "Feijão",
    group: "Leguminosas",
    window: "daily",
    additionalWindows: ["post-training"],
    unit: "g",
  },
  { id: "lentils", name: "Lentilha", group: "Leguminosas", window: "daily", unit: "g" },
  { id: "chickpeas", name: "Grão-de-bico", group: "Leguminosas", window: "daily", unit: "g" },
  {
    id: "chicken",
    name: "Frango",
    group: "Carnes e ovos",
    window: "daily",
    additionalWindows: ["post-training"],
    unit: "g",
  },
  {
    id: "egg",
    name: "Ovo",
    group: "Carnes e ovos",
    window: "daily",
    additionalWindows: ["post-training"],
    unit: "unidade",
  },
  {
    id: "fish",
    name: "Peixe",
    group: "Carnes e ovos",
    window: "daily",
    additionalWindows: ["post-training"],
    unit: "g",
  },
  {
    id: "beef",
    name: "Carne bovina",
    group: "Carnes e ovos",
    window: "daily",
    additionalWindows: ["post-training"],
    unit: "g",
  },
  {
    id: "tofu",
    name: "Tofu",
    group: "Leguminosas",
    window: "post-training",
    additionalWindows: ["daily"],
    unit: "g",
  },
  { id: "legumes", name: "Leguminosas", group: "Leguminosas", window: "daily", unit: "g" },
  {
    id: "dark-leafy-greens",
    name: "Folhas escuras",
    group: "Verduras e legumes",
    window: "daily",
    unit: "g",
  },
  { id: "tomato", name: "Tomate", group: "Verduras e legumes", window: "daily", unit: "g" },
  { id: "carrot", name: "Cenoura", group: "Verduras e legumes", window: "daily", unit: "g" },
  { id: "lettuce", name: "Alface", group: "Verduras e legumes", window: "daily", unit: "g" },
  { id: "broccoli", name: "Brócolis", group: "Verduras e legumes", window: "daily", unit: "g" },
  { id: "spinach", name: "Espinafre", group: "Verduras e legumes", window: "daily", unit: "g" },
  {
    id: "coconut-water",
    name: "Água de coco",
    group: "Bebidas",
    window: "daily",
    additionalWindows: ["pre-training", "post-training"],
    unit: "ml",
  },
  {
    id: "orange-juice",
    name: "Suco de laranja",
    group: "Bebidas",
    window: "daily",
    additionalWindows: ["pre-training", "post-training"],
    unit: "ml",
  },
  {
    id: "grape-juice",
    name: "Suco de uva",
    group: "Bebidas",
    window: "daily",
    additionalWindows: ["pre-training", "post-training"],
    unit: "ml",
  },
  {
    id: "apple-juice",
    name: "Suco de maçã",
    group: "Bebidas",
    window: "daily",
    additionalWindows: ["pre-training", "post-training"],
    unit: "ml",
  },
  {
    id: "watermelon-juice",
    name: "Suco de melancia",
    group: "Bebidas",
    window: "daily",
    additionalWindows: ["pre-training", "post-training"],
    unit: "ml",
  },
  {
    id: "isotonic-drink",
    name: "Bebida isotônica",
    group: "Bebidas",
    window: "daily",
    additionalWindows: ["pre-training", "post-training"],
    unit: "ml",
  },
  {
    id: "soy-drink",
    name: "Bebida de soja",
    group: "Bebidas",
    window: "daily",
    additionalWindows: ["pre-training", "post-training"],
    unit: "ml",
  },
  {
    id: "sparkling-water",
    name: "Água com gás",
    group: "Bebidas",
    window: "daily",
    additionalWindows: ["pre-training", "post-training"],
    unit: "ml",
  },
  {
    id: "water",
    name: "Água",
    group: "Bebidas",
    window: "daily",
    additionalWindows: ["pre-training", "post-training"],
    unit: "ml",
  },
];
export type NutritionQuestion = {
  id: string;
  athleteId: string;
  date: string;
  message: string;
  reply?: string;
  repliedAt?: string;
  responderName?: string;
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
  event: "viewed" | "granted" | "revoked" | "consent" | "exported";
};
export type NutritionalRisk = {
  athleteId: string;
  risco: "Baixo" | "Atenção" | "Alto";
  confianca_pct: number;
};
export type NutritionDraft = {
  id: string;
  backendId?: number;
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
export type NutritionWeekPhase =
  "treino_regenerativo" | "carga_intensa" | "pre_jogo" | "jogo_pos_jogo";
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

export type NutritionWeekPlan = {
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
  schemaVersion: 2;
  athletes: Athlete[];
  nutritionalRisk?: NutritionalRisk;
  approvedNutrition?: ApprovedNutrition[];
  nutritionWeekPlans: NutritionWeekPlan[];
  checkIns: CheckIn[];
  injuries: Injury[];
  clinicalRecords: ClinicalRecord[];
  psychologyRecords: PsychologyRecord[];
  nutritionPlans: NutritionPlan[];
  hydrationLogs: HydrationLog[];
  nutritionAdherence: NutritionAdherence[];
  foodLogs: FoodLog[];
  nutritionQuestions: NutritionQuestion[];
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
export type AthleteIdentity = Pick<Athlete, "id" | "name" | "initials" | "number" | "position">;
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
  nutritionPlans: NutritionPlan[];
  hormonalFatigueSignals: HormonalFatigueSignal[];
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
  | "energy"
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
  | "hormonalFatigueImpact"
>;
export type PsychologySignal = {
  athleteId: string;
  criteria: string[];
  summary: string;
  sleepAverage: number;
  energyAverage: number;
  mentalFatigueAverage: number;
  preGameStressAverage: number;
  latestEmotionalState?: string;
};
export type PsychologyProfileView = {
  athletes: AthleteIdentity[];
  checkIns: PsychologyCheckIn[];
  psychologyRecords: PsychologyRecord[];
  consents: Consent[];
  hormonalFatigueSignals: HormonalFatigueSignal[];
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
  | "hormonalFatigueImpact"
  | "hydrationMl"
  | "nutritionQuestion"
>;
export type NutritionProfileView = {
  athletes: NutritionAthleteIdentity[];
  checkIns: NutritionCheckIn[];
  nutritionPlans: NutritionPlan[];
  hydrationLogs: HydrationLog[];
  nutritionAdherence: NutritionAdherence[];
  foodLogs: FoodLog[];
  nutritionQuestions: NutritionQuestion[];
  consents: Consent[];
  hormonalFatigueSignals: HormonalFatigueSignal[];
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
  nutritionWeekPlans?: NutritionWeekPlan[];
  nutritionPlans?: NutritionPlan[];
  hydrationLogs: HydrationLog[];
  nutritionAdherence: NutritionAdherence[];
  foodLogs: FoodLog[];
  nutritionQuestions: NutritionQuestion[];
  hormonalFatigueSignals: HormonalFatigueSignal[];
};

const baseWeekPlans: NutritionPhasePlan[] = [
  {
    phase: "treino_regenerativo",
    label: "Treino regenerativo",
    foco: "Repor energia com regularidade e apoiar a recuperação muscular sem restrição.",
    preTreino:
      "Lanche leve 60–90 min antes: fruta + fonte de carboidrato (pão, tapioca ou aveia) e água.",
    posTreino:
      "Até 60 min após: carboidrato + proteína (ex.: iogurte com fruta, sanduíche natural) para recuperação.",
    hidratacao:
      "Distribuir líquidos ao longo do dia; incluir água ou bebida com eletrólitos se houver suor.",
  },
  {
    phase: "carga_intensa",
    label: "Carga intensa",
    foco: "Aumentar energia disponível antes e depois da sessão para proteger desempenho e recuperação.",
    preTreino:
      "Refeição completa 2–3 h antes (carboidrato + proteína + cor). Reforço leve 30–45 min antes se necessário.",
    posTreino:
      "Priorizar refeição de recuperação em até 1 h: carboidrato + proteína + alimento colorido.",
    hidratacao:
      "Aumentar oferta de líquidos nas 24 h do treino; meta fracionada antes, durante e após.",
  },
  {
    phase: "pre_jogo",
    label: "Pré-jogo",
    foco: "Garantir energia disponível e conforto gastrointestinal, com rotina alimentar conhecida.",
    preTreino:
      "Refeição pré-jogo familiar 3–4 h antes; lanche simples 60 min antes (banana, pão, suco).",
    posTreino: "Recuperação imediata após o jogo: carboidrato fácil + proteína + líquidos.",
    hidratacao:
      "Começar a hidratação no dia anterior; 500 ml nas 2 h antes e pequenos goles no aquecimento.",
  },
  {
    phase: "jogo_pos_jogo",
    label: "Jogo / Pós-jogo",
    foco: "Recuperação rápida: reposição de energia, proteína e líquidos após esforço de jogo.",
    preTreino: "Se houver treino leve, manter lanche com carboidrato e hidratação regular.",
    posTreino:
      "Nos 30–60 min pós-jogo: refeição/lanches com carboidrato + proteína; jantar completo na sequência.",
    hidratacao:
      "Repor líquidos gradualmente após o jogo; observar cor da urina e sede ao longo do dia.",
  },
];

const baseCycleGuidance: CycleNutritionGuidance[] = [
  {
    phase: "menstrual",
    label: "Fase menstrual",
    guidance:
      "Priorizar energia disponível regular, ferro alimentar (feijão, carnes, folhas escuras) e vitamina C nas refeições. Respeitar fadiga com refeições menores e frequentes.",
  },
  {
    phase: "folicular",
    label: "Fase folicular",
    guidance:
      "Boa janela para variar refeições completas e carboidratos de qualidade ao redor do treino, mantendo proteína em todas as refeições.",
  },
  {
    phase: "ovulatoria",
    label: "Fase ovulatória",
    guidance:
      "Manter hidratação reforçada e refeições leves pré-treino; incluir fibras e cores no prato para suporte de recuperação.",
  },
  {
    phase: "lutea",
    label: "Fase lútea",
    guidance:
      "Aumentar atenção à energia disponível e carboidratos complexos; lanches planejados podem reduzir queda de energia e melhorar recuperação.",
  },
];

export const NUTRITIONIST_NAME = "Nut. Sofia Ribeiro";
export const NUTRITIONIST_ROLE = "Nutricionista Esportiva";

function createAthleteCheckIns(
  athleteId: string,
  config: {
    energy: number | ((index: number) => number);
    fatigue: number | number[];
    recovery: number | ((index: number) => number);
    sleep: number | number[];
    region?: (index: number) => string;
    pain?: (index: number) => number;
    mentalFatigue?: number | number[];
    preGameStress?: number | number[];
    emotionalState?: string | ((index: number) => string);
    cyclePhase?: string | ((index: number) => string);
    cycleSymptoms?: string[] | ((index: number) => string[]);
    hormonalFatigueImpact?:
      HormonalFatigueImpact | ((index: number) => HormonalFatigueImpact | undefined);
  },
): CheckIn[] {
  return Array.from({ length: 14 }, (_, i) => {
    const dayNum = 23 + i > 30 ? 23 + i - 30 : 23 + i;
    const month = 23 + i > 30 ? "12" : "11";
    const energy = typeof config.energy === "function" ? config.energy(i) : config.energy;
    const fatigue = Array.isArray(config.fatigue) ? (config.fatigue[i] ?? 3) : config.fatigue;
    const sleep = Array.isArray(config.sleep) ? (config.sleep[i] ?? 6) : config.sleep;
    const recovery = typeof config.recovery === "function" ? config.recovery(i) : config.recovery;
    const mentalFatigue = Array.isArray(config.mentalFatigue)
      ? (config.mentalFatigue[i] ?? 3)
      : config.mentalFatigue;
    const preGameStress = Array.isArray(config.preGameStress)
      ? (config.preGameStress[i] ?? 3)
      : config.preGameStress;
    const emotionalState =
      typeof config.emotionalState === "function"
        ? config.emotionalState(i)
        : config.emotionalState;
    const cyclePhase =
      typeof config.cyclePhase === "function" ? config.cyclePhase(i) : config.cyclePhase;
    const cycleSymptoms =
      typeof config.cycleSymptoms === "function" ? config.cycleSymptoms(i) : config.cycleSymptoms;
    const hormonalFatigueImpact =
      typeof config.hormonalFatigueImpact === "function"
        ? config.hormonalFatigueImpact(i)
        : config.hormonalFatigueImpact;
    const cycleParts = [
      cyclePhase ? `Fase: ${cyclePhase}` : "",
      cycleSymptoms && cycleSymptoms.length > 0 ? `Sintomas: ${cycleSymptoms.join(", ")}` : "",
      hormonalFatigueImpact !== undefined
        ? `Impacto na fadiga: ${HORMONAL_FATIGUE_IMPACT_LABELS[hormonalFatigueImpact]}`
        : "",
    ].filter(Boolean);
    return {
      id: `seed-${athleteId}-${i}`,
      athleteId,
      day: `${dayNum}/${month}`,
      energy,
      fatigue,
      recovery,
      sleep,
      region: config.region ? config.region(i) : "",
      pain: config.pain ? config.pain(i) : 0,
      cycle: cycleParts.join(" · "),
      ...(mentalFatigue !== undefined ? { mentalFatigue } : {}),
      ...(preGameStress !== undefined ? { preGameStress } : {}),
      ...(emotionalState ? { emotionalState } : {}),
      ...(cyclePhase ? { cyclePhase } : {}),
      ...(cycleSymptoms && cycleSymptoms.length > 0 ? { cycleSymptoms } : {}),
      ...(hormonalFatigueImpact !== undefined ? { hormonalFatigueImpact } : {}),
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
      {
        id: "rafaela",
        name: "Rafaela G.",
        initials: "RG",
        number: "01",
        position: "Goleira",
        status: "Estável",
        availability: "Disponível",
        load: 78,
        functional: "Pronta para o planejamento da semana",
        updated: "Hoje, 08:22",
      },
      {
        id: "isabela",
        name: "Isabela N.",
        initials: "IN",
        number: "02",
        position: "Lateral-direita",
        status: "Estável",
        availability: "Disponível",
        load: 96,
        functional: "Pronta para o planejamento da semana",
        updated: "Hoje, 08:19",
      },
      {
        id: "mariana",
        name: "Mariana T.",
        initials: "MT",
        number: "03",
        position: "Zagueira",
        status: "Atenção",
        availability: "Treino adaptado",
        load: 128,
        functional: "Reduzir volume de impacto e monitorar resposta",
        updated: "Hoje, 08:12",
      },
      {
        id: "fernanda",
        name: "Fernanda R.",
        initials: "FR",
        number: "05",
        position: "Volante",
        status: "Estável",
        availability: "Disponível",
        load: 104,
        functional: "Boa tolerância à carga semanal",
        updated: "Hoje, 08:09",
      },
      {
        id: "juliana",
        name: "Juliana A.",
        initials: "JA",
        number: "06",
        position: "Lateral-esquerda",
        status: "Em acompanhamento",
        availability: "Treino adaptado",
        load: 62,
        functional: "Retorno progressivo com controle de volume",
        updated: "Hoje, 08:06",
      },
      {
        id: "gabriela",
        name: "Gabriela C.",
        initials: "GC",
        number: "08",
        position: "Meio-campista",
        status: "Atenção",
        availability: "Treino adaptado",
        load: 118,
        functional: "Ajustar intensidade e reforçar recuperação",
        updated: "Hoje, 08:01",
      },
      {
        id: "sofia",
        name: "Sofia V.",
        initials: "SV",
        number: "09",
        position: "Atacante",
        status: "Avaliação necessária",
        availability: "Em avaliação",
        load: 136,
        functional: "Priorizar recuperação antes de retomar carga plena",
        updated: "Hoje, 07:58",
      },
      {
        id: "helena",
        name: "Helena K.",
        initials: "HK",
        number: "12",
        position: "Goleira",
        status: "Estável",
        availability: "Disponível",
        load: 74,
        functional: "Pronta para o planejamento da semana",
        updated: "Hoje, 07:51",
      },
      {
        id: "vitoria",
        name: "Vitória F.",
        initials: "VF",
        number: "14",
        position: "Volante",
        status: "Estável",
        availability: "Disponível",
        load: 88,
        functional: "Pronta para o planejamento da semana",
        updated: "Hoje, 07:45",
      },
      {
        id: "aline",
        name: "Aline B.",
        initials: "AB",
        number: "17",
        position: "Ponta",
        status: "Estável",
        availability: "Disponível",
        load: 102,
        functional: "Boa resposta aos treinos de velocidade",
        updated: "Hoje, 07:41",
      },
      {
        id: "leticia",
        name: "Letícia O.",
        initials: "LO",
        number: "19",
        position: "Atacante",
        status: "Estável",
        availability: "Disponível",
        load: 84,
        functional: "Pronta para o planejamento da semana",
        updated: "Hoje, 07:36",
      },
    ],
    checkIns: [
      ...createAthleteCheckIns("camila", {
        energy: (i) => (i >= 10 ? 2 : 3),
        fatigue: [2, 3, 2, 3, 2, 3, 3, 4, 3, 4, 3, 4, 4, 4],
        recovery: 2,
        sleep: [6.5, 6, 5.5, 6, 5, 6, 5.5, 5, 6, 5.5, 5.5, 5, 5.5, 6.33],
        region: (i) => (i >= 11 ? "coxa direita" : ""),
        pain: (i) => (i >= 11 ? 4 : 0),
        mentalFatigue: [2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 4],
        preGameStress: [2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 5, 4],
        emotionalState: (i) =>
          i >= 11
            ? "Pressão pré-jogo e mente acelerada"
            : i >= 8
              ? "Cansaço mental moderado"
              : "Foco estável",
      }),
      ...createAthleteCheckIns("beatriz", {
        energy: 4,
        fatigue: 2,
        recovery: 4,
        sleep: 7.5,
        mentalFatigue: 2,
        preGameStress: 2,
        emotionalState: "Confiante e tranquila",
      }),
      ...createAthleteCheckIns("larissa", {
        energy: 3,
        fatigue: 3,
        recovery: 3,
        sleep: 7,
        region: (i) => (i >= 12 ? "tornozelo" : ""),
        pain: (i) => (i >= 12 ? 2 : 0),
        mentalFatigue: [2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2],
        preGameStress: 2,
        emotionalState: "Paciente com o retorno gradual",
      }),
      ...createAthleteCheckIns("dandara", {
        energy: 2,
        fatigue: 4,
        recovery: (i) => (i >= 11 ? 1 : 2),
        sleep: 5.6,
        region: (i) => (i >= 11 ? "posterior da coxa" : ""),
        pain: (i) => (i >= 11 ? 5 : 0),
        mentalFatigue: [3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 5, 4, 5],
        preGameStress: [3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 5, 4],
        emotionalState: (i) =>
          i >= 10 ? "Sobrecarga emocional e sono fragmentado" : "Oscilação de disposição",
        cyclePhase: (i) => (i >= 11 ? "Lútea" : ""),
        cycleSymptoms: (i) => (i >= 11 ? ["Cansaço"] : []),
        hormonalFatigueImpact: (i) => (i >= 11 ? (i === 13 ? 3 : 2) : undefined),
      }),
      ...createAthleteCheckIns("rafaela", {
        energy: 4,
        fatigue: 2,
        recovery: 4,
        sleep: 8,
        mentalFatigue: 2,
        preGameStress: 2,
        emotionalState: "Calma e concentrada",
      }),
      ...createAthleteCheckIns("isabela", {
        energy: 4,
        fatigue: [2, 2, 2, 3, 2, 2, 2, 3, 2, 2, 3, 2, 2, 2],
        recovery: 4,
        sleep: 7.4,
        mentalFatigue: 2,
        preGameStress: 2,
        emotionalState: "Motivada e equilibrada",
      }),
      ...createAthleteCheckIns("mariana", {
        energy: (i) => (i >= 10 ? 2 : 3),
        fatigue: [2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4],
        recovery: 2,
        sleep: [6.5, 6.2, 6, 6, 5.8, 6, 5.8, 5.5, 5.8, 5.6, 5.5, 5.4, 5.5, 5.6],
        region: (i) => (i >= 11 ? "joelho esquerdo" : ""),
        pain: (i) => (i >= 11 ? 4 : 0),
        mentalFatigue: [2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4],
        preGameStress: 3,
        emotionalState: (i) => (i >= 10 ? "Cansaço acumulado na semana" : "Foco estável"),
      }),
      ...createAthleteCheckIns("fernanda", {
        energy: 4,
        fatigue: [2, 2, 3, 2, 3, 2, 2, 3, 2, 3, 2, 3, 2, 2],
        recovery: 4,
        sleep: 7.2,
        mentalFatigue: 2,
        preGameStress: 2,
        emotionalState: "Confiante e disposta",
      }),
      ...createAthleteCheckIns("juliana", {
        energy: 3,
        fatigue: 3,
        recovery: 3,
        sleep: 7.1,
        region: (i) => (i >= 12 ? "panturrilha esquerda" : ""),
        pain: (i) => (i >= 12 ? 2 : 0),
        mentalFatigue: 2,
        preGameStress: 2,
        emotionalState: "Focada na transição progressiva",
      }),
      ...createAthleteCheckIns("gabriela", {
        energy: (i) => (i >= 11 ? 2 : 3),
        fatigue: [2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4],
        recovery: 3,
        sleep: [6.8, 6.5, 6.4, 6.2, 6, 6, 5.8, 5.8, 5.6, 5.8, 5.5, 5.6, 5.4, 5.8],
        mentalFatigue: [2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 4],
        preGameStress: [2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4],
        emotionalState: (i) => (i >= 10 ? "Ansiedade leve pré-jogo" : "Rotina estável"),
      }),
      ...createAthleteCheckIns("sofia", {
        energy: 2,
        fatigue: [3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 4, 5, 5],
        recovery: (i) => (i >= 11 ? 1 : 2),
        sleep: [6, 5.8, 5.8, 5.5, 5.5, 5.4, 5.2, 5.5, 5.2, 5.4, 5.2, 5.3, 5.2, 5.4],
        region: (i) => (i >= 11 ? "lombar" : ""),
        pain: (i) => (i >= 11 ? 5 : 0),
        mentalFatigue: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 4, 5, 5, 5],
        preGameStress: [3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 4, 5, 4],
        emotionalState: (i) =>
          i >= 10 ? "Desgaste físico e mental elevado" : "Cansaço progressivo",
        cyclePhase: (i) => (i >= 11 ? "Menstrual" : ""),
        cycleSymptoms: (i) => (i >= 11 ? ["Cólica", "Cansaço"] : []),
        hormonalFatigueImpact: (i) => (i >= 11 ? 2 : undefined),
      }),
      ...createAthleteCheckIns("helena", {
        energy: 4,
        fatigue: 2,
        recovery: 5,
        sleep: 7.8,
        mentalFatigue: 1,
        preGameStress: 2,
        emotionalState: "Tranquila e descansada",
      }),
      ...createAthleteCheckIns("vitoria", {
        energy: 4,
        fatigue: 2,
        recovery: 4,
        sleep: 7.3,
        mentalFatigue: 2,
        preGameStress: 2,
        emotionalState: "Disposta e focada",
      }),
      ...createAthleteCheckIns("aline", {
        energy: 4,
        fatigue: [2, 2, 2, 3, 2, 3, 2, 2, 3, 2, 2, 3, 2, 2],
        recovery: 4,
        sleep: 7.5,
        mentalFatigue: 2,
        preGameStress: 2,
        emotionalState: "Confiante para os treinos",
      }),
      ...createAthleteCheckIns("leticia", {
        energy: 4,
        fatigue: 2,
        recovery: 4,
        sleep: 7.6,
        mentalFatigue: 2,
        preGameStress: 2,
        emotionalState: "Leve e motivada",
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
      {
        id: "injury-3",
        athleteId: "juliana",
        date: "08 nov 2026",
        region: "panturrilha esquerda",
        description: "Estiramento leve na panturrilha esquerda",
        treatment: "Fortalecimento excêntrico e transição gradual ao campo.",
      },
      {
        id: "injury-4",
        athleteId: "mariana",
        date: "02 dez 2026",
        region: "joelho esquerdo",
        description: "Sobrecarga patelofemoral em joelho esquerdo",
        treatment: "Controle de volume de saltos e fisioterapia preventiva.",
      },
    ],
    clinicalRecords: [],
    psychologyRecords: [
      {
        id: "seed-psych-camila",
        athleteId: "camila",
        date: "04 dez · 16:10",
        authorName: "Psi. Mariana Costa",
        emotionalIndicators: ["Pressão pré-jogo", "Sono irregular"],
        preGameStress: 4,
        confidentialNotes:
          "Relatou autocobrança elevada antes da próxima rodada e dificuldade para desacelerar à noite.",
        followUp: "Manter rotina de respiração pós-treino e novo acolhimento antes da viagem.",
      },
      {
        id: "seed-psych-dandara",
        athleteId: "dandara",
        date: "05 dez · 11:20",
        authorName: "Psi. Mariana Costa",
        emotionalIndicators: ["Fadiga mental", "Sobrecarga emocional"],
        preGameStress: 4,
        confidentialNotes:
          "Descreveu desgaste mental acumulado na semana e sono fragmentado após sessões intensas.",
        followUp: "Acompanhar resposta à redução de reuniões táticas longas.",
      },
      {
        id: "seed-psych-gabriela",
        athleteId: "gabriela",
        date: "05 dez · 15:00",
        authorName: "Psi. Mariana Costa",
        emotionalIndicators: ["Ansiedade pré-jogo", "Sono curto"],
        preGameStress: 4,
        confidentialNotes:
          "Comentou expectativa alta por minutagem na próxima partida e dificuldade para desligar antes de dormir.",
        followUp: "Reforçar rotina de higiene do sono e revisão na quinta-feira.",
      },
      {
        id: "seed-psych-sofia",
        athleteId: "sofia",
        date: "06 dez · 10:15",
        authorName: "Psi. Mariana Costa",
        emotionalIndicators: ["Fadiga mental", "Cansaço acumulado"],
        preGameStress: 5,
        confidentialNotes:
          "Relatou esgotamento após sequência intensa de jogos e necessidade de pausas mais estruturadas.",
        followUp: "Coordenar janela de descanso com equipe multidisciplinar.",
      },
    ],
    nutritionPlans: [],
    hydrationLogs: [],
    nutritionAdherence: [],
    foodLogs: [],
    nutritionQuestions: [],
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
      {
        id: "seed-alert-mariana",
        athleteId: "mariana",
        region: "joelho esquerdo",
        consecutive: 3,
        loadIncrease: 28,
        sleepAverage: 5.5,
        isNew: true,
        resolved: false,
      },
      {
        id: "seed-alert-sofia",
        athleteId: "sofia",
        region: "lombar",
        consecutive: 3,
        loadIncrease: 36,
        sleepAverage: 5.3,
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
      {
        id: "seed-guidance-juliana",
        athleteId: "juliana",
        action: "Manter retorno progressivo",
        note: "Transição controlada após estiramento leve em panturrilha esquerda.",
        guidance: "Limitar sprints máximos até nova reavaliação.",
        published: true,
        date: "05 dez · 09:40",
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
      {
        athleteId: "rafaela",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
      {
        athleteId: "isabela",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
      {
        athleteId: "mariana",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
      {
        athleteId: "fernanda",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
      {
        athleteId: "juliana",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
      {
        athleteId: "gabriela",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
      {
        athleteId: "sofia",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
      {
        athleteId: "helena",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
      {
        athleteId: "vitoria",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
      {
        athleteId: "aline",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
      {
        athleteId: "leticia",
        cycle: { medicalPhysio: false, psychology: false, nutrition: false },
      },
    ],
    grants: [
      { athleteId: "camila", profile: "coach", functional: true },
      { athleteId: "beatriz", profile: "coach", functional: true },
      { athleteId: "larissa", profile: "coach", functional: true },
      { athleteId: "dandara", profile: "coach", functional: true },
      { athleteId: "rafaela", profile: "coach", functional: true },
      { athleteId: "isabela", profile: "coach", functional: true },
      { athleteId: "mariana", profile: "coach", functional: true },
      { athleteId: "fernanda", profile: "coach", functional: true },
      { athleteId: "juliana", profile: "coach", functional: true },
      { athleteId: "gabriela", profile: "coach", functional: true },
      { athleteId: "sofia", profile: "coach", functional: true },
      { athleteId: "helena", profile: "coach", functional: true },
      { athleteId: "vitoria", profile: "coach", functional: true },
      { athleteId: "aline", profile: "coach", functional: true },
      { athleteId: "leticia", profile: "coach", functional: true },
    ],
    nutritionWeekPlans: [
      {
        athleteId: "camila",
        hydrationTargetMl: 2800,
        hydrationAdherencePct: 62,
        redsRisk: "Atenção",
        redsReason:
          "Energia disponível em atenção + fadiga alta recente + sono curto. Priorizar regularidade alimentar e recuperação.",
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
        redsReason:
          "Retorno progressivo com energia oscilante; manter energia disponível e hidratação para apoiar recuperação.",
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
        redsReason:
          "Combinação de baixa energia disponível, fadiga alta e queda de recuperação. Reforçar oferta energética e hidratação (sinal preventivo de RED-S).",
        energyAvailability: "baixa",
        activePhase: "jogo_pos_jogo",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "rafaela",
        hydrationTargetMl: 2400,
        hydrationAdherencePct: 91,
        redsRisk: "Baixo",
        redsReason: "Boa adesão hídrica, sono regular e energia disponível adequada.",
        energyAvailability: "adequada",
        activePhase: "treino_regenerativo",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "isabela",
        hydrationTargetMl: 2700,
        hydrationAdherencePct: 84,
        redsRisk: "Baixo",
        redsReason: "Rotina alimentar consistente e boa recuperação entre sessões.",
        energyAvailability: "adequada",
        activePhase: "pre_jogo",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "mariana",
        hydrationTargetMl: 2900,
        hydrationAdherencePct: 58,
        redsRisk: "Atenção",
        redsReason:
          "Aumento recente de carga com hidratação abaixo da meta; reforçar carboidratos e líquidos no pós-treino.",
        energyAvailability: "em atenção",
        activePhase: "carga_intensa",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "fernanda",
        hydrationTargetMl: 2800,
        hydrationAdherencePct: 86,
        redsRisk: "Baixo",
        redsReason: "Boa reposição energética e hidratação estável em semana de volume moderado.",
        energyAvailability: "adequada",
        activePhase: "carga_intensa",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "juliana",
        hydrationTargetMl: 2500,
        hydrationAdherencePct: 72,
        redsRisk: "Atenção",
        redsReason:
          "Fase de retorno progressivo requer aporte proteico e energético constante para recuperação tecidual.",
        energyAvailability: "em atenção",
        activePhase: "treino_regenerativo",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "gabriela",
        hydrationTargetMl: 2750,
        hydrationAdherencePct: 64,
        redsRisk: "Atenção",
        redsReason:
          "Sono curto associado à carga elevada; ajustar lanches pré-treino e fracionamento hídrico.",
        energyAvailability: "em atenção",
        activePhase: "pre_jogo",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "sofia",
        hydrationTargetMl: 3100,
        hydrationAdherencePct: 45,
        redsRisk: "Alto",
        redsReason:
          "Sobrecarga semanal combinada com baixa adesão hídrica e fadiga elevada. Priorizar aporte energético (sinal preventivo de RED-S).",
        energyAvailability: "baixa",
        activePhase: "jogo_pos_jogo",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "helena",
        hydrationTargetMl: 2400,
        hydrationAdherencePct: 92,
        redsRisk: "Baixo",
        redsReason: "Excelente recuperação e rotina nutricional regular.",
        energyAvailability: "adequada",
        activePhase: "treino_regenerativo",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "vitoria",
        hydrationTargetMl: 2650,
        hydrationAdherencePct: 82,
        redsRisk: "Baixo",
        redsReason: "Energia disponível adequada e boa regularidade nas janelas de treino.",
        energyAvailability: "adequada",
        activePhase: "pre_jogo",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "aline",
        hydrationTargetMl: 2700,
        hydrationAdherencePct: 85,
        redsRisk: "Baixo",
        redsReason: "Boa resposta de recuperação e adesão hídrica consistente.",
        energyAvailability: "adequada",
        activePhase: "carga_intensa",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
      {
        athleteId: "leticia",
        hydrationTargetMl: 2600,
        hydrationAdherencePct: 89,
        redsRisk: "Baixo",
        redsReason: "Rotina equilibrada de refeições e hidratação ao longo da semana.",
        energyAvailability: "adequada",
        activePhase: "treino_regenerativo",
        weekPlans: baseWeekPlans,
        cycleGuidance: baseCycleGuidance,
      },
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
      // accept legacy boolean format (including our pre-merge v2 shape)
      return {
        athleteId: consent["athleteId"],
        cycle: {
          medicalPhysio: rawCycle,
          psychology: false,
          nutrition: consent["nutrition"] === true,
        },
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

  const legacyOptionalArrays = [
    "clinicalRecords",
    "psychologyRecords",
    "nutritionPlans",
    "hydrationLogs",
    "foodLogs",
    "clubShares",
    "accessLog",
  ];
  const optionalArrays = [
    ...legacyOptionalArrays,
    "nutritionAdherence",
    "nutritionQuestions",
    "nutritionWeekPlans",
    "approvedNutrition",
  ];
  for (const key of optionalArrays) {
    if (legacy[key] !== undefined && !isArrayOfObjects(legacy[key])) return null;
  }
  // do not reject v2 payloads missing optional arrays; fill defaults below
  const psychologyRecords = (legacy["psychologyRecords"] ?? []) as Record<string, unknown>[];
  const nutritionPlans = (legacy["nutritionPlans"] ?? []) as Record<string, unknown>[];
  const hydrationLogs = (legacy["hydrationLogs"] ?? []) as Record<string, unknown>[];
  const nutritionAdherence = (legacy["nutritionAdherence"] ?? []) as Record<string, unknown>[];
  const foodLogs = (legacy["foodLogs"] ?? []) as Record<string, unknown>[];
  const nutritionQuestions = (legacy["nutritionQuestions"] ?? []) as Record<string, unknown>[];
  const nutritionWeekPlans = (legacy["nutritionWeekPlans"] ?? []) as Record<string, unknown>[];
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
    hydrationLogs.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["amountMl"] !== "number" ||
        (item["baselineMl"] !== undefined && typeof item["baselineMl"] !== "number"),
    ) ||
    nutritionAdherence.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["date"] !== "string" ||
        !["recovery", "pre-training", "post-training"].includes(String(item["window"])) ||
        typeof item["completed"] !== "boolean",
    ) ||
    foodLogs.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["date"] !== "string" ||
        !["pre-training", "post-training", "daily"].includes(String(item["window"])) ||
        (item["mealSlot"] !== undefined &&
          !FOOD_MEAL_SLOTS.some((slot) => slot.id === String(item["mealSlot"]))) ||
        (!Array.isArray(item["items"]) && !Array.isArray(item["foodIds"])) ||
        (Array.isArray(item["foodIds"]) &&
          !item["foodIds"].every((id) => typeof id === "string")) ||
        (Array.isArray(item["items"]) &&
          !item["items"].every(
            (foodItem) =>
              isObject(foodItem) &&
              typeof foodItem["foodId"] === "string" &&
              (foodItem["quantity"] === undefined ||
                (typeof foodItem["quantity"] === "number" &&
                  Number.isFinite(foodItem["quantity"]) &&
                  foodItem["quantity"] > 0)) &&
              (foodItem["unit"] === undefined ||
                ["unidade", "g", "ml", "fatia", "colher de sopa", "copo", "porção"].includes(
                  String(foodItem["unit"]),
                )),
          )) ||
        (item["customItem"] !== undefined && typeof item["customItem"] !== "string"),
    ) ||
    nutritionQuestions.some(
      (item) =>
        typeof item["id"] !== "string" ||
        typeof item["athleteId"] !== "string" ||
        typeof item["date"] !== "string" ||
        typeof item["message"] !== "string" ||
        (item["reply"] !== undefined && typeof item["reply"] !== "string"),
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
  const accessEvents: readonly AccessLog["event"][] = [
    "viewed",
    "granted",
    "revoked",
    "consent",
    "exported",
  ];
  const safeAccessLog: AccessLog[] = accessLog.flatMap((item) => {
    if (
      typeof item["id"] !== "string" ||
      typeof item["athleteId"] !== "string" ||
      typeof item["viewer"] !== "string" ||
      typeof item["dataViewed"] !== "string"
    ) {
      return [];
    }

    return [
      {
        id: item["id"],
        athleteId: item["athleteId"],
        viewer: item["viewer"],
        dataViewed: item["dataViewed"],
        accessedAt: typeof item["accessedAt"] === "string" ? item["accessedAt"] : "",
        event: accessEvents.find((event) => event === item["event"]) ?? "viewed",
      },
    ];
  });
  if (fromVersion === 2 && legacy["schemaVersion"] !== 2) return null;

  const seed = createSeed();
  const seedChecksById = new Map(seed.checkIns.map((item) => [item.id, item]));
  const isValidImpact = (value: unknown): value is HormonalFatigueImpact =>
    value === 0 || value === 1 || value === 2 || value === 3;
  const hydratedCheckIns = (legacy["checkIns"] as CheckIn[]).map((item) => {
    const rawImpact = (item as Record<string, unknown>)["hormonalFatigueImpact"];
    const sanitizedItem: CheckIn = isValidImpact(rawImpact)
      ? item
      : (() => {
          const { hormonalFatigueImpact: _invalidImpact, ...rest } = item;
          return rest;
        })();
    const seedMatch = seedChecksById.get(sanitizedItem.id);
    if (!seedMatch) return sanitizedItem;
    const hasCustomCycle =
      Boolean(sanitizedItem.cycle) ||
      Boolean(sanitizedItem.cyclePhase) ||
      (sanitizedItem.cycleSymptoms?.length ?? 0) > 0 ||
      sanitizedItem.hormonalFatigueImpact !== undefined;
    return {
      ...sanitizedItem,
      energy: seedMatch.energy,
      ...(sanitizedItem.mentalFatigue === undefined && seedMatch.mentalFatigue !== undefined
        ? { mentalFatigue: seedMatch.mentalFatigue }
        : {}),
      ...(sanitizedItem.preGameStress === undefined && seedMatch.preGameStress !== undefined
        ? { preGameStress: seedMatch.preGameStress }
        : {}),
      ...(sanitizedItem.emotionalState === undefined && seedMatch.emotionalState
        ? { emotionalState: seedMatch.emotionalState }
        : {}),
      ...(!hasCustomCycle && seedMatch.cycle ? { cycle: seedMatch.cycle } : {}),
      ...(!hasCustomCycle && seedMatch.cyclePhase ? { cyclePhase: seedMatch.cyclePhase } : {}),
      ...(!hasCustomCycle && seedMatch.cycleSymptoms
        ? { cycleSymptoms: seedMatch.cycleSymptoms }
        : {}),
      ...(!hasCustomCycle && seedMatch.hormonalFatigueImpact !== undefined
        ? { hormonalFatigueImpact: seedMatch.hormonalFatigueImpact }
        : {}),
    };
  });
  const hydratedPsychologyRecords =
    psychologyRecords.length > 0
      ? (psychologyRecords as PsychologyRecord[])
      : seed.psychologyRecords;

  const safeNutritionPlans: NutritionPlan[] = nutritionPlans.flatMap((item) => {
    if (typeof item["id"] !== "string" || typeof item["athleteId"] !== "string") return [];
    const record: NutritionPlan = {
      id: item["id"],
      athleteId: item["athleteId"],
      date: typeof item["date"] === "string" ? item["date"] : "",
      authorName:
        typeof item["authorName"] === "string" && item["authorName"]
          ? item["authorName"]
          : NUTRITIONIST_NAME,
      title:
        typeof item["title"] === "string" && item["title"]
          ? item["title"]
          : "Atendimento nutricional",
      plan: typeof item["plan"] === "string" ? item["plan"] : "",
    };
    if (typeof item["athleteQuestion"] === "string" && item["athleteQuestion"]) {
      record.athleteQuestion = item["athleteQuestion"];
    }
    if (
      typeof item["hydrationVolumeMl"] === "number" &&
      Number.isFinite(item["hydrationVolumeMl"]) &&
      item["hydrationVolumeMl"] > 0
    ) {
      record.hydrationVolumeMl = item["hydrationVolumeMl"];
    }
    if (typeof item["hydrationNote"] === "string" && item["hydrationNote"]) {
      record.hydrationNote = item["hydrationNote"];
    }
    if (typeof item["aiSuggestion"] === "string" && item["aiSuggestion"]) {
      record.aiSuggestion = item["aiSuggestion"];
    }
    return [record];
  });

  const safeHydrationLogs: HydrationLog[] = hydrationLogs.flatMap((item) => {
    if (
      typeof item["id"] !== "string" ||
      typeof item["athleteId"] !== "string" ||
      typeof item["amountMl"] !== "number" ||
      !Number.isFinite(item["amountMl"])
    ) {
      return [];
    }
    const record: HydrationLog = {
      id: item["id"],
      athleteId: item["athleteId"],
      date: typeof item["date"] === "string" ? item["date"] : "",
      amountMl: item["amountMl"],
    };
    if (typeof item["baselineMl"] === "number" && Number.isFinite(item["baselineMl"])) {
      record.baselineMl = item["baselineMl"];
    }
    if (typeof item["note"] === "string" && item["note"]) {
      record.note = item["note"];
    }
    return [record];
  });
  const safeFoodLogs: FoodLog[] = foodLogs.map((item) => {
    const sourceItems: FoodLogItem[] = Array.isArray(item["items"])
      ? (item["items"] as FoodLogItem[])
      : ((item["foodIds"] as string[] | undefined) ?? []).map((foodId) => ({ foodId }));
    const legacyAliases: Record<string, string[]> = {
      "yogurt-oats": ["yogurt", "oats"],
      "rice-beans": ["rice", "beans"],
    };
    const compositeNames: Record<string, string> = {
      "fruit-smoothie": "Vitamina de frutas (registro anterior)",
    };
    const normalizedItems = sourceItems.flatMap((sourceItem) => {
      if (compositeNames[sourceItem.foodId]) return [];
      const foodIds = legacyAliases[sourceItem.foodId] ?? [sourceItem.foodId];
      return foodIds.map((foodId) => {
        const catalogFood = FOOD_CATALOG.find((food) => food.id === foodId);
        const quantity = foodIds.length === 1 ? sourceItem.quantity : undefined;
        const unit = catalogFood?.unit ?? sourceItem.unit;
        return {
          foodId,
          ...(quantity !== undefined ? { quantity } : {}),
          ...(unit ? { unit } : {}),
        };
      });
    });
    const customItem = [
      typeof item["customItem"] === "string" ? item["customItem"] : "",
      ...sourceItems.flatMap((sourceItem) =>
        compositeNames[sourceItem.foodId] ? [compositeNames[sourceItem.foodId]] : [],
      ),
    ]
      .filter(Boolean)
      .join(" · ");
    return {
      id: item["id"] as string,
      athleteId: item["athleteId"] as string,
      date: item["date"] as string,
      window: item["window"] as FoodWindow,
      ...(FOOD_MEAL_SLOTS.some((slot) => slot.id === String(item["mealSlot"]))
        ? { mealSlot: item["mealSlot"] as FoodMealSlot }
        : {}),
      items: normalizedItems,
      ...(customItem ? { customItem } : {}),
    };
  });

  return {
    schemaVersion: 2,
    athletes: legacy["athletes"] as Athlete[],
    ...(legacy["nutritionalRisk"] !== undefined
      ? { nutritionalRisk: legacy["nutritionalRisk"] as NutritionalRisk }
      : {}),
    approvedNutrition: (legacy["approvedNutrition"] as ApprovedNutrition[] | undefined) ?? [],
    nutritionWeekPlans: (nutritionWeekPlans as unknown as NutritionWeekPlan[]) ?? [],
    checkIns: hydratedCheckIns,
    injuries: legacy["injuries"] as Injury[],
    clinicalRecords: clinicalRecords as ClinicalRecord[],
    psychologyRecords: hydratedPsychologyRecords,
    nutritionPlans: safeNutritionPlans,
    hydrationLogs: safeHydrationLogs,
    nutritionAdherence: nutritionAdherence as NutritionAdherence[],
    foodLogs: safeFoodLogs,
    nutritionQuestions: nutritionQuestions as NutritionQuestion[],
    alerts: legacy["alerts"] as Alert[],
    providencias: providencias.map((item) => ({
      ...item,
      authorRole: item["authorRole"] ?? "medical-physio",
      authorName: item["authorName"] ?? "Profissional de saúde",
    })) as Providencia[],
    consents: consents as Consent[],
    grants: grants as ShareGrant[],
    clubShares: clubShares as ClubShare[],
    accessLog: safeAccessLog,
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
export function savePsychologyGuidance(state: DemoState, item: Providencia): DemoState {
  return {
    ...state,
    providencias: [...state.providencias, item],
    athletes: state.athletes.map((a) =>
      a.id === item.athleteId && item.published
        ? {
            ...a,
            functional: item.guidance,
            updated: "Agora",
          }
        : a,
    ),
  };
}
export function evaluatePsychologySignals(
  checkIns: PsychologyCheckIn[],
  athleteId: string,
): PsychologySignal | null {
  const athleteChecks = checkIns.filter((check) => check.athleteId === athleteId);
  const recent = athleteChecks.slice(-4);
  if (recent.length === 0) return null;

  const avg = (values: number[]) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

  const sleepAverage = avg(recent.map((check) => check.sleep));
  const energyAverage = avg(recent.map((check) => check.energy));
  const mentalValues = recent
    .map((check) => check.mentalFatigue)
    .filter((value): value is number => value !== undefined);
  const stressValues = recent
    .map((check) => check.preGameStress)
    .filter((value): value is number => value !== undefined);
  const mentalFatigueAverage = avg(mentalValues);
  const preGameStressAverage = avg(stressValues);

  const baselineEnergy = avg(athleteChecks.slice(0, -4).map((check) => check.energy));
  const hasEnergyDrop =
    energyAverage <= 2.5 || (baselineEnergy > 0 && baselineEnergy - energyAverage >= 0.75);

  const criteria: string[] = [];
  if (stressValues.length > 0 && preGameStressAverage >= 4) {
    criteria.push(
      `Estresse pré-jogo elevado (${preGameStressAverage.toFixed(1).replace(".", ",")}/5)`,
    );
  }
  if (sleepAverage < 6) {
    criteria.push(`Sono reduzido (${sleepLabel(sleepAverage)} · < 6h)`);
  }
  if (hasEnergyDrop) {
    criteria.push(
      `Queda persistente de disposição (${energyAverage.toFixed(1).replace(".", ",")}/5)`,
    );
  }
  if (mentalValues.length > 0 && mentalFatigueAverage >= 4) {
    criteria.push(`Fadiga mental elevada (${mentalFatigueAverage.toFixed(1).replace(".", ",")}/5)`);
  }

  if (criteria.length < 2) return null;

  const latestEmotionalState = [...recent]
    .reverse()
    .find((check) => check.emotionalState)?.emotionalState;

  return {
    athleteId,
    criteria,
    summary: "Sinais emocionais pedem escuta, não rótulo.",
    sleepAverage,
    energyAverage,
    mentalFatigueAverage,
    preGameStressAverage,
    ...(latestEmotionalState ? { latestEmotionalState } : {}),
  };
}
export function saveNutritionPlan(state: DemoState, plan: NutritionPlan): DemoState {
  return { ...state, nutritionPlans: [...(state.nutritionPlans ?? []), plan] };
}
export function logAthleteHydration(state: DemoState, log: HydrationLog): DemoState {
  return { ...state, hydrationLogs: [...(state.hydrationLogs ?? []), log] };
}
export function addHydrationLog(state: DemoState, log: HydrationLog): DemoState {
  return logAthleteHydration(state, log);
}
export function toggleMealAdherence(
  state: DemoState,
  adherence: Omit<NutritionAdherence, "completed">,
): DemoState {
  const existing = state.nutritionAdherence.find(
    (item) =>
      item.athleteId === adherence.athleteId &&
      item.date === adherence.date &&
      item.window === adherence.window,
  );
  const nextAdherence: NutritionAdherence = existing
    ? { ...existing, completed: !existing.completed }
    : { ...adherence, completed: true };
  return {
    ...state,
    nutritionAdherence: existing
      ? state.nutritionAdherence.map((item) => (item.id === existing.id ? nextAdherence : item))
      : [...state.nutritionAdherence, nextAdherence],
  };
}
export function logAthleteFood(state: DemoState, log: FoodLog): DemoState {
  const existing = state.foodLogs.find(
    (item) =>
      item.athleteId === log.athleteId &&
      item.date === log.date &&
      item.window === log.window &&
      item.mealSlot === log.mealSlot,
  );
  return {
    ...state,
    foodLogs: existing
      ? state.foodLogs.map((item) => (item.id === existing.id ? { ...log, id: existing.id } : item))
      : [...state.foodLogs, log],
  };
}
export function toggleAthleteFood(state: DemoState, log: FoodLog, foodId: string): DemoState {
  const existing = state.foodLogs.find(
    (item) =>
      item.athleteId === log.athleteId &&
      item.date === log.date &&
      item.window === log.window &&
      item.mealSlot === log.mealSlot,
  );
  const catalogFood = FOOD_CATALOG.find((food) => food.id === foodId);
  const items = existing?.items.some((item) => item.foodId === foodId)
    ? existing.items.filter((item) => item.foodId !== foodId)
    : [...(existing?.items ?? []), { foodId, ...(catalogFood ? { unit: catalogFood.unit } : {}) }];
  if (items.length === 0 && !existing?.customItem) {
    return {
      ...state,
      foodLogs: state.foodLogs.filter((item) => item !== existing),
    };
  }
  return logAthleteFood(state, { ...log, id: existing?.id ?? log.id, items });
}
export function sendNutritionQuestion(state: DemoState, question: NutritionQuestion): DemoState {
  const message = question.message.trim();
  if (!message) return state;
  return {
    ...state,
    nutritionQuestions: [...state.nutritionQuestions, { ...question, message }],
  };
}
export function replyToNutritionQuestion(
  state: DemoState,
  questionId: string,
  athleteId: string,
  reply: string,
  repliedAt: string,
  responderName: string,
): DemoState {
  const answer = reply.trim();
  if (!answer) return state;
  let updated = false;
  const nutritionQuestions = state.nutritionQuestions.map((question) => {
    if (question.id !== questionId || question.athleteId !== athleteId) return question;
    updated = true;
    return { ...question, reply: answer, repliedAt, responderName };
  });
  return updated ? { ...state, nutritionQuestions } : state;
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

export type HormonalFatigueCheckInInput = Pick<CheckIn, "athleteId" | "cycle"> &
  Partial<
    Pick<
      CheckIn,
      "fatigue" | "recovery" | "sleep" | "cyclePhase" | "cycleSymptoms" | "hormonalFatigueImpact"
    >
  >;

/**
 * Evaluates recurring non-diagnostic fatigue patterns associated with hormonal cycle context.
 */
export function evaluateHormonalFatigueSignal(
  checkIns: HormonalFatigueCheckInInput[],
  athleteId: string,
): HormonalFatigueSignal | null {
  const recent = checkIns.filter((check) => check.athleteId === athleteId).slice(-14);
  if (recent.length === 0) return null;

  const isFatigueOrLowRecovery = (check: HormonalFatigueCheckInInput) =>
    (check.fatigue !== undefined && check.fatigue >= 4) ||
    (check.recovery !== undefined && check.recovery <= 2);

  const hasHormonalContext = (check: HormonalFatigueCheckInInput) => {
    if (check.hormonalFatigueImpact === 0) return false;
    const phaseText = `${check.cyclePhase ?? ""} ${check.cycle ?? ""}`.toLowerCase();
    const isSensitivePhase =
      phaseText.includes("menstrual") || phaseText.includes("lútea") || phaseText.includes("lutea");
    const hasFatigueSymptom = (check.cycleSymptoms ?? []).some((symptom) =>
      symptom.toLowerCase().includes("cansa"),
    );
    const hasStrongImpact =
      check.hormonalFatigueImpact !== undefined && check.hormonalFatigueImpact >= 2;
    return isSensitivePhase || hasFatigueSymptom || hasStrongImpact;
  };

  const matches = recent.filter(
    (check) => isFatigueOrLowRecovery(check) && hasHormonalContext(check),
  );
  if (matches.length === 0) return null;

  const lastThree = recent.slice(-3);
  const sustainedRecentFatigue = lastThree.filter(isFatigueOrLowRecovery).length >= 2;
  const recentStrongImpact = lastThree.some(
    (check) =>
      isFatigueOrLowRecovery(check) &&
      check.hormonalFatigueImpact !== undefined &&
      check.hormonalFatigueImpact >= 2,
  );

  if (matches.length < 2 && !(sustainedRecentFatigue && recentStrongImpact)) {
    return null;
  }

  const avg = (values: number[]) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

  const fatigueValues = matches
    .map((check) => check.fatigue)
    .filter((value): value is number => value !== undefined);
  const recoveryValues = matches
    .map((check) => check.recovery)
    .filter((value): value is number => value !== undefined);
  const sleepValues = recent
    .map((check) => check.sleep)
    .filter((value): value is number => value !== undefined);

  const fatigueAverage = avg(fatigueValues);
  const recoveryAverage = avg(recoveryValues);
  const sleepAverage = avg(sleepValues);

  const latestPhase = [...matches]
    .reverse()
    .map((check) => check.cyclePhase?.trim())
    .find((phase) => Boolean(phase) && !phase!.toLowerCase().includes("não"));
  const latestImpact = [...matches]
    .reverse()
    .find((check) => check.hormonalFatigueImpact !== undefined)?.hormonalFatigueImpact;
  const latestImpactLabel =
    latestImpact !== undefined ? HORMONAL_FATIGUE_IMPACT_LABELS[latestImpact] : undefined;

  const criteria: string[] = [
    `${matches.length} ${matches.length === 1 ? "registro recente" : "registros recentes"} com cansaço elevado ou queda de recuperação em contexto do ciclo`,
  ];
  if (latestPhase) {
    criteria.push(`Fase informada: ${latestPhase}`);
  }
  if (latestImpactLabel) {
    criteria.push(`Impacto percebido do ciclo na fadiga: ${latestImpactLabel}`);
  }
  if (fatigueValues.length > 0) {
    criteria.push(
      `Cansaço médio nos registros associados: ${fatigueAverage.toFixed(1).replace(".", ",")}/5`,
    );
  }
  if (recoveryValues.length > 0) {
    criteria.push(
      `Recuperação média nos registros associados: ${recoveryAverage.toFixed(1).replace(".", ",")}/5`,
    );
  }
  if (sleepValues.length > 0 && sleepAverage < 6.5) {
    criteria.push(`Sono médio recente de ${sleepLabel(sleepAverage)}`);
  }

  return {
    athleteId,
    occurrences: matches.length,
    windowSize: recent.length,
    fatigueAverage,
    recoveryAverage,
    sleepAverage,
    ...(latestPhase ? { latestPhase } : {}),
    ...(latestImpact !== undefined ? { latestImpact } : {}),
    ...(latestImpactLabel ? { latestImpactLabel } : {}),
    summary:
      "Percebemos um padrão recente de cansaço ou menor recuperação associado ao seu ciclo hormonal.",
    criteria,
    recommendations: [
      "Priorize descanso e higiene do sono (busque 7h ou mais quando possível) para apoiar a recuperação.",
      "Reforce a hidratação e faça refeições regulares ao longo do dia, especialmente ao redor dos treinos.",
      "Se desejar, converse com sua equipe de saúde autorizada para acolhimento e ajustes de rotina.",
    ],
    disclaimer:
      "Este indicador apoia seu autocuidado e acompanhamento. Não constitui diagnóstico médico nem prediz lesões.",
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

  const activeCycleSpecialty: CycleSpecialty | null =
    profile === "medical-physio"
      ? "medicalPhysio"
      : profile === "psychology"
        ? "psychology"
        : profile === "nutrition"
          ? "nutrition"
          : null;

  const hasSpecialtyCycleConsent = (targetAthleteId: string) =>
    profile === "athlete" ||
    (activeCycleSpecialty !== null &&
      state.consents.some(
        (item) => item.athleteId === targetAthleteId && item.cycle[activeCycleSpecialty],
      ));

  const sanitizeCycle = (checkIn: CheckIn): CheckIn => {
    if (hasSpecialtyCycleConsent(checkIn.athleteId)) return checkIn;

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
  const hormonalFatigueSignals: HormonalFatigueSignal[] = (
    profile === "athlete" ? athletes : state.athletes
  )
    .filter((item) => hasSpecialtyCycleConsent(item.id))
    .map((item) =>
      evaluateHormonalFatigueSignal(
        state.checkIns.filter((check) => check.athleteId === item.id),
        item.id,
      ),
    )
    .filter((signal): signal is HormonalFatigueSignal => signal !== null);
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
      hormonalFatigueSignals,
    };
  }
  if (profile === "psychology") {
    const checkIns = athleteChecks.map((checkIn) => ({
      id: checkIn.id,
      athleteId: checkIn.athleteId,
      day: checkIn.day,
      energy: checkIn.energy,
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
      ...(checkIn.hormonalFatigueImpact !== undefined
        ? { hormonalFatigueImpact: checkIn.hormonalFatigueImpact }
        : {}),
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
      psychologyRecords: state.psychologyRecords,
      consents: consentForProfile,
      hormonalFatigueSignals,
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
      ...(checkIn.hormonalFatigueImpact !== undefined
        ? { hormonalFatigueImpact: checkIn.hormonalFatigueImpact }
        : {}),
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
      nutritionWeekPlans: state.nutritionWeekPlans ?? [],
      hydrationLogs: state.hydrationLogs,
      nutritionAdherence: state.nutritionAdherence,
      foodLogs: state.foodLogs,
      nutritionQuestions: state.nutritionQuestions,
      consents: consentForProfile,
      hormonalFatigueSignals,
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
    nutritionWeekPlans: (state.nutritionWeekPlans ?? []).filter(
      (plan) => plan.athleteId === athleteId,
    ),
    hydrationLogs: state.hydrationLogs.filter((log) => log.athleteId === athleteId),
    nutritionAdherence: state.nutritionAdherence.filter((item) => item.athleteId === athleteId),
    foodLogs: state.foodLogs.filter((log) => log.athleteId === athleteId),
    nutritionQuestions: state.nutritionQuestions.filter((item) => item.athleteId === athleteId),
    hormonalFatigueSignals,
  };
}
export function sleepLabel(hours: number) {
  const total = Math.round(hours * 60);
  return `${Math.floor(total / 60)}h${String(total % 60).padStart(2, "0")}`;
}

export function hasNutritionCycleConsent(state: DemoState, athleteId: string) {
  return state.consents.some((c) => c.athleteId === athleteId && c.cycle?.nutrition === true);
}

export function hasClinicalCycleConsent(state: DemoState, athleteId: string) {
  return state.consents.some((c) => c.athleteId === athleteId && c.cycle?.medicalPhysio === true);
}

export function publishNutritionPlan(
  state: DemoState,
  athleteId: string,
  patch: Partial<Omit<NutritionWeekPlan, "athleteId">> & {
    publishedText?: string | undefined;
    approvedByAI?: boolean | undefined;
    logisticNoteForStaff?: string | undefined;
  },
): DemoState {
  const existing = (state.nutritionWeekPlans ?? []).find((plan) => plan.athleteId === athleteId);
  const base: NutritionWeekPlan = existing ?? {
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
  const nextPlan: NutritionWeekPlan = {
    ...base,
    ...planPatch,
    athleteId,
    ...(publishedText ? { publishedAt: now, publishedBy: NUTRITIONIST_NAME, publishedText } : {}),
    ...(approvedByAI !== undefined ? { approvedByAI } : {}),
    ...(logisticNoteForStaff
      ? { logisticNote: logisticNoteForStaff, logisticPublishedAt: now }
      : {}),
  };

  const plans = (state.nutritionWeekPlans ?? []).some((plan) => plan.athleteId === athleteId)
    ? (state.nutritionWeekPlans ?? []).map((plan) =>
        plan.athleteId === athleteId ? nextPlan : plan,
      )
    : [...(state.nutritionWeekPlans ?? []), nextPlan];

  const logisticProvidencia: Providencia | null = logisticNoteForStaff
    ? {
        id: `logistic-${athleteId}-${Date.now()}`,
        athleteId,
        action: "Orientação logística de nutrição",
        note: "Orientação logística publicada pela nutrição (sem dados clínicos).",
        guidance: logisticNoteForStaff,
        published: true,
        date: now,
        authorRole: "nutrition",
        authorName: NUTRITIONIST_NAME,
        authorSpecialty: NUTRITIONIST_ROLE,
      }
    : null;

  return {
    ...state,
    nutritionWeekPlans: plans,
    providencias: logisticProvidencia
      ? [...state.providencias, logisticProvidencia]
      : state.providencias,
  };
}
