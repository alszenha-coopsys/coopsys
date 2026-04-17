import React from "react";

type OrganisationSection = "informations" | "gouvernance" | "documents";

type GeneralInfo = {
  nom: string;
  neq: string;
  adresse: string;
  ville: string;
  codePostal: string;
  dateConstitution: string;
  typeOrganisation: string;
};

type ContactInfo = {
  courrielPrincipal: string;
  telephone: string;
  personneContact: string;
  fonction: string;
};

type GovernanceInfo = {
  nombreMembresCa: string;
  derniereAssemblee: string;
  reglementInterne: "Oui" | "Non";
  statutDocumentaire: string;
};

type DocumentStatus = "Disponible" | "Partiel" | "Manquant" | "En mise à jour";

type DocumentRow = {
  id: string;
  nom: string;
  statut: DocumentStatus;
};

const initialGeneralInfo: GeneralInfo = {
  nom: "Coopérative Résidence Horizon",
  neq: "1178456234",
  adresse: "245, rue des Érables",
  ville: "Sherbrooke",
  codePostal: "J1H 4N2",
  dateConstitution: "12 avril 2018",
  typeOrganisation: "Coopérative d’habitation",
};

const initialContactInfo: ContactInfo = {
  courrielPrincipal: "administration.residence.horizon.long.courriel@exemple-quebec.ca",
  telephone: "(819) 555-0148",
  personneContact: "Marie Gagnon",
  fonction: "Présidente du CA",
};

const initialGovernanceInfo: GovernanceInfo = {
  nombreMembresCa: "7",
  derniereAssemblee: "28 janvier 2026",
  reglementInterne: "Oui",
  statutDocumentaire: "À jour (révision annuelle en cours)",
};

const initialDocuments: DocumentRow[] = [
  { id: "acte", nom: "Acte constitutif", statut: "Disponible" },
  { id: "reglements", nom: "Règlements généraux", statut: "Disponible" },
  { id: "proces", nom: "Procès-verbaux", statut: "Partiel" },
  { id: "politiques", nom: "Politiques internes", statut: "En mise à jour" },
  { id: "assurances", nom: "Assurances", statut: "Disponible" },
  { id: "autres", nom: "Autres documents", statut: "Partiel" },
];

function sectionButtonStyle(active: boolean): React.CSSProperties {
  return {
    minHeight: 42,
    padding: "8px 12px",
    borderRadius: 12,
    border: active ? "1px solid #111" : "1px solid #d9d9d9",
    background: active ? "#111" : "white",
    color: active ? "white" : "#111",
    cursor: "pointer",
    fontWeight: active ? 800 : 700,
    fontSize: 14,
  };
}

function fieldLabelStyle(): React.CSSProperties {
  return {
    fontSize: 13,
    opacity: 0.78,
    marginBottom: 6,
  };
}

function fieldInputStyle(): React.CSSProperties {
  return {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #ddd",
    boxSizing: "border-box",
    fontSize: 15,
  };
}

export default function OrganisationPage() {
  const [activeSection, setActiveSection] = React.useState<OrganisationSection>("informations");

  const [generalInfo, setGeneralInfo] = React.useState<GeneralInfo>(initialGeneralInfo);
  const [contactInfo, setContactInfo] = React.useState<ContactInfo>(initialContactInfo);
  const [governanceInfo, setGovernanceInfo] = React.useState<GovernanceInfo>(initialGovernanceInfo);
  const [documents, setDocuments] = React.useState<DocumentRow[]>(initialDocuments);

  const documentsDisponibles = React.useMemo(
    () => documents.filter((doc) => doc.statut === "Disponible").length,
    [documents]
  );

  const documentsPartiels = React.useMemo(
    () => documents.filter((doc) => doc.statut === "Partiel" || doc.statut === "En mise à jour").length,
    [documents]
  );

  const documentsManquants = React.useMemo(
    () => documents.filter((doc) => doc.statut === "Manquant").length,
    [documents]
  );

  const completionPercent = React.useMemo(() => {
    if (documents.length === 0) return 0;
    const weighted = documents.reduce((acc, doc) => {
      if (doc.statut === "Disponible") return acc + 1;
      if (doc.statut === "Partiel" || doc.statut === "En mise à jour") return acc + 0.5;
      return acc;
    }, 0);

    return Math.round((weighted / documents.length) * 100);
  }, [documents]);

  const statutDossier = completionPercent >= 85 ? "En bonne voie" : completionPercent >= 65 ? "À consolider" : "À compléter";

  function updateDocumentStatus(id: string, nextStatus: DocumentStatus) {
    setDocuments((prev) => prev.map((doc) => (doc.id === id ? { ...doc, statut: nextStatus } : doc)));
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <h2 style={{ marginTop: 0, marginBottom: 8, fontSize: 30 }}>Organisation</h2>
        <div style={{ opacity: 0.82, fontSize: 15, lineHeight: 1.4 }}>
          Dossier organisationnel: informations générales, gouvernance et documents de référence.
        </div>
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
        }}
      >
        <article style={{ border: "1px solid #eaeaea", borderRadius: 14, padding: 14, background: "white" }}>
          <div style={{ fontSize: 14, opacity: 0.82 }}>Documents disponibles</div>
          <div style={{ marginTop: 6, fontSize: 24, fontWeight: 900 }}>{documentsDisponibles}</div>
          <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>Sur {documents.length} documents suivis</div>
        </article>

        <article style={{ border: "1px solid #eaeaea", borderRadius: 14, padding: 14, background: "white" }}>
          <div style={{ fontSize: 14, opacity: 0.82 }}>Documents en traitement</div>
          <div style={{ marginTop: 6, fontSize: 24, fontWeight: 900 }}>{documentsPartiels}</div>
          <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>Partiels ou en mise à jour</div>
        </article>

        <article style={{ border: "1px solid #eaeaea", borderRadius: 14, padding: 14, background: "white" }}>
          <div style={{ fontSize: 14, opacity: 0.82 }}>Documents manquants</div>
          <div style={{ marginTop: 6, fontSize: 24, fontWeight: 900 }}>{documentsManquants}</div>
          <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>À compléter avant dépôt final</div>
        </article>

        <article style={{ border: "1px solid #eaeaea", borderRadius: 14, padding: 14, background: "white" }}>
          <div style={{ fontSize: 14, opacity: 0.82 }}>Niveau de complétion</div>
          <div style={{ marginTop: 6, fontSize: 24, fontWeight: 900 }}>{completionPercent} %</div>
          <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>Statut actuel: {statutDossier}</div>
        </article>
      </section>

      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 14 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setActiveSection("informations")}
            style={sectionButtonStyle(activeSection === "informations")}
          >
            Informations générales
          </button>

          <button
            type="button"
            onClick={() => setActiveSection("gouvernance")}
            style={sectionButtonStyle(activeSection === "gouvernance")}
          >
            Gouvernance
          </button>

          <button
            type="button"
            onClick={() => setActiveSection("documents")}
            style={sectionButtonStyle(activeSection === "documents")}
          >
            Documents
          </button>
        </div>
      </section>

      {activeSection === "informations" ? (
        <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
          <h3 style={{ marginTop: 0, marginBottom: 12, fontSize: 20 }}>Informations générales</h3>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
            <label>
              <div style={fieldLabelStyle()}>Nom de l’organisation</div>
              <input
                value={generalInfo.nom}
                onChange={(event) => setGeneralInfo((prev) => ({ ...prev, nom: event.target.value }))}
                style={fieldInputStyle()}
              />
            </label>

            <label>
              <div style={fieldLabelStyle()}>NEQ</div>
              <input
                value={generalInfo.neq}
                onChange={(event) => setGeneralInfo((prev) => ({ ...prev, neq: event.target.value }))}
                style={fieldInputStyle()}
              />
            </label>

            <label>
              <div style={fieldLabelStyle()}>Adresse</div>
              <input
                value={generalInfo.adresse}
                onChange={(event) => setGeneralInfo((prev) => ({ ...prev, adresse: event.target.value }))}
                style={fieldInputStyle()}
              />
            </label>

            <label>
              <div style={fieldLabelStyle()}>Ville</div>
              <input
                value={generalInfo.ville}
                onChange={(event) => setGeneralInfo((prev) => ({ ...prev, ville: event.target.value }))}
                style={fieldInputStyle()}
              />
            </label>

            <label>
              <div style={fieldLabelStyle()}>Code postal</div>
              <input
                value={generalInfo.codePostal}
                onChange={(event) => setGeneralInfo((prev) => ({ ...prev, codePostal: event.target.value }))}
                style={fieldInputStyle()}
              />
            </label>

            <label>
              <div style={fieldLabelStyle()}>Date de constitution</div>
              <input
                value={generalInfo.dateConstitution}
                onChange={(event) =>
                  setGeneralInfo((prev) => ({ ...prev, dateConstitution: event.target.value }))
                }
                style={fieldInputStyle()}
              />
            </label>

            <label>
              <div style={fieldLabelStyle()}>Type d’organisation</div>
              <input
                value={generalInfo.typeOrganisation}
                onChange={(event) =>
                  setGeneralInfo((prev) => ({ ...prev, typeOrganisation: event.target.value }))
                }
                style={fieldInputStyle()}
              />
            </label>
          </div>

          <div style={{ marginTop: 16, borderTop: "1px solid #efefef", paddingTop: 14 }}>
            <h4 style={{ marginTop: 0, marginBottom: 10, fontSize: 17 }}>Coordonnées</h4>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
              <label>
                <div style={fieldLabelStyle()}>Courriel principal</div>
                <input
                  value={contactInfo.courrielPrincipal}
                  onChange={(event) =>
                    setContactInfo((prev) => ({ ...prev, courrielPrincipal: event.target.value }))
                  }
                  style={fieldInputStyle()}
                />
              </label>

              <label>
                <div style={fieldLabelStyle()}>Téléphone</div>
                <input
                  value={contactInfo.telephone}
                  onChange={(event) => setContactInfo((prev) => ({ ...prev, telephone: event.target.value }))}
                  style={fieldInputStyle()}
                />
              </label>

              <label>
                <div style={fieldLabelStyle()}>Personne contact</div>
                <input
                  value={contactInfo.personneContact}
                  onChange={(event) =>
                    setContactInfo((prev) => ({ ...prev, personneContact: event.target.value }))
                  }
                  style={fieldInputStyle()}
                />
              </label>

              <label>
                <div style={fieldLabelStyle()}>Fonction</div>
                <input
                  value={contactInfo.fonction}
                  onChange={(event) => setContactInfo((prev) => ({ ...prev, fonction: event.target.value }))}
                  style={fieldInputStyle()}
                />
              </label>
            </div>
          </div>

          <div style={{ marginTop: 16, borderTop: "1px solid #efefef", paddingTop: 12 }}>
            <div style={{ fontSize: 13, opacity: 0.78 }}>Aperçu contact (démo)</div>
            <div
              style={{
                marginTop: 6,
                border: "1px solid #eaeaea",
                borderRadius: 12,
                padding: "10px 12px",
                overflowWrap: "anywhere",
                wordBreak: "break-word",
              }}
            >
              {contactInfo.courrielPrincipal}
            </div>
          </div>
        </section>
      ) : null}

      {activeSection === "gouvernance" ? (
        <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
          <h3 style={{ marginTop: 0, marginBottom: 12, fontSize: 20 }}>Gouvernance</h3>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
            <label>
              <div style={fieldLabelStyle()}>Nombre de membres du CA</div>
              <input
                value={governanceInfo.nombreMembresCa}
                onChange={(event) =>
                  setGovernanceInfo((prev) => ({ ...prev, nombreMembresCa: event.target.value }))
                }
                style={fieldInputStyle()}
              />
            </label>

            <label>
              <div style={fieldLabelStyle()}>Date de la dernière assemblée générale</div>
              <input
                value={governanceInfo.derniereAssemblee}
                onChange={(event) =>
                  setGovernanceInfo((prev) => ({ ...prev, derniereAssemblee: event.target.value }))
                }
                style={fieldInputStyle()}
              />
            </label>

            <label>
              <div style={fieldLabelStyle()}>Présence d’un règlement interne</div>
              <select
                value={governanceInfo.reglementInterne}
                onChange={(event) =>
                  setGovernanceInfo((prev) => ({
                    ...prev,
                    reglementInterne: event.target.value as GovernanceInfo["reglementInterne"],
                  }))
                }
                style={{ ...fieldInputStyle(), background: "white" }}
              >
                <option value="Oui">Oui</option>
                <option value="Non">Non</option>
              </select>
            </label>

            <label>
              <div style={fieldLabelStyle()}>Statut documentaire</div>
              <input
                value={governanceInfo.statutDocumentaire}
                onChange={(event) =>
                  setGovernanceInfo((prev) => ({ ...prev, statutDocumentaire: event.target.value }))
                }
                style={fieldInputStyle()}
              />
            </label>
          </div>

          <div
            style={{
              marginTop: 16,
              border: "1px solid #eaeaea",
              borderRadius: 12,
              padding: "12px 14px",
              background: "#fafafa",
            }}
          >
            <div style={{ fontWeight: 800, marginBottom: 8 }}>Synthèse de gouvernance</div>
            <div style={{ display: "grid", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <span style={{ opacity: 0.78 }}>Conseil d’administration</span>
                <strong>{governanceInfo.nombreMembresCa} membres</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <span style={{ opacity: 0.78 }}>Règlement interne</span>
                <strong>{governanceInfo.reglementInterne}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <span style={{ opacity: 0.78 }}>Dernière assemblée</span>
                <strong>{governanceInfo.derniereAssemblee}</strong>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {activeSection === "documents" ? (
        <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
          <h3 style={{ marginTop: 0, marginBottom: 12, fontSize: 20 }}>Documents de référence</h3>

          <div style={{ display: "grid", gap: 10 }}>
            {documents.map((doc) => (
              <article
                key={doc.id}
                style={{
                  border: "1px solid #eaeaea",
                  borderRadius: 12,
                  padding: "12px 14px",
                  display: "grid",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <strong>{doc.nom}</strong>
                  <select
                    value={doc.statut}
                    onChange={(event) => updateDocumentStatus(doc.id, event.target.value as DocumentStatus)}
                    style={{ ...fieldInputStyle(), width: 190, background: "white" }}
                  >
                    <option value="Disponible">Disponible</option>
                    <option value="Partiel">Partiel</option>
                    <option value="En mise à jour">En mise à jour</option>
                    <option value="Manquant">Manquant</option>
                  </select>
                </div>
              </article>
            ))}
          </div>

          <div
            style={{
              marginTop: 14,
              border: "1px solid #eaeaea",
              borderRadius: 12,
              padding: "12px 14px",
              background: "#fafafa",
            }}
          >
            <div style={{ fontWeight: 800, marginBottom: 8 }}>Résumé du dossier</div>
            <div style={{ display: "grid", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <span style={{ opacity: 0.78 }}>Dossier organisationnel</span>
                <strong>{statutDossier}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <span style={{ opacity: 0.78 }}>Documents essentiels</span>
                <strong>
                  {documentsDisponibles} disponibles / {documents.length}
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <span style={{ opacity: 0.78 }}>Recommandation</span>
                <strong style={{ color: completionPercent >= 80 ? "#14532d" : "#7a5600" }}>
                  {completionPercent >= 80
                    ? "Préparer la validation finale"
                    : "Compléter les documents prioritaires"}
                </strong>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
