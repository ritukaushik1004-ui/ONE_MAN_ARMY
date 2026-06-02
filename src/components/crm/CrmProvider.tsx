import { createContext, useContext, type ReactNode } from "react";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { useCrmCards } from "./useCrmCards";

type CrmContextValue = ReturnType<typeof useCrmCards>;

const CrmContext = createContext<CrmContextValue | null>(null);

export function CrmProvider({ children }: { children: ReactNode }) {
  const { profileId } = useWorkspace();
  const value = useCrmCards(profileId);
  return <CrmContext.Provider value={value}>{children}</CrmContext.Provider>;
}

export function useCrm() {
  const ctx = useContext(CrmContext);
  if (!ctx) throw new Error("useCrm must be used inside <CrmProvider>");
  return ctx;
}
