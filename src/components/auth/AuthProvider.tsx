import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type BusinessProfile = "therapist" | "service_provider" | "coach_consultant";

type ProfileRow = { id: string; business_profile: BusinessProfile };

type AuthCtx = {
  session: Session | null;
  user: User | null;
  profile: ProfileRow | null;
  loading: boolean;
  profileLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, businessProfile: BusinessProfile) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
};

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (!s) setProfile(null);
      if (event === "TOKEN_REFRESHED" && !s) {
        // refresh failed — clear any stale local storage
        supabase.auth.signOut().catch(() => {});
      }
    });
    supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (error) {
          console.warn("[auth] getSession failed, clearing stale session", error);
          await supabase.auth.signOut().catch(() => {});
          setSession(null);
        } else {
          setSession(data.session);
        }
        setLoading(false);
      })
      .catch(async (err) => {
        console.warn("[auth] getSession threw, clearing stale session", err);
        await supabase.auth.signOut().catch(() => {});
        setSession(null);
        setLoading(false);
      });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const uid = session?.user?.id;
    if (!uid) return;
    setProfileLoading(true);
    supabase
      .from("profiles")
      .select("id, business_profile")
      .eq("id", uid)
      .maybeSingle()
      .then(({ data }) => {
        setProfile((data as ProfileRow | null) ?? null);
        setProfileLoading(false);
      });
  }, [session?.user?.id]);

  const value: AuthCtx = {
    session,
    user: session?.user ?? null,
    profile,
    loading,
    profileLoading,
    signIn: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    signUp: async (email, password, businessProfile) => {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: { business_profile: businessProfile },
        },
      });
      if (error) throw error;
    },
    signOut: async () => {
      await supabase.auth.signOut();
    },
    resetPassword: async (email) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/`,
      });
      if (error) throw error;
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
