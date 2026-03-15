import { useEffect, useMemo, useState } from "react";
import { formatCAD, toNumber, uid } from "../core/coopsys";
import { Pill, Section } from "./budget/BudgetPageUI";
import {
  buildBudgetResumeText,
  getCalculatedBudgetData,
  parsePct,
} from "./budget/budgetDomain";
import type { BudgetData, DepenseRow, Financement, RevenuRow, ReserveRemplacement } from "./budget/budgetDomain";
import { inputStyle, tdStyle, thStyle } from "./budget/budgetStyles";
import { loadBudgetData, saveBudgetData } from "../services/budget/budgetService";
/* =========================================================
   MAIN PAGE
========================================================= */

export default function BudgetPage({
  revenuNetTotalAnnuel,
  comptesResume,
}: {
  revenuNetTotalAnnuel: number;
  comptesResume?: { label: string; montant: number; date?: string }[];
}) {
  const [data, setData] = useState<BudgetData>(() => loadBudgetData());
  const [copied, setCopied] = useState<string>("");

  // Financement "modal"
  const [finModalOpen, setFinModalOpen] = useState(false);
  const [finEditingId, setFinEditingId] = useState<string | null>(null);

  const [finTitre, setFinTitre] = useState("");
  const [finPaiementAnnuel, setFinPaiementAnnuel] = useState("");
  const [finMontantEmprunte, setFinMontantEmprunte] = useState("");
  const [finDureeAns, setFinDureeAns] = useState("");
  const [finTauxInteret, setFinTauxInteret] = useState("");
  const [finNotes, setFinNotes] = useState("");

  // DÃƒÂ©tails "modal"
  const [detailsFin, setDetailsFin] = useState<Financement | null>(null);

  const dataCalculated = useMemo<BudgetData>(
    () => getCalculatedBudgetData(data, revenuNetTotalAnnuel),
    [data, revenuNetTotalAnnuel]
  );

  useEffect(() => {
    saveBudgetData(dataCalculated);
  }, [dataCalculated]);

  /* -----------------------------
     BASES / TOTAUX
  ------------------------------ */

  // Base de calcul pour "Pratique (%)"
  // => total revenus = loyers + revenus saisis (montants)
  const totalAutresRevenus = useMemo(
    () => dataCalculated.revenus.reduce((acc, r) => acc + toNumber(r.montantAnnuel), 0),
    [dataCalculated.revenus]
  );

  const totalRevenus = useMemo(
    () => revenuNetTotalAnnuel + totalAutresRevenus,
    [revenuNetTotalAnnuel, totalAutresRevenus]
  );

  const totalDepenses = useMemo(
    () => dataCalculated.depenses.reduce((acc, d) => acc + toNumber(d.montantAnnuel), 0),
    [dataCalculated.depenses]
  );

  const totalFinancements = useMemo(
    () => dataCalculated.financements.reduce((acc, f) => acc + toNumber(f.paiementAnnuel), 0),
    [dataCalculated.financements]
  );

  const surplusAvantReserve = useMemo(() => {
    // Surplus = revenus - (depenses + financements)
    return totalRevenus - (totalDepenses + totalFinancements);
  }, [totalRevenus, totalDepenses, totalFinancements]);

  const reserveMontant = useMemo(
    () => toNumber(dataCalculated.reserve?.montantAnnuel || ""),
    [dataCalculated.reserve]
  );

  const surplusApresReserve = useMemo(() => {
    return totalRevenus - (totalDepenses + totalFinancements + reserveMontant);
  }, [totalRevenus, totalDepenses, totalFinancements, reserveMontant]);

  /* -----------------------------
     AUTO-CALC via "Pratique (%)"
     - si pratiquePct est rempli => on calcule montantAnnuel = pratique * totalRevenus
  ------------------------------ */

  function applyPctIfAny(rowPct: string, currentMontant: string) {
    const pct = parsePct(rowPct);
    if (!pct) return currentMontant;
    const calc = totalRevenus * pct;
    return String(calc.toFixed(2)); // stocke brut; affichage via input (mais l'utilisateur tape)
  }

  // Revenus: si pratique rempli, on calcule montant automatiquement
  function updateRevenu(id: string, patch: Partial<RevenuRow>) {
    setData((p) => {
      const next = p.revenus.map((r) => {
        if (r.id !== id) return r;
        const merged = { ...r, ...patch };
        // Si l'utilisateur change "pratiquePct", calcule montant
        if (patch.pratiquePct !== undefined) {
          merged.montantAnnuel = applyPctIfAny(merged.pratiquePct, merged.montantAnnuel);
        }
        return merged;
      });
      return { ...p, revenus: next };
    });
  }

  // Depenses: idem
  function updateDepense(id: string, patch: Partial<DepenseRow>) {
    setData((p) => {
      const next = p.depenses.map((d) => {
        if (d.id !== id) return d;
        const merged = { ...d, ...patch };
        if (patch.pratiquePct !== undefined) {
          merged.montantAnnuel = applyPctIfAny(merged.pratiquePct, merged.montantAnnuel);
        }
        return merged;
      });
      return { ...p, depenses: next };
    });
  }

  /* -----------------------------
     ACTIONS
  ------------------------------ */

  function addRevenu() {
    setData((p) => ({
      ...p,
      revenus: [...p.revenus, { id: uid(), poste: "Nouveau revenu", pratiquePct: "", montantAnnuel: "", notes: "" }],
    }));
  }

  function removeRevenu(id: string) {
    setData((p) => ({ ...p, revenus: p.revenus.filter((r) => r.id !== id) }));
  }

  function addDepense() {
    setData((p) => ({
      ...p,
      depenses: [...p.depenses, { id: uid(), poste: "Nouvelle dÃƒÂ©pense", pratiquePct: "", montantAnnuel: "", notes: "" }],
    }));
  }

  function removeDepense(id: string) {
    setData((p) => ({ ...p, depenses: p.depenses.filter((d) => d.id !== id) }));
  }

  function addReserve() {
    setData((p) => ({
      ...p,
      reserve: p.reserve || { montantAnnuel: "", notes: "" },
    }));
  }

  function removeReserve() {
    setData((p) => ({ ...p, reserve: null }));
  }

  function updateReserve(patch: Partial<NonNullable<ReserveRemplacement>>) {
    setData((p) => ({ ...p, reserve: p.reserve ? { ...p.reserve, ...patch } : { montantAnnuel: "", notes: "", ...patch } }));
  }

  function openAddFinancement() {
    setFinEditingId(null);
    setFinTitre("");
    setFinPaiementAnnuel("");
    setFinMontantEmprunte("");
    setFinDureeAns("");
    setFinTauxInteret("");
    setFinNotes("");
    setFinModalOpen(true);
  }

  function openEditFinancement(f: Financement) {
    setFinEditingId(f.id);
    setFinTitre(f.titre);
    setFinPaiementAnnuel(f.paiementAnnuel);
    setFinMontantEmprunte(f.montantEmprunte);
    setFinDureeAns(f.dureeAns);
    setFinTauxInteret(f.tauxInteret);
    setFinNotes(f.notes);
    setFinModalOpen(true);
  }

  function saveFinancementFromModal() {
    const payload: Financement = {
      id: finEditingId || uid(),
      titre: finTitre.trim() || "Financement",
      paiementAnnuel: finPaiementAnnuel,
      montantEmprunte: finMontantEmprunte,
      dureeAns: finDureeAns,
      tauxInteret: finTauxInteret,
      notes: finNotes,
    };

    setData((p) => {
      const exists = p.financements.some((x) => x.id === payload.id);
      const next = exists
        ? p.financements.map((x) => (x.id === payload.id ? payload : x))
        : [...p.financements, payload];
      return { ...p, financements: next };
    });

    setFinModalOpen(false);
  }

  function deleteFinancement(id: string) {
    setData((p) => ({ ...p, financements: p.financements.filter((f) => f.id !== id) }));
  }

  /* -----------------------------
     EXPORT / PRINT
  ------------------------------ */

  async function copyResume() {
    const summaryText = buildBudgetResumeText({
      data: dataCalculated,
      revenuNetTotalAnnuel,
      totalRevenus,
      totalDepenses,
      totalFinancements,
      surplusAvantReserve,
      surplusApresReserve,
    });

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied("Copié ✔");
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setCopied("Impossible de copier");
      setTimeout(() => setCopied(""), 1500);
    }
  }

  function printPage() {
    window.print();
  }

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {/* print css */}
      <style>{`
        @media print {
          button { display: none !important; }
          input { border: 1px solid #999 !important; }
          .no-print { display: none !important; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      {/* TOP BAR: revenu net + (optionnel) comptes */}
      <div style={{ border: "1px solid #eee", borderRadius: 14, padding: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
          <div style={{ flex: 1, minWidth: 280 }}>
            <div style={{ fontWeight: 800, fontSize: 16 }}>Revenu net total annuel (annÃƒÂ©e courante)</div>
            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 2 }}>
              Valeur automatique depuis l&apos;onglet Loyers (total revenu net annuel). Base pour l&apos;analyse.
            </div>
            <div style={{ marginTop: 8, fontSize: 26, fontWeight: 900 }}>{formatCAD(revenuNetTotalAnnuel)}</div>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <button
              onClick={copyResume}
              style={{ padding: "10px 12px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer", height: 42 }}
            >
              Copier le rÃƒÂ©sumÃƒÂ©
            </button>
            <button
              onClick={printPage}
              style={{ padding: "10px 12px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer", height: 42 }}
            >
              Imprimer
            </button>
          </div>
        </div>

        {copied ? <div style={{ marginTop: 10, fontSize: 13, opacity: 0.85 }}>{copied}</div> : null}

        {Array.isArray(comptesResume) && comptesResume.length > 0 ? (
          <div style={{ marginTop: 12, borderTop: "1px solid #eee", paddingTop: 12 }}>
            <div style={{ fontWeight: 800, marginBottom: 6 }}>Comptes (rÃƒÂ©sumÃƒÂ©)</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 8 }}>
              {comptesResume.map((c, idx) => (
                <div key={idx} style={{ display: "flex", justifyContent: "space-between", gap: 10, border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
                  <div style={{ fontWeight: 700 }}>{c.label}</div>
                  <div style={{ fontWeight: 800 }}>{formatCAD(c.montant)}</div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* REVENUS */}
      <Section
        title="Revenus (annuel)"
        right={
          <button
            className="no-print"
            onClick={addRevenu}
            style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
          >
            + Ajouter un revenu
          </button>
        }
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
            <colgroup>
              <col style={{ width: "28%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "22%" }} />
              <col style={{ width: "26%" }} />
              <col style={{ width: "8%" }} />
            </colgroup>
            <thead>
              <tr>
                <th style={thStyle}>Poste</th>
                <th style={thStyle}>Pratique (%)</th>
                <th style={thStyle}>Montant annuel</th>
                <th style={thStyle}>Notes</th>
                <th style={{ ...thStyle, textAlign: "right" }} className="no-print"></th>
              </tr>
            </thead>
            <tbody>
              {/* Loyers auto */}
              <tr>
                <td style={tdStyle}>
                  <b>Loyers (net) Ã¢â‚¬â€ auto</b>
                  <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>Depuis Loyers</div>
                </td>
                <td style={tdStyle}>
                  <span style={{ opacity: 0.6 }}>Ã¢â‚¬â€</span>
                </td>
                <td style={tdStyle}>
                  <div style={{ fontWeight: 800 }}>{formatCAD(revenuNetTotalAnnuel)}</div>
                </td>
                <td style={tdStyle}>
                  <span style={{ opacity: 0.6 }}>Ã¢â‚¬â€</span>
                </td>
                <td style={{ ...tdStyle, textAlign: "right" }} className="no-print"></td>
              </tr>

              {dataCalculated.revenus.map((r) => (
                <tr key={r.id}>
                  <td style={tdStyle}>
                    <input
                      value={r.poste}
                      onChange={(e) => updateRevenu(r.id, { poste: e.target.value })}
                      style={inputStyle}
                      placeholder="Ex.: Stationnements"
                    />
                  </td>

                  <td style={tdStyle}>
                    <input
                      value={r.pratiquePct}
                      onChange={(e) => updateRevenu(r.id, { pratiquePct: e.target.value })}
                      style={inputStyle}
                      placeholder="Ex.: 2%"
                    />
                    <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>Base: total revenus</div>
                  </td>

                  <td style={tdStyle}>
                    <input
                      value={r.montantAnnuel}
                      onChange={(e) => updateRevenu(r.id, { montantAnnuel: e.target.value })}
                      style={inputStyle}
                      placeholder="Ex.: 6283"
                      inputMode="decimal"
                    />
                    <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>{formatCAD(toNumber(r.montantAnnuel))}</div>
                  </td>

                  <td style={tdStyle}>
                    <input
                      value={r.notes}
                      onChange={(e) => updateRevenu(r.id, { notes: e.target.value })}
                      style={inputStyle}
                      placeholder="Ex.: estimation / contrat / dÃƒÂ©tail"
                    />
                  </td>

                  <td style={{ ...tdStyle, textAlign: "right" }} className="no-print">
                    <button
                      onClick={() => removeRevenu(r.id)}
                      style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
                    >
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}

              {/* Total revenus */}
              <tr>
                <td style={{ ...tdStyle, borderBottom: "none" }}>
                  <b>Total revenus</b>
                </td>
                <td style={{ ...tdStyle, borderBottom: "none" }}></td>
                <td style={{ ...tdStyle, borderBottom: "none" }}>
                  <b>{formatCAD(totalRevenus)}</b>
                </td>
                <td style={{ ...tdStyle, borderBottom: "none" }}></td>
                <td style={{ ...tdStyle, borderBottom: "none" }} className="no-print"></td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      {/* DEPENSES */}
      <Section
        title="DÃƒÂ©penses (annuel)"
        right={
          <button
            className="no-print"
            onClick={addDepense}
            style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
          >
            + Ajouter une dÃƒÂ©pense
          </button>
        }
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
            <colgroup>
              <col style={{ width: "28%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "22%" }} />
              <col style={{ width: "26%" }} />
              <col style={{ width: "8%" }} />
            </colgroup>
            <thead>
              <tr>
                <th style={thStyle}>Poste</th>
                <th style={thStyle}>Pratique (%)</th>
                <th style={thStyle}>Montant annuel</th>
                <th style={thStyle}>Notes</th>
                <th style={{ ...thStyle, textAlign: "right" }} className="no-print"></th>
              </tr>
            </thead>
            <tbody>
              {dataCalculated.depenses.map((d) => (
                <tr key={d.id}>
                  <td style={tdStyle}>
                    <input
                      value={d.poste}
                      onChange={(e) => updateDepense(d.id, { poste: e.target.value })}
                      style={inputStyle}
                      placeholder="Ex.: Assurances"
                    />
                  </td>

                  <td style={tdStyle}>
                    <input
                      value={d.pratiquePct}
                      onChange={(e) => updateDepense(d.id, { pratiquePct: e.target.value })}
                      style={inputStyle}
                      placeholder="Ex.: 2%"
                    />
                    <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>Base: total revenus</div>
                  </td>

                  <td style={tdStyle}>
                    <input
                      value={d.montantAnnuel}
                      onChange={(e) => updateDepense(d.id, { montantAnnuel: e.target.value })}
                      style={inputStyle}
                      placeholder="Ex.: 8200"
                      inputMode="decimal"
                    />
                    <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>{formatCAD(toNumber(d.montantAnnuel))}</div>
                  </td>

                  <td style={tdStyle}>
                    <input
                      value={d.notes}
                      onChange={(e) => updateDepense(d.id, { notes: e.target.value })}
                      style={inputStyle}
                      placeholder="Ex.: facture / contrat / estimation"
                    />
                  </td>

                  <td style={{ ...tdStyle, textAlign: "right" }} className="no-print">
                    <button
                      onClick={() => removeDepense(d.id)}
                      style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
                    >
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}

              {/* Total depenses */}
              <tr>
                <td style={{ ...tdStyle, borderBottom: "none" }}>
                  <b>Total dÃƒÂ©penses</b>
                </td>
                <td style={{ ...tdStyle, borderBottom: "none" }}></td>
                <td style={{ ...tdStyle, borderBottom: "none" }}>
                  <b>{formatCAD(totalDepenses)}</b>
                </td>
                <td style={{ ...tdStyle, borderBottom: "none" }}></td>
                <td style={{ ...tdStyle, borderBottom: "none" }} className="no-print"></td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      {/* FINANCEMENTS */}
      <Section
        title="Financements (paiement annuel)"
        right={
          <button
            className="no-print"
            onClick={openAddFinancement}
            style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
          >
            + Ajouter
          </button>
        }
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
            <colgroup>
              <col style={{ width: "30%" }} />
              <col style={{ width: "18%" }} />
              <col style={{ width: "18%" }} />
              <col style={{ width: "14%" }} />
              <col style={{ width: "20%" }} />
            </colgroup>
            <thead>
              <tr>
                <th style={thStyle}>Titre</th>
                <th style={thStyle}>Paiement annuel</th>
                <th style={thStyle}>Montant empruntÃƒÂ©</th>
                <th style={thStyle}>DurÃƒÂ©e</th>
                <th style={{ ...thStyle, textAlign: "right" }} className="no-print"></th>
              </tr>
            </thead>
            <tbody>
              {dataCalculated.financements.length === 0 ? (
                <tr>
                  <td style={tdStyle} colSpan={5}>
                    <span style={{ opacity: 0.75 }}>Aucun financement ajoutÃƒÂ©.</span>
                  </td>
                </tr>
              ) : null}

              {dataCalculated.financements.map((f) => (
                <tr key={f.id}>
                  <td style={tdStyle}>{f.titre}</td>
                  <td style={tdStyle}>{formatCAD(toNumber(f.paiementAnnuel))}</td>
                  <td style={tdStyle}>{formatCAD(toNumber(f.montantEmprunte))}</td>
                  <td style={tdStyle}>{f.dureeAns ? `${toNumber(f.dureeAns)} ans` : "Ã¢â‚¬â€"}</td>
                  <td style={{ ...tdStyle, textAlign: "right" }} className="no-print">
                    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
                      <button
                        onClick={() => setDetailsFin(f)}
                        style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
                      >
                        DÃƒÂ©tails
                      </button>
                      <button
                        onClick={() => openEditFinancement(f)}
                        style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => deleteFinancement(f.id)}
                        style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              <tr>
                <td style={{ ...tdStyle, borderBottom: "none" }}>
                  <b>Total financements (annuel)</b>
                </td>
                <td style={{ ...tdStyle, borderBottom: "none" }}>
                  <b>{formatCAD(totalFinancements)}</b>
                </td>
                <td style={{ ...tdStyle, borderBottom: "none" }}></td>
                <td style={{ ...tdStyle, borderBottom: "none" }}></td>
                <td style={{ ...tdStyle, borderBottom: "none" }} className="no-print"></td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      {/* SURPLUS / DÃƒâ€°FICIT */}
      <div style={{ border: "1px solid #eee", borderRadius: 14, padding: 12 }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>Surplus / DÃƒÂ©ficit (annuel)</div>
        <div style={{ marginTop: 6 }}>
          <Pill value={surplusAvantReserve} />
        </div>
        <div style={{ fontSize: 13, opacity: 0.75, marginTop: 10 }}>
          Calcul : Total revenus Ã¢Ë†â€™ (Total dÃƒÂ©penses + financements).
        </div>

        {/* RÃƒÂ©serve: doit ÃƒÂªtre ENTRE surplus et surplus aprÃƒÂ¨s rÃƒÂ©serve */}
        <div style={{ marginTop: 14, borderTop: "1px solid #eee", paddingTop: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
            <div style={{ fontWeight: 800 }}>RÃƒÂ©serve de remplacement</div>
            <div className="no-print">
              {!data.reserve ? (
                <button
                  onClick={addReserve}
                  style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
                >
                  + Ajouter
                </button>
              ) : (
                <button
                  onClick={removeReserve}
                  style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
                >
                  Supprimer
                </button>
              )}
            </div>
          </div>

          {data.reserve ? (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 12, marginTop: 10 }}>
                <div>
                  <div style={{ fontSize: 13, opacity: 0.8, marginBottom: 6 }}>Montant annuel</div>
                  <input
                    value={data.reserve.montantAnnuel}
                    onChange={(e) => updateReserve({ montantAnnuel: e.target.value })}
                    style={inputStyle}
                    placeholder="Ex.: 25000"
                    inputMode="decimal"
                  />
                  <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>{formatCAD(toNumber(data.reserve.montantAnnuel))}</div>
                </div>

                <div>
                  <div style={{ fontSize: 13, opacity: 0.8, marginBottom: 6 }}>Notes</div>
                  <input
                    value={data.reserve.notes}
                    onChange={(e) => updateReserve({ notes: e.target.value })}
                    style={inputStyle}
                    placeholder="Ex.: ÃƒÂ  ajuster selon surplus / plan"
                  />
                </div>
              </div>

              {/* Surplus aprÃƒÂ¨s rÃƒÂ©serve DANS la mÃƒÂªme section */}
              <div style={{ marginTop: 14, borderTop: "1px dashed #ddd", paddingTop: 12 }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>Surplus aprÃƒÂ¨s investissement dans la rÃƒÂ©serve</div>
                <Pill value={surplusApresReserve} />
                <div style={{ fontSize: 13, opacity: 0.75, marginTop: 10 }}>
                  Calcul : Total revenus Ã¢Ë†â€™ (Total dÃƒÂ©penses + financements + rÃƒÂ©serve de remplacement).
                </div>
              </div>
            </>
          ) : (
            <div style={{ fontSize: 13, opacity: 0.75, marginTop: 10 }}>
              Optionnel : ajoute une rÃƒÂ©serve pour calculer le surplus aprÃƒÂ¨s investissement.
            </div>
          )}
        </div>
      </div>

      {/* FOOTNOTE */}
      <div style={{ fontSize: 13, opacity: 0.75, paddingLeft: 2 }}>
        Astuce : tu peux utiliser Ã‚Â« Pratique (%) Ã‚Â» pour des postes calculÃƒÂ©s automatiquement (ex. : 2% du total revenus).
      </div>

      {/* =========================
          MODAL: Financement add/edit
      ========================= */}
      {finModalOpen ? (
        <div
          className="no-print"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.35)",
            display: "grid",
            placeItems: "center",
            padding: 16,
            zIndex: 999,
          }}
          onMouseDown={(e) => {
            // clique dehors => ferme
            if (e.target === e.currentTarget) setFinModalOpen(false);
          }}
        >
          <div style={{ width: "min(720px, 100%)", background: "white", borderRadius: 16, border: "1px solid #eee", padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
              <div style={{ fontWeight: 900, fontSize: 16 }}>{finEditingId ? "Modifier un financement" : "Ajouter un financement"}</div>
              <button
                onClick={() => setFinModalOpen(false)}
                style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
              >
                Fermer
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 700 }}>Titre</span>
                <input value={finTitre} onChange={(e) => setFinTitre(e.target.value)} style={inputStyle} placeholder="Ex.: HypothÃƒÂ¨que Desjardins" />
              </label>

              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 700 }}>Paiement annuel</span>
                <input
                  value={finPaiementAnnuel}
                  onChange={(e) => setFinPaiementAnnuel(e.target.value)}
                  style={inputStyle}
                  placeholder="Ex.: 5000"
                  inputMode="decimal"
                />
                <div style={{ fontSize: 12, opacity: 0.65 }}>{formatCAD(toNumber(finPaiementAnnuel))}</div>
              </label>

              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 700 }}>Montant empruntÃƒÂ©</span>
                <input
                  value={finMontantEmprunte}
                  onChange={(e) => setFinMontantEmprunte(e.target.value)}
                  style={inputStyle}
                  placeholder="Ex.: 50000"
                  inputMode="decimal"
                />
                <div style={{ fontSize: 12, opacity: 0.65 }}>{formatCAD(toNumber(finMontantEmprunte))}</div>
              </label>

              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 700 }}>DurÃƒÂ©e (annÃƒÂ©es)</span>
                <input value={finDureeAns} onChange={(e) => setFinDureeAns(e.target.value)} style={inputStyle} placeholder="Ex.: 30" inputMode="numeric" />
              </label>

              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 700 }}>Taux d&apos;intÃƒÂ©rÃƒÂªt (%)</span>
                <input value={finTauxInteret} onChange={(e) => setFinTauxInteret(e.target.value)} style={inputStyle} placeholder="Ex.: 5.25" inputMode="decimal" />
              </label>

              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 700 }}>Notes</span>
                <input value={finNotes} onChange={(e) => setFinNotes(e.target.value)} style={inputStyle} placeholder="Ex.: conditions / contrat / dÃƒÂ©tails" />
              </label>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
              <button
                onClick={() => setFinModalOpen(false)}
                style={{ padding: "10px 12px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
              >
                Annuler
              </button>
              <button
                onClick={saveFinancementFromModal}
                style={{ padding: "10px 12px", borderRadius: 12, border: "1px solid #ddd", background: "#f2f2f2", cursor: "pointer", fontWeight: 800 }}
              >
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* =========================
          MODAL: DÃƒÂ©tails financement
      ========================= */}
      {detailsFin ? (
        <div
          className="no-print"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.35)",
            display: "grid",
            placeItems: "center",
            padding: 16,
            zIndex: 999,
          }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDetailsFin(null);
          }}
        >
          <div style={{ width: "min(640px, 100%)", background: "white", borderRadius: 16, border: "1px solid #eee", padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
              <div style={{ fontWeight: 900, fontSize: 16 }}>DÃƒÂ©tails Ã¢â‚¬â€ {detailsFin.titre}</div>
              <button
                onClick={() => setDetailsFin(null)}
                style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
              >
                Fermer
              </button>
            </div>

            <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
              <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
                <div style={{ fontSize: 13, opacity: 0.75 }}>Paiement annuel</div>
                <div style={{ fontWeight: 900, fontSize: 18 }}>{formatCAD(toNumber(detailsFin.paiementAnnuel))}</div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
                  <div style={{ fontSize: 13, opacity: 0.75 }}>Montant empruntÃƒÂ©</div>
                  <div style={{ fontWeight: 900 }}>{formatCAD(toNumber(detailsFin.montantEmprunte))}</div>
                </div>
                <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
                  <div style={{ fontSize: 13, opacity: 0.75 }}>DurÃƒÂ©e</div>
                  <div style={{ fontWeight: 900 }}>{detailsFin.dureeAns ? `${toNumber(detailsFin.dureeAns)} ans` : "Ã¢â‚¬â€"}</div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
                  <div style={{ fontSize: 13, opacity: 0.75 }}>Taux d&apos;intÃƒÂ©rÃƒÂªt</div>
                  <div style={{ fontWeight: 900 }}>{detailsFin.tauxInteret ? `${detailsFin.tauxInteret}%` : "Ã¢â‚¬â€"}</div>
                </div>
                <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
                  <div style={{ fontSize: 13, opacity: 0.75 }}>Notes</div>
                  <div style={{ fontWeight: 700 }}>{detailsFin.notes || "Ã¢â‚¬â€"}</div>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
              <button
                onClick={() => {
                  openEditFinancement(detailsFin);
                  setDetailsFin(null);
                }}
                style={{ padding: "10px 12px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
              >
                Modifier
              </button>
              <button
                onClick={() => setDetailsFin(null)}
                style={{ padding: "10px 12px", borderRadius: 12, border: "1px solid #ddd", background: "#f2f2f2", cursor: "pointer", fontWeight: 800 }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

