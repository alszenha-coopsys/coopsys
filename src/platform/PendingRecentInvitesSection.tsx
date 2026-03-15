import React from "react";
import { supabaseClient } from "../lib/supabaseClient";

type InviteRow = {
  id: string;
  client_id: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  role: string | null;
  status: string | null;
  created_at: string | null;
  token: string | null;
};

type ClientRow = {
  id: string;
  name: string | null;
};

type PendingRecentInvitesSectionProps = {
  refreshKey?: number;
};

function formatDateTime(value: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString();
}

export default function PendingRecentInvitesSection({
  refreshKey = 0,
}: PendingRecentInvitesSectionProps) {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [invites, setInvites] = React.useState<InviteRow[]>([]);
  const [clientNameById, setClientNameById] = React.useState<Record<string, string>>({});
  const [copiedInviteId, setCopiedInviteId] = React.useState<string>("");

  const loadInvites = React.useCallback(async () => {
    setLoading(true);
    setError("");

    const { data: inviteData, error: inviteError } = await supabaseClient
      .from("invites")
      .select("id, client_id, first_name, last_name, email, role, status, created_at, token")
      .order("created_at", { ascending: false })
      .limit(100);

    if (inviteError) {
      setLoading(false);
      setInvites([]);
      setClientNameById({});
      setError(inviteError.message || "Unable to load invites.");
      return;
    }

    const parsedInvites = (inviteData || []) as InviteRow[];
    setInvites(parsedInvites);

    const clientIds = Array.from(
      new Set(
        parsedInvites
          .map((invite) => invite.client_id)
          .filter((id): id is string => typeof id === "string" && id.length > 0)
      )
    );

    if (clientIds.length === 0) {
      setClientNameById({});
      setLoading(false);
      return;
    }

    const { data: clientsData, error: clientsError } = await supabaseClient
      .from("clients")
      .select("id, name")
      .in("id", clientIds);

    if (clientsError) {
      setClientNameById({});
      setLoading(false);
      setError(clientsError.message || "Invites loaded, but client names could not be loaded.");
      return;
    }

    const map: Record<string, string> = {};
    (clientsData as ClientRow[]).forEach((client) => {
      map[client.id] = client.name || "-";
    });
    setClientNameById(map);
    setLoading(false);
  }, []);

  React.useEffect(() => {
    void loadInvites();
  }, [loadInvites, refreshKey]);

  async function copyInviteLink(invite: InviteRow) {
    if (!invite.token) return;
    const link = `${window.location.origin}/accept-invite?token=${encodeURIComponent(invite.token)}`;

    try {
      await navigator.clipboard.writeText(link);
      setCopiedInviteId(invite.id);
      setTimeout(() => {
        setCopiedInviteId("");
      }, 1500);
    } catch {
      setCopiedInviteId("");
    }
  }

  return (
    <section style={{ border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <h2 style={{ marginTop: 0, marginBottom: 8 }}>Pending / Recent Invites</h2>
        <button
          type="button"
          onClick={() => {
            void loadInvites();
          }}
          style={{
            padding: "8px 10px",
            borderRadius: 12,
            border: "1px solid #ddd",
            background: "white",
            cursor: "pointer",
            fontWeight: 700,
          }}
        >
          Refresh
        </button>
      </div>

      {loading ? <div style={{ opacity: 0.8 }}>Loading invites...</div> : null}
      {error ? <div style={{ color: "#b00020", fontSize: 13 }}>{error}</div> : null}

      {!loading && !error ? (
        invites.length === 0 ? (
          <div style={{ opacity: 0.8 }}>No invites yet.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Client</th>
                  <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>First Name</th>
                  <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Last Name</th>
                  <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Email</th>
                  <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Role</th>
                  <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Status</th>
                  <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Created At</th>
                  <th style={{ textAlign: "right", padding: 10, borderBottom: "1px solid #eee" }}>Actions</th>
                </tr>
              </thead>

              <tbody>
                {invites.map((invite) => (
                  <tr key={invite.id}>
                    <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>
                      {invite.client_id ? clientNameById[invite.client_id] || "-" : "-"}
                    </td>
                    <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>{invite.first_name || "-"}</td>
                    <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>{invite.last_name || "-"}</td>
                    <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>{invite.email || "-"}</td>
                    <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>{invite.role || "-"}</td>
                    <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>{invite.status || "-"}</td>
                    <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>
                      {formatDateTime(invite.created_at)}
                    </td>
                    <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2", textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => {
                          void copyInviteLink(invite);
                        }}
                        disabled={!invite.token}
                        style={{
                          padding: "8px 10px",
                          borderRadius: 12,
                          border: "1px solid #ddd",
                          background: "white",
                          cursor: invite.token ? "pointer" : "not-allowed",
                          fontWeight: 700,
                          opacity: invite.token ? 1 : 0.6,
                        }}
                      >
                        {copiedInviteId === invite.id ? "Copied" : "Copy Link"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}
    </section>
  );
}

