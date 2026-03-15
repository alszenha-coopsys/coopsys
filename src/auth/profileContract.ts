import { isAppRole, type AppRole } from "./authTypes";

export type AppProfile = {
  user_id: string;
  role: AppRole;
  client_id: string | null;
};

type AppProfileRow = {
  user_id: unknown;
  role: unknown;
  client_id?: unknown;
};

function toNullableString(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  return typeof value === "string" ? value : String(value);
}

export function toAppProfile(row: AppProfileRow | null | undefined): AppProfile | null {
  if (!row) return null;
  if (typeof row.user_id !== "string" || row.user_id.trim().length === 0) return null;
  if (!isAppRole(row.role)) return null;

  return {
    user_id: row.user_id,
    role: row.role,
    client_id: toNullableString(row.client_id),
  };
}

