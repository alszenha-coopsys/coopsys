type SettingLine = {
  label: string;
  value: string;
};

function SettingSection({
  title,
  lines,
}: {
  title: string;
  lines: SettingLine[];
}) {
  return (
    <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
      <h3 style={{ marginTop: 0, marginBottom: 12, fontSize: 20 }}>{title}</h3>
      <div style={{ display: "grid", gap: 10 }}>
        {lines.map((line) => (
          <div
            key={`${title}-${line.label}`}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              border: "1px solid #eaeaea",
              borderRadius: 12,
              padding: "10px 12px",
              flexWrap: "wrap",
            }}
          >
            <span style={{ opacity: 0.82 }}>{line.label}</span>
            <strong style={{ textAlign: "right" }}>{line.value}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function SettingsPage() {
  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <h2 style={{ marginTop: 0, marginBottom: 8, fontSize: 30 }}>Paramètres</h2>
        <div style={{ opacity: 0.82, fontSize: 15, lineHeight: 1.4 }}>
          Gérez les informations essentielles du compte et de l’organisation.
        </div>
      </section>

      <SettingSection
        title="Profil"
        lines={[
          { label: "Nom", value: "Marie Gagnon" },
          { label: "Rôle", value: "Administratrice" },
          { label: "Courriel", value: "marie.gagnon@residencehorizon.ca" },
          { label: "Statut du compte", value: "Actif" },
        ]}
      />

      <SettingSection
        title="Organisation"
        lines={[
          { label: "Nom de l’organisation", value: "Coopérative Résidence Horizon" },
          { label: "NEQ", value: "1178456234" },
          { label: "Téléphone principal", value: "(819) 555-0148" },
          { label: "Adresse", value: "245, rue des Érables, Sherbrooke" },
        ]}
      />

      <SettingSection
        title="Utilisateurs"
        lines={[
          { label: "Utilisateurs actifs", value: "12" },
          { label: "Administrateurs", value: "2" },
          { label: "Lecteurs", value: "10" },
          { label: "Dernier accès", value: "Aujourd’hui à 09:18" },
        ]}
      />

      <SettingSection
        title="Langue"
        lines={[
          { label: "Langue par défaut", value: "Français" },
          { label: "Format de date", value: "JJ/MM/AAAA" },
          { label: "Format monétaire", value: "Dollar canadien (CAD)" },
        ]}
      />

      <SettingSection
        title="Sécurité"
        lines={[
          { label: "Niveau de sécurité", value: "Renforcé" },
          { label: "Double vérification", value: "Activée" },
          { label: "Dernière mise à jour du mot de passe", value: "15 février 2026" },
          { label: "Notifications de connexion", value: "Activées" },
        ]}
      />
    </div>
  );
}
