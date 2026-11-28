import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { initialState, type DemoState } from "./model";
const Store = createContext<{
  state: DemoState;
  update: (fn: (s: DemoState) => DemoState) => void;
} | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(initialState);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("vyaparmitra-demo-v1");
      if (saved) {
        const parsed = JSON.parse(saved) as DemoState;
        if (
          Array.isArray(parsed.transactions) &&
          Array.isArray(parsed.invoices) &&
          parsed.profile &&
          Array.isArray(parsed.resolved)
        )
          setState(parsed);
      }
    } catch {
      /* Keep safe demo defaults for malformed storage. */
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem("vyaparmitra-demo-v1", JSON.stringify(state));
  }, [state, ready]);
  return (
    <Store.Provider value={{ state, update: (fn) => setState(fn) }}>{children}</Store.Provider>
  );
}
export function useDemo() {
  const value = useContext(Store);
  if (!value) throw new Error("Demo provider is missing");
  return value;
}
