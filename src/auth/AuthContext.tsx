import React from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabaseClient } from "../lib/supabaseClient";
import type { AppRole } from "./authTypes";
import { loadUserRole } from "./profileService";
import { AuthContext, type AuthContextValue } from "./authContextInstance";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [user, setUser] = React.useState<User | null>(null);
  const [role, setRole] = React.useState<AppRole | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);

  React.useEffect(() => {
    let isMounted = true;

    async function applySession(nextSession: Session | null) {
      if (!isMounted) return;

      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (!nextSession?.user) {
        setRole(null);
        return;
      }

      const resolvedRole = await loadUserRole(nextSession.user);
      if (isMounted) {
        setRole(resolvedRole);
      }
    }

    async function bootstrapSession() {
      setLoading(true);
      const { data, error } = await supabaseClient.auth.getSession();
      if (error) {
        console.error("[auth] getSession failed", error.message);
      }

      await applySession(data.session);
      if (isMounted) {
        setLoading(false);
      }
    }

    void bootstrapSession();

    const {
      data: { subscription },
    } = supabaseClient.auth.onAuthStateChange((_event, nextSession) => {
      setLoading(true);
      void (async () => {
        await applySession(nextSession);
        if (isMounted) {
          setLoading(false);
        }
      })();
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithPassword = React.useCallback(
    async (email: string, password: string): Promise<string | null> => {
      const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
      return error?.message ?? null;
    },
    []
  );

  const signOut = React.useCallback(async (): Promise<string | null> => {
    const { error } = await supabaseClient.auth.signOut();
    return error?.message ?? null;
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      role,
      loading,
      signInWithPassword,
      signOut,
    }),
    [session, user, role, loading, signInWithPassword, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
