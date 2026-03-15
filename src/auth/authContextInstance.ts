import React from "react";
import type { Session, User } from "@supabase/supabase-js";
import type { AppRole } from "./authTypes";

export type AuthContextValue = {
  session: Session | null;
  user: User | null;
  role: AppRole | null;
  loading: boolean;
  signInWithPassword: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<string | null>;
};

export const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

