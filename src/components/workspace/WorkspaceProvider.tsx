import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { profileConfigs, type ProfileConfig, type ProfileId } from "./profileConfig";
import { useAuth, type BusinessProfile } from "@/components/auth/AuthProvider";

type Ctx = {
  profileId: ProfileId;
  profile: ProfileConfig;
};

const WorkspaceContext = createContext<Ctx | null>(null);

const bpToProfileId: Record<BusinessProfile, ProfileId> = {
  therapist: "therapist",
  service_provider: "va",
  coach_consultant: "coach",
};

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { profile: authProfile } = useAuth();
  const profileId: ProfileId = authProfile
    ? bpToProfileId[authProfile.business_profile]
    : "therapist";

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.profile = profileId;
    }
  }, [profileId]);

  const value = useMemo<Ctx>(
    () => ({ profileId, profile: profileConfigs[profileId] }),
    [profileId],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
}
