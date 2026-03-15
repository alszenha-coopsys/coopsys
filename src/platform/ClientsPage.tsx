import React from "react";
import { Link } from "react-router-dom";
import CreateTenantForm from "./CreateTenantForm";
import PendingRecentInvitesSection from "./PendingRecentInvitesSection";

export default function ClientsPage() {
  const [refreshKey, setRefreshKey] = React.useState(0);

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: 14, display: "grid", gap: 14 }}>
      <section style={{ border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
        <h1 style={{ marginTop: 0, marginBottom: 8 }}>Clients</h1>
        <div style={{ opacity: 0.8 }}>
          Platform-level tenant bootstrap (phase 1): create client + pending invite.
        </div>
      </section>

      <CreateTenantForm
        onCreated={() => {
          setRefreshKey((value) => value + 1);
        }}
      />

      <PendingRecentInvitesSection refreshKey={refreshKey} />

      <div>
        <Link
          to="/platform-admin"
          style={{
            display: "inline-block",
            padding: "10px 12px",
            borderRadius: 12,
            border: "1px solid #ddd",
            background: "white",
            color: "#111",
            textDecoration: "none",
            fontWeight: 700,
          }}
        >
          Back to Platform Admin
        </Link>
      </div>
    </div>
  );
}
