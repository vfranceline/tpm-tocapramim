import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  createSeed,
  migrateDemoState,
  submitCheckIn,
  saveProvidencia,
  updateCycleConsent,
  addClubShare,
  revokeClubShare,
  addAccessLog,
  saveClinicalRecord,
  publishNutritionPlan as publishNutritionPlanState,
  savePsychologyRecord,
  savePsychologyGuidance,
  saveNutritionPlan,
  logAthleteHydration as saveHydrationLog,
  toggleMealAdherence as saveMealAdherence,
  sendNutritionQuestion as saveNutritionQuestion,
  replyToNutritionQuestion as saveNutritionReply,
  logAthleteFood as saveAthleteFood,
  toggleAthleteFood as toggleAthleteFoodState,
  FOOD_CATALOG,
  type Profile,
  type DemoState,
  type CheckIn,
  type Providencia,
  type ClubShare,
  type AccessLog,
  type ClinicalRecord,
  type Athlete,
  type NutritionalRisk,
  type ApprovedNutrition,
  type NutritionPlan,
  type NutritionWeekPlan,
  type CycleSpecialty,
  type PsychologyRecord,
  type HydrationLog,
  type NutritionAdherence,
  type FoodLog,
  type FoodMealSlot,
  type FoodWindow,
} from "@/data/demo";
import { createId } from "@/lib/id";
const STORAGE_KEY = "tpm-demo-v2";
const LEGACY_STORAGE_KEY = "tpm-demo-v1";
type Store = {
  state: DemoState;
  activeAthleteId: string;
  setActiveAthleteId: (athleteId: string) => void;
  checkIn: (data: Omit<CheckIn, "id" | "athleteId" | "day">, athleteId?: string) => void;
  record: (
    data: Omit<Providencia, "id" | "athleteId" | "date" | "authorRole" | "authorName"> &
      Partial<Pick<Providencia, "authorRole" | "authorName">>,
    athleteId?: string,
  ) => void;
  setCycleConsent: (specialty: CycleSpecialty, allowed: boolean, athleteId?: string) => void;
  shareWithClub: (
    data: Omit<ClubShare, "id" | "athleteId" | "createdAt" | "revokedAt">,
    athleteId?: string,
  ) => void;
  revokeShare: (shareId: string) => void;
  logAccess: (data: Omit<AccessLog, "id" | "athleteId" | "accessedAt">, athleteId?: string) => void;
  addClinicalRecord: (
    record: Omit<ClinicalRecord, "id" | "athleteId">,
    athleteId: string,
    update: Pick<Athlete, "status" | "availability" | "load" | "functional">,
    publishGuidance: boolean,
    author?: Pick<Providencia, "authorRole" | "authorName" | "authorSpecialty">,
  ) => void;
  setNutritionalRisk: (risk: NutritionalRisk) => void;
  approveNutrition: (approval: ApprovedNutrition) => void;
  publishNutritionPlan: (
    athleteId: string,
    patch: Partial<Omit<NutritionWeekPlan, "athleteId">> & {
      publishedText?: string;
      approvedByAI?: boolean;
      logisticNoteForStaff?: string | undefined;
    },
  ) => void;
  addPsychologyRecord: (
    record: Omit<PsychologyRecord, "id" | "athleteId">,
    athleteId: string,
  ) => void;
  publishPsychologyGuidance: (guidance: string, athleteId: string, authorName?: string) => void;
  addNutritionPlan: (plan: Omit<NutritionPlan, "id" | "athleteId">, athleteId?: string) => void;
  addHydrationLog: (log: Omit<HydrationLog, "id" | "athleteId">, athleteId?: string) => void;
  logAthleteHydration: (amountMl: number, athleteId?: string, baselineMl?: number) => void;
  toggleMealAdherence: (window: NutritionAdherence["window"], athleteId?: string) => void;
  toggleAthleteFood: (
    window: FoodWindow,
    foodId: string,
    athleteId?: string,
    mealSlot?: FoodMealSlot,
  ) => void;
  updateAthleteFoodQuantity: (
    window: FoodWindow,
    foodId: string,
    quantity: number | undefined,
    athleteId?: string,
    mealSlot?: FoodMealSlot,
  ) => void;
  logAthleteFood: (log: Omit<FoodLog, "id" | "athleteId">, athleteId?: string) => void;
  sendNutritionQuestion: (message: string, athleteId?: string) => void;
  replyNutritionQuestion: (questionId: string, reply: string, athleteId?: string) => void;
  reset: () => void;
};
const Context = createContext<Store | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(createSeed);
  const [activeAthleteId, setActiveAthleteId] = useState<string>("camila");
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const current = localStorage.getItem(STORAGE_KEY);
      const legacy = current ? null : localStorage.getItem(LEGACY_STORAGE_KEY);
      const raw = current ?? legacy;
      if (raw) {
        const migrated = migrateDemoState(JSON.parse(raw), current ? 2 : 1);
        if (!migrated)
          console.error("Estado salvo da demonstração inválido; usando dados iniciais.");
        setState(migrated ?? createSeed());
      }
    } catch (error) {
      console.error("Falha ao carregar o estado da demonstração; usando dados iniciais.", error);
      setState(createSeed());
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch {
        console.error("Não foi possível persistir o estado da demonstração.");
      }
    }
  }, [state, loaded]);
  const checkIn: Store["checkIn"] = (data, athleteId = activeAthleteId) =>
    setState((s) => submitCheckIn(s, { ...data, id: createId(), athleteId, day: "Hoje" }));
  const record: Store["record"] = (data, athleteId = activeAthleteId) =>
    setState((s) =>
      saveProvidencia(s, {
        ...data,
        id: createId(),
        athleteId,
        date: "Hoje · agora",
        authorRole: data.authorRole ?? "medical-physio",
        authorName: data.authorName ?? "Dra. Helena Duarte",
      }),
    );
  const setCycleConsent: Store["setCycleConsent"] = (
    specialty,
    allowed,
    athleteId = activeAthleteId,
  ) => setState((s) => updateCycleConsent(s, athleteId, specialty, allowed));
  const shareWithClub: Store["shareWithClub"] = (data, athleteId = activeAthleteId) =>
    setState((s) =>
      addClubShare(s, {
        ...data,
        id: createId(),
        athleteId,
        createdAt: new Date().toISOString(),
      }),
    );
  const revokeShare: Store["revokeShare"] = (shareId) =>
    setState((s) => revokeClubShare(s, shareId, new Date().toISOString()));
  const logAccess: Store["logAccess"] = (data, athleteId = activeAthleteId) =>
    setState((s) =>
      addAccessLog(s, {
        ...data,
        id: createId(),
        athleteId,
        accessedAt: new Date().toISOString(),
      }),
    );
  const addClinicalRecord: Store["addClinicalRecord"] = (
    record,
    athleteId,
    update,
    publishGuidance,
    author,
  ) =>
    setState((current) => {
      const clinicalRecord: ClinicalRecord = {
        ...record,
        id: createId(),
        athleteId,
      };
      const providencia: Providencia | null = publishGuidance
        ? {
            id: createId(),
            athleteId,
            action: "Orientação funcional da equipe de saúde",
            note: `Registro de ${record.kind}: ${record.title}`,
            guidance: update.functional,
            published: true,
            date: record.date,
            authorRole: author?.authorRole ?? "medical-physio",
            authorName: author?.authorName ?? "Dra. Helena Duarte",
            ...(author?.authorSpecialty ? { authorSpecialty: author.authorSpecialty } : {}),
          }
        : null;
      return saveClinicalRecord(current, clinicalRecord, update, providencia ?? undefined);
    });
  const setNutritionalRisk: Store["setNutritionalRisk"] = (risk) =>
    setState((s) => ({ ...s, nutritionalRisk: risk }));
  const approveNutrition: Store["approveNutrition"] = (approval) =>
    setState((s) => ({
      ...s,
      approvedNutrition: [
        ...(s.approvedNutrition ?? []).filter((item) => item.id !== approval.id),
        approval,
      ],
    }));
  const publishNutritionPlan: Store["publishNutritionPlan"] = (athleteId, patch) =>
    setState((s) => publishNutritionPlanState(s, athleteId, patch));
  const addPsychologyRecord: Store["addPsychologyRecord"] = (record, athleteId) =>
    setState((current) =>
      savePsychologyRecord(current, {
        ...record,
        id: createId(),
        athleteId,
      }),
    );
  const publishPsychologyGuidance: Store["publishPsychologyGuidance"] = (
    guidance,
    athleteId,
    authorName = "Psi. Mariana Costa",
  ) =>
    setState((current) =>
      savePsychologyGuidance(current, {
        id: createId(),
        athleteId,
        action: "Orientação socioemocional da Psicologia Esportiva",
        note: "Orientação socioemocional sanitizada.",
        guidance: guidance.trim(),
        published: true,
        date: "Hoje · agora",
        authorRole: "psychology",
        authorName,
        authorSpecialty: "Psicologia esportiva",
      }),
    );
  const addNutritionPlan: Store["addNutritionPlan"] = (plan, athleteId = activeAthleteId) =>
    setState((current) =>
      saveNutritionPlan(current, {
        ...plan,
        id: createId(),
        athleteId,
      }),
    );
  const addHydrationLog: Store["addHydrationLog"] = (log, athleteId = activeAthleteId) =>
    setState((current) =>
      saveHydrationLog(current, {
        ...log,
        id: createId(),
        athleteId,
      }),
    );
  const logAthleteHydration: Store["logAthleteHydration"] = (
    amountMl,
    athleteId = activeAthleteId,
    baselineMl,
  ) =>
    setState((current) =>
      saveHydrationLog(current, {
        id: createId(),
        athleteId,
        date: new Date().toISOString(),
        amountMl,
        ...(baselineMl ? { baselineMl } : {}),
      }),
    );
  const toggleMealAdherence: Store["toggleMealAdherence"] = (window, athleteId = activeAthleteId) =>
    setState((current) =>
      saveMealAdherence(current, {
        id: createId(),
        athleteId,
        date: new Date().toISOString().slice(0, 10),
        window,
      }),
    );
  const toggleAthleteFood: Store["toggleAthleteFood"] = (
    window,
    foodId,
    athleteId = activeAthleteId,
    mealSlot,
  ) =>
    setState((current) =>
      toggleAthleteFoodState(
        current,
        {
          id: createId(),
          athleteId,
          date: new Date().toISOString().slice(0, 10),
          window,
          ...(mealSlot ? { mealSlot } : {}),
          items: [],
        },
        foodId,
      ),
    );
  const updateAthleteFoodQuantity: Store["updateAthleteFoodQuantity"] = (
    window,
    foodId,
    quantity,
    athleteId = activeAthleteId,
    mealSlot,
  ) =>
    setState((current) => {
      const date = new Date().toISOString().slice(0, 10);
      const catalogFood = FOOD_CATALOG.find((food) => food.id === foodId);
      const log = current.foodLogs.find(
        (item) =>
          item.athleteId === athleteId &&
          item.date === date &&
          item.window === window &&
          item.mealSlot === mealSlot,
      );
      if (!log || !catalogFood) return current;
      return saveAthleteFood(current, {
        ...log,
        items: log.items.map((item) => {
          if (item.foodId !== foodId) return item;
          const { quantity: _oldQuantity, ...itemWithoutQuantity } = item;
          return quantity === undefined
            ? { ...itemWithoutQuantity, unit: catalogFood.unit }
            : { ...item, quantity, unit: catalogFood.unit };
        }),
      });
    });
  const logAthleteFood: Store["logAthleteFood"] = (log, athleteId = activeAthleteId) =>
    setState((current) =>
      saveAthleteFood(current, {
        ...log,
        id: createId(),
        athleteId,
      }),
    );
  const sendNutritionQuestion: Store["sendNutritionQuestion"] = (
    message,
    athleteId = activeAthleteId,
  ) =>
    setState((current) =>
      saveNutritionQuestion(current, {
        id: createId(),
        athleteId,
        date: new Date().toISOString(),
        message,
      }),
    );
  const replyNutritionQuestion: Store["replyNutritionQuestion"] = (
    questionId,
    reply,
    athleteId = activeAthleteId,
  ) =>
    setState((current) =>
      saveNutritionReply(
        current,
        questionId,
        athleteId,
        reply,
        new Date().toISOString(),
        "Nut. Sofia Ribeiro",
      ),
    );
  return (
    <Context.Provider
      value={{
        state,
        activeAthleteId,
        setActiveAthleteId,
        checkIn,
        record,
        setCycleConsent,
        shareWithClub,
        revokeShare,
        logAccess,
        addClinicalRecord,
        setNutritionalRisk,
        approveNutrition,
        publishNutritionPlan,
        addPsychologyRecord,
        publishPsychologyGuidance,
        addNutritionPlan,
        addHydrationLog,
        logAthleteHydration,
        toggleMealAdherence,
        toggleAthleteFood,
        updateAthleteFoodQuantity,
        logAthleteFood,
        sendNutritionQuestion,
        replyNutritionQuestion,
        reset: () => setState(createSeed()),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useDemo() {
  const store = useContext(Context);
  if (!store) throw new Error("DemoProvider is required");
  return store;
}
