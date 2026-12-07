import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  createSeed,
  submitCheckIn,
  saveProvidencia,
  updateCycleConsent,
  addClubShare,
  revokeClubShare,
  addAccessLog,
  saveClinicalRecord,
  publishNutritionPlan as publishNutritionPlanState,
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
} from "@/data/demo";
const STORAGE_KEY = "tpm-demo-v1";
type Store = {
  state: DemoState;
  checkIn: (data: Omit<CheckIn, "id" | "athleteId" | "day">) => void;
  record: (data: Omit<Providencia, "id" | "athleteId" | "date">, athleteId?: string) => void;
  setCycleConsent: (cycle: boolean) => void;
  shareWithClub: (data: Omit<ClubShare, "id" | "athleteId" | "createdAt" | "revokedAt">) => void;
  revokeShare: (shareId: string) => void;
  logAccess: (data: Omit<AccessLog, "id" | "athleteId" | "accessedAt">) => void;
  addClinicalRecord: (
    record: Omit<ClinicalRecord, "id" | "athleteId">,
    athleteId: string,
    update: Pick<Athlete, "status" | "availability" | "load" | "functional">,
    publishGuidance: boolean,
  ) => void;
  setNutritionalRisk: (risk: NutritionalRisk) => void;
  approveNutrition: (approval: ApprovedNutrition) => void;
  publishNutritionPlan: (
    athleteId: string,
    patch: Partial<Omit<NutritionPlan, "athleteId">> & {
      publishedText?: string;
      approvedByAI?: boolean;
      logisticNoteForStaff?: string | undefined;
    },
  ) => void;
  reset: () => void;
};
const Context = createContext<Store | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(createSeed);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw) as DemoState;
        if (
          Array.isArray(data.athletes) &&
          Array.isArray(data.checkIns) &&
          Array.isArray(data.alerts) &&
          Array.isArray(data.providencias) &&
          Array.isArray(data.consents) &&
          Array.isArray(data.injuries) &&
          Array.isArray(data.grants)
        )
          setState({
            ...createSeed(),
            ...data,
            clinicalRecords: Array.isArray(data.clinicalRecords) ? data.clinicalRecords : [],
            clubShares: Array.isArray(data.clubShares) ? data.clubShares : [],
            accessLog: Array.isArray(data.accessLog) ? data.accessLog : [],
          });
      }
    } catch {
      /* Storage is optional in demo mode. */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        /* Keep in-memory demo working. */
      }
    }
  }, [state, loaded]);
  const checkIn: Store["checkIn"] = (data) =>
    setState((s) =>
      submitCheckIn(s, { ...data, id: crypto.randomUUID(), athleteId: "camila", day: "Hoje" }),
    );
  const record: Store["record"] = (data, athleteId = "camila") =>
    setState((s) =>
      saveProvidencia(s, { ...data, id: crypto.randomUUID(), athleteId, date: "Hoje · agora" }),
    );
  const setCycleConsent: Store["setCycleConsent"] = (cycle) =>
    setState((s) => updateCycleConsent(s, "camila", cycle));
  const shareWithClub: Store["shareWithClub"] = (data) =>
    setState((s) =>
      addClubShare(s, {
        ...data,
        id: crypto.randomUUID(),
        athleteId: "camila",
        createdAt: new Date().toISOString(),
      }),
    );
  const revokeShare: Store["revokeShare"] = (shareId) =>
    setState((s) => revokeClubShare(s, shareId, new Date().toISOString()));
  const logAccess: Store["logAccess"] = (data) =>
    setState((s) =>
      addAccessLog(s, {
        ...data,
        id: crypto.randomUUID(),
        athleteId: "camila",
        accessedAt: new Date().toISOString(),
      }),
    );
  const addClinicalRecord: Store["addClinicalRecord"] = (
    record,
    athleteId,
    update,
    publishGuidance,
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
  return (
    <Context.Provider
      value={{
        state,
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
