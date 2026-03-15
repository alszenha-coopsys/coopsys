import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "./useAuth";

export default function LoginPage() {
  const { user, role, loading, signInWithPassword, signOut } = useAuth();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string>("");
  const [submitting, setSubmitting] = React.useState(false);

  if (!loading && user && role === "platform_admin") {
    return <Navigate to="/platform-admin" replace />;
  }

  if (!loading && user && (role === "admin" || role === "viewer")) {
    return <Navigate to="/tenant/administration" replace />;
  }

  if (!loading && user && !role) {
    return (
      <div style={{ maxWidth: 420, margin: "40px auto", padding: 14 }}>
        <section style={{ border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
          <h1 style={{ marginTop: 0 }}>Access not configured</h1>
          <div style={{ opacity: 0.8, marginBottom: 12 }}>
            Your account is authenticated, but no application role is assigned.
          </div>
          <button
            type="button"
            onClick={() => {
              void signOut();
            }}
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              border: "1px solid #ddd",
              background: "white",
              cursor: "pointer",
              fontWeight: 700,
            }}
          >
            Sign out
          </button>
        </section>
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    const authError = await signInWithPassword(email.trim(), password);
    if (authError) {
      setError(authError);
    }

    setSubmitting(false);
  }

  return (
    <div style={{ maxWidth: 420, margin: "40px auto", padding: 14 }}>
      <section style={{ border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
        <h1 style={{ marginTop: 0 }}>Login</h1>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 10 }}>
          <label style={{ display: "grid", gap: 6 }}>
            <span style={{ fontWeight: 700 }}>Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 10,
                border: "1px solid #ddd",
                boxSizing: "border-box",
              }}
              required
            />
          </label>

          <label style={{ display: "grid", gap: 6 }}>
            <span style={{ fontWeight: 700 }}>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 10,
                border: "1px solid #ddd",
                boxSizing: "border-box",
              }}
              required
            />
          </label>

          {error ? <div style={{ color: "#b00020", fontSize: 13 }}>{error}</div> : null}

          <button
            type="submit"
            disabled={loading || submitting}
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
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>
    </div>
  );
}
