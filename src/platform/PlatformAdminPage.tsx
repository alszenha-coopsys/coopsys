import { Link } from "react-router-dom";
import type { CSSProperties } from "react";

const linkStyle: CSSProperties = {
  display: "inline-block",
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid #ddd",
  background: "white",
  color: "#111",
  textDecoration: "none",
  fontWeight: 700,
};

export default function PlatformAdminPage() {
  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: 14, display: "grid", gap: 14 }}>
      <section style={{ border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
        <h1 style={{ marginTop: 0, marginBottom: 8 }}>Platform Administration</h1>
        <div style={{ opacity: 0.8 }}>
          Separate area for platform owner tasks. This is not part of the tenant-facing app.
        </div>
      </section>

      <section style={{ border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
        <h2 style={{ marginTop: 0 }}>Core actions</h2>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/platform-admin/clients" style={linkStyle}>
            Create Tenant
          </Link>
          <span style={{ ...linkStyle, opacity: 0.6 }}>Invite acceptance (next step)</span>
          <span style={{ ...linkStyle, opacity: 0.6 }}>Membership creation on accept (next step)</span>
        </div>
      </section>
    </div>
  );
}
