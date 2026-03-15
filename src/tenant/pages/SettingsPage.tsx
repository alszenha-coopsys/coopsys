export default function SettingsPage() {
  return (
    <section style={{ border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
      <h2 style={{ marginTop: 0 }}>Settings</h2>
      <div style={{ opacity: 0.8 }}>
        Placeholder for tenant user management (create users, edit roles, delete users).
      </div>
      <div style={{ marginTop: 8, opacity: 0.75 }}>
        Planned roles for tenant area: <b>admin</b> and <b>viewer</b>.
      </div>
    </section>
  );
}

