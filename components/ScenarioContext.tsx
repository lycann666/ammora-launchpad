// Preview scenario selector — fictional DEMO personas only. Never a real wallet
// session, never live authority. Disabled automatically outside DEMO mode.

"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { SCENARIOS, type ScenarioId } from "@/lib/demo-data";
import { lsGet, lsSet, LS_KEYS } from "@/lib/store";
import { APP_MODE } from "@/lib/config";

interface ScenarioCtx {
  scenario: ScenarioId;
  setScenario: (s: ScenarioId) => void;
  address: string | null;
}

const Ctx = createContext<ScenarioCtx>({
  scenario: "visitor",
  setScenario: () => {},
  address: null,
});

export function useScenario(): ScenarioCtx {
  return useContext(Ctx);
}

export function ScenarioProvider({ children }: { children: React.ReactNode }) {
  const [scenario, setScenarioState] = useState<ScenarioId>("visitor");

  useEffect(() => {
    setScenarioState(lsGet<ScenarioId>(LS_KEYS.scenario, "visitor"));
  }, []);

  const setScenario = (s: ScenarioId) => {
    setScenarioState(s);
    lsSet(LS_KEYS.scenario, s);
  };

  const value: ScenarioCtx = {
    scenario,
    setScenario,
    address: APP_MODE === "demo" ? SCENARIOS[scenario].address : null,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
