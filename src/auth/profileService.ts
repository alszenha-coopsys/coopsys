import type { User } from "@supabase/supabase-js";
import { supabaseClient } from "../lib/supabaseClient";
import type { AppRole } from "./authTypes";
import { toAppProfile, type AppProfile } from "./profileContract";

const PROFILE_TABLE = (import.meta.env.VITE_SUPABASE_PROFILE_TABLE || "profiles").trim();

type ProfileRowById = {
  id: unknown;
  role: unknown;
};

export async function loadUserProfile(user: User): Promise<AppProfile | null> {
  if (!PROFILE_TABLE) return null;

  const { data, error } = await supabaseClient
    .from(PROFILE_TABLE)
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle<ProfileRowById>();

  if (error) {
    console.warn("[auth] unable to load role from profile table", error.message);
    return null;
  }

  if (!data) return null;

  return toAppProfile({
    user_id: data.id,
    role: data.role,
    client_id: null,
  });
}

export async function loadUserRole(user: User): Promise<AppRole | null> {
  const profile = await loadUserProfile(user);
  return profile?.role ?? null;
}
