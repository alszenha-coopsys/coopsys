import React from "react";
import { supabaseClient } from "../lib/supabaseClient";
import { useAuth } from "../auth/useAuth";
import { createInviteToken } from "./createInviteToken";

type CreateClientResult = {
  id: string;
  name: string;
};

type CreateInviteResult = {
  id: string;
};

type SuccessState = {
  clientId: string;
  clientName: string;
  inviteId: string;
  inviteToken: string;
  inviteEmail: string;
  inviteLink: string;
};

type CreateTenantFormProps = {
  onCreated?: () => void;
};

export default function CreateTenantForm({ onCreated }: CreateTenantFormProps) {
  const { user } = useAuth();
  const [clientName, setClientName] = React.useState("");
  const [adminFirstName, setAdminFirstName] = React.useState("");
  const [adminLastName, setAdminLastName] = React.useState("");
  const [adminEmail, setAdminEmail] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string>("");
  const [success, setSuccess] = React.useState<SuccessState | null>(null);
  const [copied, setCopied] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setCopied(false);
    setSuccess(null);

    const normalizedClientName = clientName.trim();
    const normalizedFirstName = adminFirstName.trim();
    const normalizedLastName = adminLastName.trim();
    const normalizedEmail = adminEmail.trim().toLowerCase();

    if (!user) {
      setError("Authenticated platform admin user not found.");
      return;
    }

    if (!normalizedClientName || !normalizedFirstName || !normalizedLastName || !normalizedEmail) {
      setError("Please fill all fields.");
      return;
    }

    setSubmitting(true);

    const { data: createdClient, error: clientError } = await supabaseClient
      .from("clients")
      .insert({
        name: normalizedClientName,
        created_by: user.id,
      })
      .select("id, name")
      .single<CreateClientResult>();

    if (clientError || !createdClient) {
      setSubmitting(false);
      setError(clientError?.message || "Unable to create client.");
      return;
    }

    const inviteToken = createInviteToken();

    const { data: createdInvite, error: inviteError } = await supabaseClient
      .from("invites")
      .insert({
        client_id: createdClient.id,
        first_name: normalizedFirstName,
        last_name: normalizedLastName,
        email: normalizedEmail,
        role: "admin",
        token: inviteToken,
        status: "pending",
        invited_by: user.id,
      })
      .select("id")
      .single<CreateInviteResult>();

    if (inviteError || !createdInvite) {
      setSubmitting(false);
      setError(inviteError?.message || "Client created, but invite creation failed.");
      return;
    }

    const inviteLink = `${window.location.origin}/accept-invite?token=${encodeURIComponent(inviteToken)}`;

    setSuccess({
      clientId: createdClient.id,
      clientName: createdClient.name,
      inviteId: createdInvite.id,
      inviteToken,
      inviteEmail: normalizedEmail,
      inviteLink,
    });
    onCreated?.();

    setSubmitting(false);
  }

  async function copyInviteLink() {
    if (!success) return;
    try {
      await navigator.clipboard.writeText(success.inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #ddd",
    boxSizing: "border-box",
  };

  return (
    <section style={{ border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
      <h2 style={{ marginTop: 0, marginBottom: 8 }}>Create Tenant</h2>
      <div style={{ opacity: 0.8, marginBottom: 12 }}>
        This step creates the client organization and a pending invite for the first tenant admin.
      </div>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 10 }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 700 }}>Client name</span>
          <input
            value={clientName}
            onChange={(event) => setClientName(event.target.value)}
            style={inputStyle}
            required
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 700 }}>Admin first name</span>
          <input
            value={adminFirstName}
            onChange={(event) => setAdminFirstName(event.target.value)}
            style={inputStyle}
            required
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 700 }}>Admin last name</span>
          <input
            value={adminLastName}
            onChange={(event) => setAdminLastName(event.target.value)}
            style={inputStyle}
            required
          />
        </label>

        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontWeight: 700 }}>Admin email</span>
          <input
            type="email"
            value={adminEmail}
            onChange={(event) => setAdminEmail(event.target.value)}
            style={inputStyle}
            required
          />
        </label>

        {error ? <div style={{ color: "#b00020", fontSize: 13 }}>{error}</div> : null}

        <button
          type="submit"
          disabled={submitting}
          style={{
            padding: "10px 12px",
            borderRadius: 12,
            border: "1px solid #111",
            background: "#111",
            color: "white",
            cursor: "pointer",
            fontWeight: 800,
          }}
        >
          {submitting ? "Creating tenant..." : "Create tenant and invite"}
        </button>
      </form>

      {success ? (
        <div style={{ marginTop: 12, border: "1px solid #d9edd9", borderRadius: 12, padding: 12 }}>
          <div style={{ fontWeight: 800, marginBottom: 6 }}>Tenant created successfully</div>
          <div style={{ fontSize: 13, opacity: 0.85 }}>
            Client: <b>{success.clientName}</b> ({success.clientId})
          </div>
          <div style={{ fontSize: 13, opacity: 0.85 }}>
            Invite: <b>{success.inviteEmail}</b> ({success.inviteId})
          </div>
          <div style={{ fontSize: 13, opacity: 0.85, marginTop: 8 }}>
            Share this invite link manually:
          </div>
          <div
            style={{
              marginTop: 6,
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #ddd",
              background: "#fafafa",
              wordBreak: "break-all",
              fontSize: 13,
            }}
          >
            {success.inviteLink}
          </div>
          <div style={{ marginTop: 8 }}>
            <button
              type="button"
              onClick={copyInviteLink}
              style={{
                padding: "8px 10px",
                borderRadius: 12,
                border: "1px solid #ddd",
                background: "white",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              {copied ? "Copied" : "Copy invite link"}
            </button>
          </div>
          <div style={{ marginTop: 8, fontSize: 12, opacity: 0.7 }}>
            No profile or membership is created at this phase.
          </div>
        </div>
      ) : null}
    </section>
  );
}
