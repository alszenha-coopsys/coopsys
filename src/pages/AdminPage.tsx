// src/pages/AdminPage.tsx
import React, { useMemo, useState } from "react";
import {
  LOGEMENT_TYPES,
  STORAGE_KEY_ADMIN,
  defaultAdminData,
  formatCAD,
  sumLogements,
  toNumber,
  uid,
} from "../core/coopsys";
import type {
  AdminParamsData,
  CompteAdmin,
  Immeuble,
  LogementRow,
  LogementType,
} from "../core/coopsys";

/* =========================
   UI HELPERS
========================= */

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
}) {
  return (
    <label style={{ display: "grid", gap: 6 }}>
      <span style={{ fontWeight: 600 }}>{label}</span>
      <input
        disabled={disabled}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        style={{
          padding: "10px 12px",
          borderRadius: 10,
          border: "1px solid #ddd",
          outline: "none",
          background: disabled ? "#f6f6f6" : "white",
          opacity: disabled ? 0.9 : 1,
        }}
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <label style={{ display: "grid", gap: 6 }}>
      <span style={{ fontWeight: 600 }}>{label}</span>
      <textarea
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        style={{
          padding: "10px 12px",
          borderRadius: 10,
          border: "1px solid #ddd",
          outline: "none",
          resize: "vertical",
        }}
      />
    </label>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section style={{ border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
      <h2 style={{ marginTop: 0 }}>{title}</h2>
      {children}
    </section>
  );
}

function Modal({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.35)",
        zIndex: 9999,
        display: "grid",
        placeItems: "center",
        padding: 16,
      }}
      onMouseDown={onClose}
    >
      <div
        style={{
          width: "min(760px, 100%)",
          background: "white",
          borderRadius: 16,
          border: "1px solid #eee",
          boxShadow: "0 10px 30px rgba(0,0,0,0.18)",
          padding: 14,
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 10,
            alignItems: "center",
          }}
        >
          <div style={{ fontWeight: 900, fontSize: 16 }}>{title}</div>
          <button
            onClick={onClose}
            style={{
              padding: "8px 10px",
              borderRadius: 12,
              border: "1px solid #ddd",
              background: "white",
              cursor: "pointer",
            }}
          >
            Fermer
          </button>
        </div>
        <div style={{ marginTop: 12 }}>{children}</div>
      </div>
    </div>
  );
}

/* =========================
   PAGE
========================= */

export default function AdminPage({
  data,
  onChange,
}: {
  data: AdminParamsData;
  onChange: (next: AdminParamsData) => void;
}) {
  const completion = useMemo(() => {
    const values: string[] = [];
    values.push(
      data.organisation.organisation,
      data.organisation.neq,
      data.organisation.adresseOrganisation,
      data.organisation.telephoneOrganisation,
      data.organisation.courrielOrganisation,
      data.gestionnaire.gestionnaireNomPrenom,
      data.gestionnaire.telephoneGestionnaire,
      data.gestionnaire.courrielGestionnaire,
      data.legal.dateImmatriculation,
      data.legal.formeJuridique,
      data.legal.dateConstitution,
      data.legal.regimeConstitutif,
      data.legal.administrateursDirigeants,
      data.legal.comites
    );

    for (const imm of data.immeubles) {
      values.push(
        imm.adresseImmeuble,
        imm.anneeConstruction,
        imm.superficies,
        imm.quantiteEtages
      );
      for (const r of imm.logementsParType || [])
        values.push(r.type, r.quantite, r.notes);
    }

    const filled = values.filter((v) => String(v ?? "").trim().length > 0).length;
    const total = values.length || 1;
    return Math.round((filled / total) * 100);
  }, [data]);

  function reset() {
    if (!confirm("Réinitialiser tous les champs ?")) return;
    onChange(defaultAdminData);
    localStorage.removeItem(STORAGE_KEY_ADMIN);
  }

  function update(patch: Partial<AdminParamsData>) {
    onChange({ ...data, ...patch });
  }

  function addImmeuble() {
    update({
      immeubles: [
        ...data.immeubles,
        {
          id: uid(),
          adresseImmeuble: "",
          anneeConstruction: "",
          superficies: "",
          quantiteEtages: "",
          logementsParType: [{ id: uid(), type: "3 1/2", quantite: "", notes: "" }],
        },
      ],
    });
  }

  function removeImmeuble(id: string) {
    const next = data.immeubles.filter((i) => i.id !== id);
    update({ immeubles: next.length > 0 ? next : data.immeubles });
  }

  function updateImmeuble(id: string, patch: Partial<Immeuble>) {
    update({
      immeubles: data.immeubles.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    });
  }

  function addLogementRow(immeubleId: string) {
    update({
      immeubles: data.immeubles.map((imm) =>
        imm.id === immeubleId
          ? {
              ...imm,
              logementsParType: [
                ...(imm.logementsParType || []),
                { id: uid(), type: "3 1/2", quantite: "", notes: "" },
              ],
            }
          : imm
      ),
    });
  }

  function removeLogementRow(immeubleId: string, rowId: string) {
    update({
      immeubles: data.immeubles.map((imm) => {
        if (imm.id !== immeubleId) return imm;
        const next = (imm.logementsParType || []).filter((r) => r.id !== rowId);
        return { ...imm, logementsParType: next.length > 0 ? next : imm.logementsParType };
      }),
    });
  }

  function updateLogementRow(
    immeubleId: string,
    rowId: string,
    patch: Partial<LogementRow>
  ) {
    update({
      immeubles: data.immeubles.map((imm) =>
        imm.id === immeubleId
          ? {
              ...imm,
              logementsParType: (imm.logementsParType || []).map((r) =>
                r.id === rowId ? { ...r, ...patch } : r
              ),
            }
          : imm
      ),
    });
  }

  /* ===== Comptes modal ===== */
  const [compteModalOpen, setCompteModalOpen] = useState(false);
  const [compteMode, setCompteMode] = useState<"add" | "edit" | "details">("add");
  const [activeCompte, setActiveCompte] = useState<CompteAdmin | null>(null);

  function openAddCompte() {
    setCompteMode("add");
    setActiveCompte({
      id: uid(),
      typeCompte: "Courant",
      banque: "",
      numeroCompte: "",
      gestionnaireNom: "",
      gestionnaireEmail: "",
      gestionnaireTelephone: "",
      solde: "",
      dateSolde: "",
      tauxInteret: "",
      notes: "",
    });
    setCompteModalOpen(true);
  }

  function openEditCompte(c: CompteAdmin) {
    setCompteMode("edit");
    setActiveCompte({ ...c });
    setCompteModalOpen(true);
  }

  function openDetailsCompte(c: CompteAdmin) {
    setCompteMode("details");
    setActiveCompte({ ...c });
    setCompteModalOpen(true);
  }

  function saveCompte() {
    if (!activeCompte) return;
    if (compteMode === "add") {
      update({ comptes: [...(data.comptes || []), activeCompte] });
    } else if (compteMode === "edit") {
      update({
        comptes: (data.comptes || []).map((x) =>
          x.id === activeCompte.id ? activeCompte : x
        ),
      });
    }
    setCompteModalOpen(false);
  }

  function removeCompte(id: string) {
    update({ comptes: (data.comptes || []).filter((c) => c.id !== id) });
  }

  const totalComptes = useMemo(() => {
    return (data.comptes || []).reduce((acc, c) => acc + toNumber(c.solde), 0);
  }, [data.comptes]);

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #ddd",
    outline: "none",
    boxSizing: "border-box",
    minWidth: 0,
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          alignItems: "center",
          padding: 12,
          border: "1px solid #eee",
          borderRadius: 14,
        }}
      >
        <div>
          <div style={{ fontWeight: 700 }}>Progression: {completion}%</div>
          <div style={{ fontSize: 13, opacity: 0.8 }}>Sauvegarde auto (via App)</div>
        </div>
        <button
          onClick={reset}
          style={{
            padding: "10px 12px",
            borderRadius: 12,
            border: "1px solid #ddd",
            background: "white",
            cursor: "pointer",
          }}
        >
          Réinitialiser
        </button>
      </div>

      <Section title="Organisation">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field
            label="Organisation"
            value={data.organisation.organisation}
            onChange={(v) => update({ organisation: { ...data.organisation, organisation: v } })}
            placeholder="Ex.: Coopérative XYZ"
          />
          <Field
            label="NEQ"
            value={data.organisation.neq}
            onChange={(v) => update({ organisation: { ...data.organisation, neq: v } })}
            placeholder="Ex.: 1234567890"
          />
        </div>

        <div style={{ marginTop: 12 }}>
          <Field
            label="Adresse (organisation)"
            value={data.organisation.adresseOrganisation}
            onChange={(v) => update({ organisation: { ...data.organisation, adresseOrganisation: v } })}
            placeholder="Ex.: 123 rue ..., Sherbrooke, QC"
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
          <Field
            label="Téléphone (organisation)"
            value={data.organisation.telephoneOrganisation}
            onChange={(v) => update({ organisation: { ...data.organisation, telephoneOrganisation: v } })}
            placeholder="Ex.: (819) 123-4567"
          />
          <Field
            label="Courriel (organisation)"
            type="email"
            value={data.organisation.courrielOrganisation}
            onChange={(v) => update({ organisation: { ...data.organisation, courrielOrganisation: v } })}
            placeholder="Ex.: info@coop.ca"
          />
        </div>
      </Section>

      <Section title="Gestionnaire">
        <Field
          label="Nom et prénom"
          value={data.gestionnaire.gestionnaireNomPrenom}
          onChange={(v) => update({ gestionnaire: { ...data.gestionnaire, gestionnaireNomPrenom: v } })}
          placeholder="Ex.: Prénom Nom"
        />

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
          <Field
            label="Téléphone"
            value={data.gestionnaire.telephoneGestionnaire}
            onChange={(v) => update({ gestionnaire: { ...data.gestionnaire, telephoneGestionnaire: v } })}
            placeholder="Ex.: (819) 123-4567"
          />
          <Field
            label="Courriel"
            type="email"
            value={data.gestionnaire.courrielGestionnaire}
            onChange={(v) => update({ gestionnaire: { ...data.gestionnaire, courrielGestionnaire: v } })}
            placeholder="Ex.: prenom.nom@coop.ca"
          />
        </div>
      </Section>

      <Section title="Informations légales">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field
            label="Date d'immatriculation"
            type="date"
            value={data.legal.dateImmatriculation}
            onChange={(v) => update({ legal: { ...data.legal, dateImmatriculation: v } })}
          />
          <Field
            label="Date de la constitution"
            type="date"
            value={data.legal.dateConstitution}
            onChange={(v) => update({ legal: { ...data.legal, dateConstitution: v } })}
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
          <Field
            label="Forme juridique"
            value={data.legal.formeJuridique}
            onChange={(v) => update({ legal: { ...data.legal, formeJuridique: v } })}
            placeholder="Ex.: Coopérative d’habitation"
          />
          <Field
            label="Régime constitutif"
            value={data.legal.regimeConstitutif}
            onChange={(v) => update({ legal: { ...data.legal, regimeConstitutif: v } })}
            placeholder="Ex.: Loi sur les coopératives"
          />
        </div>

        <div style={{ marginTop: 12 }}>
          <TextArea
            label="Administrateurs, dirigeants"
            value={data.legal.administrateursDirigeants}
            onChange={(v) => update({ legal: { ...data.legal, administrateursDirigeants: v } })}
            placeholder="Liste des personnes, rôles, etc."
            rows={4}
          />
        </div>

        <div style={{ marginTop: 12 }}>
          <TextArea
            label="Comités"
            value={data.legal.comites}
            onChange={(v) => update({ legal: { ...data.legal, comites: v } })}
            placeholder="Ex.: Comité entretien, finances, RH..."
            rows={3}
          />
        </div>
      </Section>

      <Section title="Immeubles">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <p style={{ marginTop: 0, marginBottom: 10, opacity: 0.8 }}>
            Ajoutez un ou plusieurs immeubles (liste).
          </p>
          <button
            onClick={addImmeuble}
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              border: "1px solid #ddd",
              background: "white",
              cursor: "pointer",
              height: 40,
            }}
          >
            + Ajouter un immeuble
          </button>
        </div>

        <div style={{ display: "grid", gap: 12 }}>
          {data.immeubles.map((imm, idx) => (
            <div key={imm.id} style={{ border: "1px solid #eee", borderRadius: 14, padding: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <div style={{ fontWeight: 700 }}>Immeuble {idx + 1}</div>
                {data.immeubles.length > 1 ? (
                  <button
                    onClick={() => removeImmeuble(imm.id)}
                    style={{
                      padding: "8px 10px",
                      borderRadius: 12,
                      border: "1px solid #ddd",
                      background: "white",
                      cursor: "pointer",
                    }}
                  >
                    Supprimer
                  </button>
                ) : null}
              </div>

              <div style={{ marginTop: 12 }}>
                <Field
                  label="Adresse"
                  value={imm.adresseImmeuble}
                  onChange={(v) => updateImmeuble(imm.id, { adresseImmeuble: v })}
                  placeholder="Ex.: 456 rue ..., Sherbrooke, QC"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
                <Field
                  label="Année de construction"
                  value={imm.anneeConstruction}
                  onChange={(v) => updateImmeuble(imm.id, { anneeConstruction: v })}
                  placeholder="Ex.: 1998"
                />
                <Field
                  label="Superficies (certificat de localisation)"
                  value={imm.superficies}
                  onChange={(v) => updateImmeuble(imm.id, { superficies: v })}
                  placeholder="Ex.: 1 245 m² / texte libre"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
                <Field
                  label="Quantité de logements (calculé automatiquement)"
                  value={String(sumLogements(imm))}
                  onChange={() => {}}
                  disabled
                />
                <Field
                  label="Quantité d’étages"
                  value={imm.quantiteEtages}
                  onChange={(v) => updateImmeuble(imm.id, { quantiteEtages: v })}
                  placeholder="Ex.: 3"
                />
              </div>

              <div style={{ marginTop: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                  <div style={{ fontWeight: 700 }}>Types de logements</div>
                  <button
                    onClick={() => addLogementRow(imm.id)}
                    style={{
                      padding: "8px 10px",
                      borderRadius: 12,
                      border: "1px solid #ddd",
                      background: "white",
                      cursor: "pointer",
                    }}
                  >
                    + Ajouter une ligne
                  </button>
                </div>

                <div style={{ marginTop: 10, overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Type</th>
                        <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Quantité</th>
                        <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Notes</th>
                        <th style={{ padding: 10, borderBottom: "1px solid #eee" }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {(imm.logementsParType || []).map((row) => (
                        <tr key={row.id}>
                          <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>
                            <select
                              value={row.type}
                              onChange={(e) =>
                                updateLogementRow(imm.id, row.id, { type: e.target.value as LogementType })
                              }
                              style={{
                                width: "100%",
                                padding: "10px 12px",
                                borderRadius: 10,
                                border: "1px solid #ddd",
                                background: "white",
                              }}
                            >
                              {LOGEMENT_TYPES.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>
                            <input
                              value={row.quantite}
                              onChange={(e) => updateLogementRow(imm.id, row.id, { quantite: e.target.value })}
                              placeholder="Ex.: 12"
                              style={{
                                width: "100%",
                                padding: "10px 12px",
                                borderRadius: 10,
                                border: "1px solid #ddd",
                                outline: "none",
                              }}
                            />
                          </td>

                          <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>
                            <input
                              value={row.notes}
                              onChange={(e) => updateLogementRow(imm.id, row.id, { notes: e.target.value })}
                              placeholder="Ex.: rénové en 2024"
                              style={{
                                width: "100%",
                                padding: "10px 12px",
                                borderRadius: 10,
                                border: "1px solid #ddd",
                                outline: "none",
                              }}
                            />
                          </td>

                          <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2", textAlign: "right" }}>
                            {(imm.logementsParType || []).length > 1 ? (
                              <button
                                onClick={() => removeLogementRow(imm.id, row.id)}
                                style={{
                                  padding: "8px 10px",
                                  borderRadius: 12,
                                  border: "1px solid #ddd",
                                  background: "white",
                                  cursor: "pointer",
                                }}
                              >
                                Supprimer
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* ===== Comptes ===== */}
      <Section title="Comptes bancaires / investissements">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div style={{ opacity: 0.8 }}>
            Ajoute les comptes courants et investissements. Total solde : <b>{formatCAD(totalComptes)}</b>
          </div>
          <button
            onClick={openAddCompte}
            style={{ padding: "10px 12px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
          >
            + Ajouter un compte
          </button>
        </div>

        <div style={{ marginTop: 10, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0, tableLayout: "fixed" }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee", width: "22%" }}>Banque</th>
                <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee", width: "14%" }}>Type</th>
                <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee", width: "18%" }}>No. compte</th>
                <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee", width: "16%" }}>Solde</th>
                <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee", width: "14%" }}>Date</th>
                <th style={{ textAlign: "right", padding: 10, borderBottom: "1px solid #eee", width: "16%" }}></th>
              </tr>
            </thead>

            <tbody>
              {(data.comptes || []).length === 0 ? (
                <tr>
                  <td style={{ padding: 10, opacity: 0.75 }} colSpan={6}>
                    Aucun compte ajouté pour l’instant.
                  </td>
                </tr>
              ) : null}

              {(data.comptes || []).map((c) => (
                <tr key={c.id}>
                  <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {c.banque || "—"}
                  </td>
                  <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>{c.typeCompte}</td>
                  <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>{c.numeroCompte || "—"}</td>
                  <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>{formatCAD(toNumber(c.solde))}</td>
                  <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>{c.dateSolde || "—"}</td>
                  <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2", textAlign: "right" }}>
                    <div style={{ display: "flex", justifyContent: "end", gap: 8, flexWrap: "wrap" }}>
                      <button
                        onClick={() => openDetailsCompte(c)}
                        style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
                      >
                        Détails
                      </button>
                      <button
                        onClick={() => openEditCompte(c)}
                        style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => removeCompte(c.id)}
                        style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              <tr>
                <td style={{ padding: 10, borderTop: "1px solid #eee", fontWeight: 900 }}>Total</td>
                <td style={{ padding: 10, borderTop: "1px solid #eee" }}></td>
                <td style={{ padding: 10, borderTop: "1px solid #eee" }}></td>
                <td style={{ padding: 10, borderTop: "1px solid #eee", fontWeight: 950 }}>{formatCAD(totalComptes)}</td>
                <td style={{ padding: 10, borderTop: "1px solid #eee" }}></td>
                <td style={{ padding: 10, borderTop: "1px solid #eee" }}></td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      {/* ===== Modal Compte ===== */}
      <Modal
        open={compteModalOpen}
        title={
          compteMode === "details"
            ? "Détails du compte"
            : compteMode === "edit"
            ? "Modifier le compte"
            : "Ajouter un compte"
        }
        onClose={() => setCompteModalOpen(false)}
      >
        {activeCompte ? (
          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 800 }}>Type</span>
                <select
                  disabled={compteMode === "details"}
                  value={activeCompte.typeCompte}
                  onChange={(e) => setActiveCompte({ ...activeCompte, typeCompte: e.target.value as any })}
                  style={{ ...inputStyle, background: "white" }}
                >
                  <option value="Courant">Courant</option>
                  <option value="Investissement">Investissement</option>
                </select>
              </label>

              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 800 }}>Banque</span>
                <input
                  disabled={compteMode === "details"}
                  value={activeCompte.banque}
                  onChange={(e) => setActiveCompte({ ...activeCompte, banque: e.target.value })}
                  style={inputStyle}
                  placeholder="Ex.: Desjardins"
                />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 800 }}>Numéro de compte</span>
                <input
                  disabled={compteMode === "details"}
                  value={activeCompte.numeroCompte}
                  onChange={(e) => setActiveCompte({ ...activeCompte, numeroCompte: e.target.value })}
                  style={inputStyle}
                  placeholder="Ex.: 123-456-789"
                />
              </label>

              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 800 }}>Solde actuel</span>
                <input
                  disabled={compteMode === "details"}
                  value={activeCompte.solde}
                  onChange={(e) => setActiveCompte({ ...activeCompte, solde: e.target.value })}
                  style={inputStyle}
                  placeholder="Ex.: 5000"
                />
                <div style={{ fontSize: 12, opacity: 0.65 }}>
                  Aperçu : {formatCAD(toNumber(activeCompte.solde))}
                </div>
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 800 }}>Date du solde</span>
                <input
                  disabled={compteMode === "details"}
                  type="date"
                  value={activeCompte.dateSolde}
                  onChange={(e) => setActiveCompte({ ...activeCompte, dateSolde: e.target.value })}
                  style={inputStyle}
                />
              </label>

              {activeCompte.typeCompte === "Investissement" ? (
                <label style={{ display: "grid", gap: 6 }}>
                  <span style={{ fontWeight: 800 }}>Taux d’intérêt</span>
                  <input
                    disabled={compteMode === "details"}
                    value={activeCompte.tauxInteret || ""}
                    onChange={(e) => setActiveCompte({ ...activeCompte, tauxInteret: e.target.value })}
                    style={inputStyle}
                    placeholder="Ex.: 4.5%"
                  />
                </label>
              ) : (
                <div />
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 800 }}>Nom du gestionnaire</span>
                <input
                  disabled={compteMode === "details"}
                  value={activeCompte.gestionnaireNom}
                  onChange={(e) => setActiveCompte({ ...activeCompte, gestionnaireNom: e.target.value })}
                  style={inputStyle}
                  placeholder="Ex.: Prénom Nom"
                />
              </label>

              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 800 }}>Email</span>
                <input
                  disabled={compteMode === "details"}
                  value={activeCompte.gestionnaireEmail}
                  onChange={(e) => setActiveCompte({ ...activeCompte, gestionnaireEmail: e.target.value })}
                  style={inputStyle}
                  placeholder="Ex.: nom@banque.ca"
                />
              </label>

              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 800 }}>Téléphone</span>
                <input
                  disabled={compteMode === "details"}
                  value={activeCompte.gestionnaireTelephone}
                  onChange={(e) => setActiveCompte({ ...activeCompte, gestionnaireTelephone: e.target.value })}
                  style={inputStyle}
                  placeholder="Ex.: (819) 000-0000"
                />
              </label>
            </div>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 800 }}>Notes</span>
              <input
                disabled={compteMode === "details"}
                value={activeCompte.notes || ""}
                onChange={(e) => setActiveCompte({ ...activeCompte, notes: e.target.value })}
                style={inputStyle}
                placeholder="Ex.: remarques / produits / etc."
              />
            </label>

            {compteMode !== "details" ? (
              <div style={{ display: "flex", justifyContent: "end", gap: 10, marginTop: 6 }}>
                <button
                  onClick={() => setCompteModalOpen(false)}
                  style={{ padding: "10px 12px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
                >
                  Annuler
                </button>
                <button
                  onClick={saveCompte}
                  style={{ padding: "10px 12px", borderRadius: 12, border: "1px solid #111", background: "#111", color: "white", cursor: "pointer" }}
                >
                  Enregistrer
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
