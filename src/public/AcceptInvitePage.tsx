import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { supabaseClient } from "../lib/supabaseClient";

type InviteStatus = "pending" | "accepted" | "revoked" | "expired" | string;

type InviteLookupRow = {
  token_valid: boolean | null;
  client_id: string | null;
  client_name: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  role: string | null;
  status: InviteStatus | null;
};

type InviteDetails = {
  token_valid: boolean;
  client_id: string | null;
  client_name: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  role: string | null;
  status: InviteStatus | null;
};

type FinalizeInviteResultRow = {
  finalized: boolean | null;
  client_id: string | null;
  role: string | null;
};

function statusErrorMessage(status: InviteStatus | null): string {
  if (status === "accepted") return "This invite has already been accepted.";
  if (status === "revoked") return "This invite has been revoked.";
  if (status === "expired") return "This invite has expired.";
  if (!status) return "Invalid invite status.";
  return `This invite cannot be used (status: ${status}).`;
}

function isLikelyExistingUserError(message: string): boolean {
  return /already|registered|exists/i.test(message);
}

export default function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get("token") || "").trim();

  const [loading, setLoading] = React.useState(true);
  const [invite, setInvite] = React.useState<InviteDetails | null>(null);
  const [pageError, setPageError] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState("");
  const [successMessage, setSuccessMessage] = React.useState("");

  React.useEffect(() => {
    async function loadInvite() {
      setLoading(true);
      setPageError("");
      setInvite(null);
      setSuccessMessage("");

      if (!token) {
        setLoading(false);
        setPageError("Invite token is missing.");
        return;
      }

      const { data: rpcData, error: inviteError } = await supabaseClient.rpc(
        "public_lookup_pending_invite",
        {
          p_token: token,
        }
      );

      if (inviteError) {
        setLoading(false);
        setPageError(inviteError.message || "Unable to verify invite.");
        return;
      }

      const inviteData = (rpcData as InviteLookupRow[] | null)?.[0] || null;

      if (!inviteData) {
        setLoading(false);
        setPageError("Invite token is invalid.");
        return;
      }

      if (!inviteData.token_valid) {
        setLoading(false);
        setPageError(statusErrorMessage(inviteData.status));
        return;
      }

      setInvite({
        token_valid: true,
        client_id: inviteData.client_id,
        client_name: inviteData.client_name || "-",
        first_name: inviteData.first_name,
        last_name: inviteData.last_name,
        email: inviteData.email,
        role: inviteData.role,
        status: inviteData.status,
      });
      setLoading(false);
    }

    void loadInvite();
  }, [token]);

  async function ensureAuthenticatedInviteUser(email: string, userPassword: string): Promise<string | null> {
    const normalizedEmail = email.trim().toLowerCase();

    const { data: signUpData, error: signUpError } = await supabaseClient.auth.signUp({
      email: normalizedEmail,
      password: userPassword,
    });

    if (signUpError) {
      if (!isLikelyExistingUserError(signUpError.message || "")) {
        return signUpError.message || "Unable to create account.";
      }

      const { error: signInError } = await supabaseClient.auth.signInWithPassword({
        email: normalizedEmail,
        password: userPassword,
      });

      if (signInError) {
        return signInError.message || "Unable to sign in with this invite.";
      }

      return null;
    }

    if (signUpData.session?.user) {
      return null;
    }

    const { error: signInError } = await supabaseClient.auth.signInWithPassword({
      email: normalizedEmail,
      password: userPassword,
    });

    if (signInError) {
      return signInError.message || "Account created but sign-in failed.";
    }

    return null;
  }

  async function handleAcceptInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");
    setSuccessMessage("");

    if (!invite) {
      setSubmitError("Invite data is not available.");
      return;
    }

    if (invite.status !== "pending") {
      setSubmitError(statusErrorMessage(invite.status));
      return;
    }

    const inviteEmail = (invite.email || "").trim().toLowerCase();
    if (!inviteEmail) {
      setSubmitError("Invite email is missing.");
      return;
    }

    if (password.length < 8) {
      setSubmitError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setSubmitError("Password confirmation does not match.");
      return;
    }

    setSubmitting(true);

    const authError = await ensureAuthenticatedInviteUser(inviteEmail, password);
    if (authError) {
      setSubmitting(false);
      setSubmitError(authError);
      return;
    }

    const { data: finalizeData, error: finalizeError } = await supabaseClient.rpc(
      "finalize_invite_acceptance",
      {
        p_token: token,
      }
    );

    if (finalizeError) {
      setSubmitting(false);
      setSubmitError(finalizeError.message || "Invite finalization failed.");
      return;
    }

    const finalizeRow = (finalizeData as FinalizeInviteResultRow[] | null)?.[0] || null;

    if (!finalizeRow?.finalized) {
      setSubmitting(false);
      setSubmitError("Invite finalization failed.");
      return;
    }

    setSubmitting(false);
    setSuccessMessage(
      "Account created and invite accepted successfully. You can now sign in."
    );
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #ddd",
    boxSizing: "border-box",
  };

  return (
    <div style={{ maxWidth: 560, margin: "30px auto", padding: 14 }}>
      <section style={{ border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
        <h1 style={{ marginTop: 0, marginBottom: 8 }}>Accept Invite</h1>

        {loading ? <div style={{ opacity: 0.8 }}>Validating invite...</div> : null}
        {pageError ? <div style={{ color: "#b00020", fontSize: 13 }}>{pageError}</div> : null}

        {!loading && invite ? (
          <form onSubmit={handleAcceptInvite} style={{ display: "grid", gap: 10 }}>
            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>Client / Organization</span>
              <input value={invite.client_name} readOnly style={inputStyle} />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>First name</span>
              <input value={invite.first_name || "-"} readOnly style={inputStyle} />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>Last name</span>
              <input value={invite.last_name || "-"} readOnly style={inputStyle} />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>Email</span>
              <input value={invite.email || ""} readOnly style={inputStyle} />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>Role</span>
              <input value={invite.role || "-"} readOnly style={inputStyle} />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>Password</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                style={inputStyle}
                autoComplete="new-password"
                required
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>Confirm password</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                style={inputStyle}
                autoComplete="new-password"
                required
              />
            </label>

            {submitError ? <div style={{ color: "#b00020", fontSize: 13 }}>{submitError}</div> : null}
            {successMessage ? (
              <div style={{ color: "#14532d", fontSize: 13 }}>{successMessage}</div>
            ) : null}

            <button
              type="submit"
              disabled={submitting || !!successMessage}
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
              {submitting ? "Creating account..." : "Create account"}
            </button>
          </form>
        ) : null}

        {!loading ? (
          <div style={{ marginTop: 10 }}>
            <Link
              to="/login"
              style={{
                display: "inline-block",
                padding: "8px 10px",
                borderRadius: 12,
                border: "1px solid #ddd",
                background: "white",
                color: "#111",
                textDecoration: "none",
                fontWeight: 700,
              }}
            >
              Go to login
            </Link>
          </div>
        ) : null}
      </section>
    </div>
  );
}
