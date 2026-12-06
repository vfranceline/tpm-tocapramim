import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  createSeed,
  submitCheckIn,
  saveProvidencia,
  type DemoState,
  type CheckIn,
  type Providencia,
} from "@/data/demo";
const STORAGE_KEY = "tpm-demo-v1";
type Store = {
  state: DemoState;
  checkIn: (data: Omit<CheckIn, "id" | "athleteId" | "day">) => void;
  record: (data: Omit<Providencia, "id" | "athleteId" | "date">, athleteId?: string) => void;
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
          setState(data);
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
  return (
    <Context.Provider value={{ state, checkIn, record, reset: () => setState(createSeed()) }}>
      {children}
    </Context.Provider>
  );
}
export function useDemo() {
  const store = useContext(Context);
  if (!store) throw new Error("DemoProvider is required");
  return store;
}
