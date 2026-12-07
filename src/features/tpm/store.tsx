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
  savePsychologyRecord,
  savePsychologyGuidance,
  saveNutritionPlan,
  addHydrationLog as saveHydrationLog,
  type Profile,
  type DemoState,
  type CheckIn,
  type Providencia,
  type ClubShare,
  type AccessLog,
  type ClinicalRecord,
  type Athlete,
  type CycleSpecialty,
  type PsychologyRecord,
  type NutritionPlan,
  type HydrationLog,
} from "@/data/demo";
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
  addPsychologyRecord: (
    record: Omit<PsychologyRecord, "id" | "athleteId">,
    athleteId: string,
  ) => void;
  publishPsychologyGuidance: (guidance: string, athleteId: string, authorName?: string) => void;
  addNutritionPlan: (plan: Omit<NutritionPlan, "id" | "athleteId">, athleteId: string) => void;
  addHydrationLog: (log: Omit<HydrationLog, "id" | "athleteId">, athleteId: string) => void;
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
    setState((s) => submitCheckIn(s, { ...data, id: crypto.randomUUID(), athleteId, day: "Hoje" }));
  const record: Store["record"] = (data, athleteId = activeAthleteId) =>
    setState((s) =>
      saveProvidencia(s, {
        ...data,
        id: crypto.randomUUID(),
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
        id: crypto.randomUUID(),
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
        id: crypto.randomUUID(),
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
        id: crypto.randomUUID(),
        athleteId,
      };
      const providencia: Providencia | null = publishGuidance
        ? {
            id: crypto.randomUUID(),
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
  const addPsychologyRecord: Store["addPsychologyRecord"] = (record, athleteId) =>
    setState((current) =>
      savePsychologyRecord(current, {
        ...record,
        id: crypto.randomUUID(),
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
        id: crypto.randomUUID(),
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
  const addNutritionPlan: Store["addNutritionPlan"] = (plan, athleteId) =>
    setState((current) =>
      saveNutritionPlan(current, {
        ...plan,
        id: crypto.randomUUID(),
        athleteId,
      }),
    );
  const addHydrationLog: Store["addHydrationLog"] = (log, athleteId) =>
    setState((current) =>
      saveHydrationLog(current, {
        ...log,
        id: crypto.randomUUID(),
        athleteId,
      }),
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
        addPsychologyRecord,
        publishPsychologyGuidance,
        addNutritionPlan,
        addHydrationLog,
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
