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
        <h1 style={{ marginTop: 0, marginBottom: 8 }}>Administration de la plateforme</h1>
        <div style={{ opacity: 0.8 }}>
          {"Espace distinct pour les t\u00e2ches du propri\u00e9taire de la plateforme. Cette zone est s\u00e9par\u00e9e de l\u2019application client."}
        </div>
      </section>

      <section style={{ border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
        <h2 style={{ marginTop: 0 }}>Actions principales</h2>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/platform-admin/clients" style={linkStyle}>
            {"Cr\u00e9er un client"}
          </Link>
          <span style={{ ...linkStyle, opacity: 0.6 }}>
            {"Acceptation d\u2019invitation (prochaine \u00e9tape)"}
          </span>
          <span style={{ ...linkStyle, opacity: 0.6 }}>
            {"Cr\u00e9ation d\u2019appartenance \u00e0 l\u2019acceptation (prochaine \u00e9tape)"}
          </span>
        </div>
      </section>
    </div>
  );
}
