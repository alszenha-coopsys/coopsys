import React from "react";
import { Link } from "react-router-dom";

type DocumentEtat = "Disponible" | "À compléter" | "En révision";

type DocumentItem = {
  id: string;
  nom: string;
  etat: DocumentEtat;
};

type HistoriqueItem = {
  date: string;
  action: string;
  categorie: string;
};

type InterventionItem = {
  annee: number;
  intervention: string;
  priorite: "Faible" | "Moyenne" | "Élevée";
  coutEstime: string;
};

type ImmeubleItem = {
  id: string;
  nom: string;
  adresse: string;
  unites: number;
  anneeConstruction: number;
  typologie: string;
  statutGeneral: "Très bon" | "Bon" | "Sous surveillance";
  derniereInspection: string;
  prochaineIntervention: string;
  observation: string;
  documents: DocumentItem[];
  historique: HistoriqueItem[];
  interventions: InterventionItem[];
};

const initialImmeubles: ImmeubleItem[] = [
  {
    id: "immeuble-parc",
    nom: "Immeuble du Parc",
    adresse: "1180, rue du Conseil, Sherbrooke, QC",
    unites: 28,
    anneeConstruction: 1998,
    typologie: "Résidentiel multifamilial (3 1/2 à 5 1/2)",
    statutGeneral: "Bon",
    derniereInspection: "05 février 2026",
    prochaineIntervention: "Révision de toiture — septembre 2026",
    observation: "Toiture suivie; entretien préventif trimestriel en place.",
    documents: [
      { id: "fpi", nom: "Fiche technique bâtiment", etat: "Disponible" },
      { id: "rap-ins", nom: "Rapport d’inspection", etat: "Disponible" },
      { id: "plan-ent", nom: "Plan d’entretien", etat: "En révision" },
    ],
    historique: [
      { date: "2025-10-12", action: "Remplacement de deux pompes", categorie: "Mécanique" },
      { date: "2025-06-28", action: "Entretien de la membrane", categorie: "Toiture" },
      { date: "2024-11-19", action: "Inspection annuelle incendie", categorie: "Sécurité" },
    ],
    interventions: [
      { annee: 2026, intervention: "Révision de toiture", priorite: "Moyenne", coutEstime: "38 000 $" },
      { annee: 2028, intervention: "Fenestration partielle", priorite: "Moyenne", coutEstime: "92 000 $" },
    ],
  },
  {
    id: "residence-pins",
    nom: "Résidence des Pins",
    adresse: "245, avenue du Parc, Sherbrooke, QC",
    unites: 34,
    anneeConstruction: 2006,
    typologie: "Habitation communautaire mixte",
    statutGeneral: "Très bon",
    derniereInspection: "22 janvier 2026",
    prochaineIntervention: "Inspection enveloppe — novembre 2026",
    observation: "Systèmes mécaniques modernisés en 2024; aucun enjeu critique.",
    documents: [
      { id: "fpi", nom: "Fiche technique bâtiment", etat: "Disponible" },
      { id: "rap-ins", nom: "Rapport d’inspection", etat: "Disponible" },
      { id: "plan-ent", nom: "Plan d’entretien", etat: "Disponible" },
    ],
    historique: [
      { date: "2025-12-03", action: "Calibration des systèmes de chauffage", categorie: "Mécanique" },
      { date: "2025-04-16", action: "Inspection des balcons", categorie: "Structure" },
      { date: "2024-09-08", action: "Audit énergétique", categorie: "Énergie" },
    ],
    interventions: [
      { annee: 2027, intervention: "Inspection enveloppe", priorite: "Faible", coutEstime: "16 500 $" },
      { annee: 2030, intervention: "Mise à niveau ventilation", priorite: "Moyenne", coutEstime: "58 000 $" },
    ],
  },
  {
    id: "habitation-verger",
    nom: "Habitation du Verger",
    adresse: "67, rue du Verger, Sherbrooke, QC",
    unites: 24,
    anneeConstruction: 1992,
    typologie: "Résidentiel familial",
    statutGeneral: "Sous surveillance",
    derniereInspection: "14 décembre 2025",
    prochaineIntervention: "Réfection de balcons — août 2026",
    observation: "Planifié: réfection partielle des balcons avant l’automne 2026.",
    documents: [
      { id: "fpi", nom: "Fiche technique bâtiment", etat: "Disponible" },
      { id: "rap-ins", nom: "Rapport d’inspection", etat: "En révision" },
      { id: "plan-ent", nom: "Plan d’entretien", etat: "À compléter" },
    ],
    historique: [
      { date: "2025-11-21", action: "Inspection des garde-corps", categorie: "Structure" },
      { date: "2025-07-10", action: "Réparation ciblée maçonnerie", categorie: "Enveloppe" },
      { date: "2024-10-04", action: "Entretien chauffe-eau central", categorie: "Mécanique" },
    ],
    interventions: [
      { annee: 2026, intervention: "Réfection de balcons", priorite: "Élevée", coutEstime: "126 000 $" },
      { annee: 2029, intervention: "Remplacement chauffe-eau", priorite: "Moyenne", coutEstime: "49 000 $" },
    ],
  },
];

function sectionTitleStyle(): React.CSSProperties {
  return {
    marginTop: 0,
    marginBottom: 12,
    fontSize: 20,
  };
}

function actionLinkStyle(): React.CSSProperties {
  return {
    display: "inline-block",
    minHeight: 44,
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid #d9d9d9",
    background: "white",
    color: "#111",
    textDecoration: "none",
    fontWeight: 700,
  };
}

export default function ImmeublesPage() {
  const [immeubles, setImmeubles] = React.useState<ImmeubleItem[]>(initialImmeubles);
  const [selectedId, setSelectedId] = React.useState<string>(initialImmeubles[0]?.id || "");

  const selectedImmeuble = React.useMemo(
    () => immeubles.find((immeuble) => immeuble.id === selectedId) || immeubles[0] || null,
    [immeubles, selectedId]
  );

  const nombreImmeubles = immeubles.length;
  const nombreTotalUnites = immeubles.reduce((acc, immeuble) => acc + immeuble.unites, 0);

  const anneeMoyenneConstruction = React.useMemo(() => {
    if (immeubles.length === 0) return 0;
    return Math.round(
      immeubles.reduce((acc, immeuble) => acc + immeuble.anneeConstruction, 0) / immeubles.length
    );
  }, [immeubles]);

  const statutGlobal = React.useMemo(() => {
    const hasSurveillance = immeubles.some((immeuble) => immeuble.statutGeneral === "Sous surveillance");
    return hasSurveillance ? "Bon avec priorités ciblées" : "Très bon";
  }, [immeubles]);

  function updateSelectedImmeuble(patch: Partial<ImmeubleItem>) {
    if (!selectedImmeuble) return;

    setImmeubles((prev) =>
      prev.map((immeuble) =>
        immeuble.id === selectedImmeuble.id ? { ...immeuble, ...patch } : immeuble
      )
    );
  }

  function updateSelectedDocument(documentId: string, etat: DocumentEtat) {
    if (!selectedImmeuble) return;

    setImmeubles((prev) =>
      prev.map((immeuble) => {
        if (immeuble.id !== selectedImmeuble.id) return immeuble;

        return {
          ...immeuble,
          documents: immeuble.documents.map((doc) =>
            doc.id === documentId ? { ...doc, etat } : doc
          ),
        };
      })
    );
  }

  if (!selectedImmeuble) {
    return null;
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <h2 style={{ marginTop: 0, marginBottom: 8, fontSize: 30 }}>Immeubles</h2>
        <div style={{ opacity: 0.82, fontSize: 15, lineHeight: 1.4 }}>
          Répertoire du parc immobilier avec fiche détaillée de gestion, documents et suivi des travaux.
        </div>
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 12,
        }}
      >
        <article style={{ border: "1px solid #eaeaea", borderRadius: 14, padding: 14, background: "white" }}>
          <div style={{ fontSize: 14, opacity: 0.82 }}>Nombre d’immeubles</div>
          <div style={{ marginTop: 6, fontSize: 24, fontWeight: 900 }}>{nombreImmeubles}</div>
          <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>Actifs dans le portefeuille</div>
        </article>

        <article style={{ border: "1px solid #eaeaea", borderRadius: 14, padding: 14, background: "white" }}>
          <div style={{ fontSize: 14, opacity: 0.82 }}>Nombre total d’unités</div>
          <div style={{ marginTop: 6, fontSize: 24, fontWeight: 900 }}>{nombreTotalUnites}</div>
          <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>Capacité locative du parc</div>
        </article>

        <article style={{ border: "1px solid #eaeaea", borderRadius: 14, padding: 14, background: "white" }}>
          <div style={{ fontSize: 14, opacity: 0.82 }}>Année moyenne de construction</div>
          <div style={{ marginTop: 6, fontSize: 24, fontWeight: 900 }}>{anneeMoyenneConstruction}</div>
          <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>Estimation du parc global</div>
        </article>

        <article style={{ border: "1px solid #eaeaea", borderRadius: 14, padding: 14, background: "white" }}>
          <div style={{ fontSize: 14, opacity: 0.82 }}>État général du parc</div>
          <div style={{ marginTop: 6, fontSize: 24, fontWeight: 900 }}>{statutGlobal}</div>
          <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>Suivi préventif actif</div>
        </article>
      </section>

      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <h3 style={sectionTitleStyle()}>Répertoire et fiche immeuble</h3>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(280px, 360px) minmax(0, 1fr)",
            gap: 14,
          }}
        >
          <div style={{ display: "grid", gap: 10 }}>
            {immeubles.map((immeuble) => (
              <button
                key={immeuble.id}
                type="button"
                onClick={() => setSelectedId(immeuble.id)}
                style={{
                  textAlign: "left",
                  border: selectedId === immeuble.id ? "1px solid #111" : "1px solid #eaeaea",
                  borderRadius: 12,
                  padding: "12px 14px",
                  background: selectedId === immeuble.id ? "#f7f7f7" : "white",
                  cursor: "pointer",
                  display: "grid",
                  gap: 5,
                }}
              >
                <strong style={{ fontSize: 15 }}>{immeuble.nom}</strong>
                <span style={{ fontSize: 13, opacity: 0.8 }}>{immeuble.adresse}</span>
                <span style={{ fontSize: 13, opacity: 0.8 }}>
                  {immeuble.unites} unités · Statut: {immeuble.statutGeneral}
                </span>
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gap: 12 }}>
            <article style={{ border: "1px solid #eaeaea", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontWeight: 800, marginBottom: 8 }}>{selectedImmeuble.nom}</div>
              <div style={{ display: "grid", gap: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <span style={{ opacity: 0.78 }}>Adresse</span>
                  <strong>{selectedImmeuble.adresse}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <span style={{ opacity: 0.78 }}>Typologie</span>
                  <strong>{selectedImmeuble.typologie}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <span style={{ opacity: 0.78 }}>Unités</span>
                  <strong>{selectedImmeuble.unites}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <span style={{ opacity: 0.78 }}>Dernière inspection</span>
                  <strong>{selectedImmeuble.derniereInspection}</strong>
                </div>
              </div>
            </article>

            <article style={{ border: "1px solid #eaeaea", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontWeight: 800, marginBottom: 8 }}>Suivi opérationnel (modifiable en démo)</div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                <label style={{ display: "grid", gap: 6 }}>
                  <span style={{ fontSize: 13, opacity: 0.78 }}>Statut général</span>
                  <select
                    value={selectedImmeuble.statutGeneral}
                    onChange={(event) =>
                      updateSelectedImmeuble({
                        statutGeneral: event.target.value as ImmeubleItem["statutGeneral"],
                      })
                    }
                    style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd", background: "white" }}
                  >
                    <option value="Très bon">Très bon</option>
                    <option value="Bon">Bon</option>
                    <option value="Sous surveillance">Sous surveillance</option>
                  </select>
                </label>

                <label style={{ display: "grid", gap: 6 }}>
                  <span style={{ fontSize: 13, opacity: 0.78 }}>Prochaine intervention</span>
                  <input
                    value={selectedImmeuble.prochaineIntervention}
                    onChange={(event) =>
                      updateSelectedImmeuble({ prochaineIntervention: event.target.value })
                    }
                    style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd", boxSizing: "border-box" }}
                  />
                </label>

                <label style={{ display: "grid", gap: 6, gridColumn: "1 / -1" }}>
                  <span style={{ fontSize: 13, opacity: 0.78 }}>Observation</span>
                  <textarea
                    value={selectedImmeuble.observation}
                    onChange={(event) => updateSelectedImmeuble({ observation: event.target.value })}
                    rows={3}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd", boxSizing: "border-box", resize: "vertical" }}
                  />
                </label>
              </div>
            </article>

            <article style={{ border: "1px solid #eaeaea", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontWeight: 800, marginBottom: 8 }}>Documents liés</div>
              <div style={{ display: "grid", gap: 8 }}>
                {selectedImmeuble.documents.map((doc) => (
                  <div
                    key={doc.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 10,
                      alignItems: "center",
                      flexWrap: "wrap",
                      border: "1px solid #efefef",
                      borderRadius: 10,
                      padding: "8px 10px",
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{doc.nom}</span>
                    <select
                      value={doc.etat}
                      onChange={(event) =>
                        updateSelectedDocument(doc.id, event.target.value as DocumentEtat)
                      }
                      style={{ minWidth: 170, padding: "8px 10px", borderRadius: 10, border: "1px solid #ddd", background: "white" }}
                    >
                      <option value="Disponible">Disponible</option>
                      <option value="En révision">En révision</option>
                      <option value="À compléter">À compléter</option>
                    </select>
                  </div>
                ))}
              </div>
            </article>

            <article style={{ border: "1px solid #eaeaea", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontWeight: 800, marginBottom: 8 }}>Historique entretien / travaux</div>
              <div style={{ display: "grid", gap: 8 }}>
                {selectedImmeuble.historique.map((item) => (
                  <div
                    key={`${item.date}-${item.action}`}
                    style={{
                      border: "1px solid #efefef",
                      borderRadius: 10,
                      padding: "8px 10px",
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <span>{item.action}</span>
                    <span style={{ opacity: 0.78 }}>{item.date} · {item.categorie}</span>
                  </div>
                ))}
              </div>
            </article>

            <article style={{ border: "1px solid #eaeaea", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontWeight: 800, marginBottom: 8 }}>Prochaines interventions</div>
              <div style={{ display: "grid", gap: 8 }}>
                {selectedImmeuble.interventions.map((item) => (
                  <div
                    key={`${item.annee}-${item.intervention}`}
                    style={{
                      border: "1px solid #efefef",
                      borderRadius: 10,
                      padding: "8px 10px",
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <span>
                      {item.annee} · {item.intervention}
                    </span>
                    <span style={{ opacity: 0.78 }}>
                      Priorité {item.priorite} · {item.coutEstime}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </div>
      </section>

      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>Actions rapides</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/tenant/organisation" style={actionLinkStyle()}>
            Organisation
          </Link>
          <Link to="/tenant/finances?section=loyers" style={actionLinkStyle()}>
            Finances · Loyers
          </Link>
          <Link to="/tenant/finances?section=projection" style={actionLinkStyle()}>
            Finances · Projection
          </Link>
        </div>
      </section>
    </div>
  );
}
