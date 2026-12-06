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
  type DemoState,
  type CheckIn,
  type Providencia,
  type ClubShare,
  type AccessLog,
  type ClinicalRecord,
  type Athlete,
} from "@/data/demo";
const STORAGE_KEY = "tpm-demo-v1";
type Store = {
  state: DemoState;
  activeAthleteId: string;
  setActiveAthleteId: (athleteId: string) => void;
  checkIn: (data: Omit<CheckIn, "id" | "athleteId" | "day">, athleteId?: string) => void;
  record: (data: Omit<Providencia, "id" | "athleteId" | "date">, athleteId?: string) => void;
  setCycleConsent: (cycle: boolean, athleteId?: string) => void;
  shareWithClub: (
    data: Omit<ClubShare, "id" | "athleteId" | "createdAt" | "revokedAt">,
    athleteId?: string,
  ) => void;
  revokeShare: (shareId: string) => void;
  logAccess: (
    data: Omit<AccessLog, "id" | "athleteId" | "accessedAt"> & { athleteId?: string },
  ) => void;
  addClinicalRecord: (
    record: Omit<ClinicalRecord, "id" | "athleteId">,
    athleteId: string,
    update: Pick<Athlete, "status" | "availability" | "load" | "functional">,
    publishGuidance: boolean,
  ) => void;
  reset: () => void;
};
const Context = createContext<Store | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(createSeed);
  const [activeAthleteId, setActiveAthleteId] = useState<string>("camila");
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
  const checkIn: Store["checkIn"] = (data, athleteId = activeAthleteId) =>
    setState((s) => submitCheckIn(s, { ...data, id: crypto.randomUUID(), athleteId, day: "Hoje" }));
  const record: Store["record"] = (data, athleteId = activeAthleteId) =>
    setState((s) =>
      saveProvidencia(s, { ...data, id: crypto.randomUUID(), athleteId, date: "Hoje · agora" }),
    );
  const setCycleConsent: Store["setCycleConsent"] = (cycle, athleteId = activeAthleteId) =>
    setState((s) => updateCycleConsent(s, athleteId, cycle));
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
  const logAccess: Store["logAccess"] = (data) =>
    setState((s) =>
      addAccessLog(s, {
        ...data,
        id: crypto.randomUUID(),
        athleteId: data.athleteId ?? activeAthleteId,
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
