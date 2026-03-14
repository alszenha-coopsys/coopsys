import React, { useEffect, useMemo, useState } from "react";

/* =========================================================
   TYPES
========================================================= */

type RevenuRow = {
  id: string;
  poste: string;
  pratiquePct: string; // ex: "2" ou "2%"
  montantAnnuel: string; // $ CAD (texto)
  notes: string;
};

type DepenseRow = {
  id: string;
  poste: string;
  pratiquePct: string;
  montantAnnuel: string;
  notes: string;
};

type Financement = {
  id: string;
  titre: string;
  paiementAnnuel: string; // affiché dans la table
  montantEmprunte: string;
  dureeAns: string; // années seulement
  tauxInteret: string; // % (info)
  notes: string; // info
};

type ReserveRemplacement = {
  montantAnnuel: string;
  notes: string;
} | null;

type BudgetData = {
  revenus: RevenuRow[];
  depenses: DepenseRow[];
  financements: Financement[];
  reserve: ReserveRemplacement;
};

const STORAGE_KEY_BUDGET = "coopsys.budget.courant.v4";

/* =========================================================
   HELPERS
========================================================= */

function uid() {
  return "id-" + Math.random().toString(16).slice(2) + "-" + Date.now().toString(16);
}

function toNumber(v: string) {
  const cleaned = String(v || "")
    .replace(/\s/g, "")
    .replace(/,/g, ".")
    .replace(/[^0-9.]/g, "");
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function formatCAD(n: number) {
  return new Intl.NumberFormat("fr-CA", {
    style: "currency",
    currency: "CAD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

// Permet "2", "2%", "2.5%", "2,5" => 0.02 / 0.025
function parsePct(v: string) {
  const s = String(v || "").trim();
  if (!s) return null;
  const cleaned = s.replace("%", "");
  const n = toNumber(cleaned);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n / 100;
}

/* =========================================================
   DEFAULTS / STORAGE
========================================================= */

const DEFAULT_REVENUS: RevenuRow[] = [
  { id: uid(), poste: "Stationnements", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Intérêts", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Autres revenus ou récupérations", pratiquePct: "", montantAnnuel: "", notes: "" },
];

const DEFAULT_DEPENSES: DepenseRow[] = [
  { id: uid(), poste: "Taxes municipales", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Taxes scolaires", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Assurances", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Services publics (électricité/chauffage/wi-fi)", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Réparations et entretiens", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Employés", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Déduction à la source", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Frais de gardiennage", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Honoraires professionnels", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Autres charges", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Gestion et Administration (frais de réunion / location / bancaires)", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Fonds d'urgence (réserve)", pratiquePct: "", montantAnnuel: "", notes: "" },
];

function defaultBudgetData(): BudgetData {
  return {
    revenus: DEFAULT_REVENUS,
    depenses: DEFAULT_DEPENSES,
    financements: [],
    reserve: null,
  };
}

function loadBudget(): BudgetData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BUDGET);
    if (!raw) return defaultBudgetData();
    const parsed = JSON.parse(raw) as Partial<BudgetData>;
    return {
      revenus: Array.isArray(parsed.revenus) ? (parsed.revenus as RevenuRow[]) : DEFAULT_REVENUS,
      depenses: Array.isArray(parsed.depenses) ? (parsed.depenses as DepenseRow[]) : DEFAULT_DEPENSES,
      financements: Array.isArray(parsed.financements) ? (parsed.financements as Financement[]) : [],
      reserve: parsed.reserve ? (parsed.reserve as ReserveRemplacement) : null,
    };
  } catch {
    return defaultBudgetData();
  }
}

function saveBudget(data: BudgetData) {
  localStorage.setItem(STORAGE_KEY_BUDGET, JSON.stringify(data));
}

/* =========================================================
   UI (small)
========================================================= */

function Pill({ value }: { value: number }) {
  const ok = value >= 0;
  return (
    <span
      style={{
        display: "inline-block",
        padding: "8px 10px",
        borderRadius: 999,
        border: "1px solid #ddd",
        background: ok ? "rgba(0, 128, 0, 0.06)" : "rgba(255, 0, 0, 0.06)",
        fontWeight: 800,
        whiteSpace: "nowrap",
      }}
    >
      {formatCAD(value)}
    </span>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid #ddd",
  outline: "none",
};

const thStyle: React.CSSProperties = {
  textAlign: "left",
  padding: 10,
  borderBottom: "1px solid #eee",
  whiteSpace: "nowrap",
};

const tdStyle: React.CSSProperties = {
  padding: 10,
  borderBottom: "1px solid #f2f2f2",
  verticalAlign: "top",
};

function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ border: "1px solid #eee", borderRadius: 14, padding: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
        <div style={{ fontWeight: 800 }}>{title}</div>
        {right}
      </div>
      <div style={{ marginTop: 10 }}>{children}</div>
    </div>
  );
}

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
  const [data, setData] = useState<BudgetData>(() => loadBudget());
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

  // Détails "modal"
  const [detailsFin, setDetailsFin] = useState<Financement | null>(null);

  useEffect(() => {
    saveBudget(data);
  }, [data]);

  /* -----------------------------
     BASES / TOTAUX
  ------------------------------ */

  // Base de calcul pour "Pratique (%)"
  // => total revenus = loyers + revenus saisis (montants)
  const totalAutresRevenus = useMemo(
    () => data.revenus.reduce((acc, r) => acc + toNumber(r.montantAnnuel), 0),
    [data.revenus]
  );

  const totalRevenus = useMemo(
    () => revenuNetTotalAnnuel + totalAutresRevenus,
    [revenuNetTotalAnnuel, totalAutresRevenus]
  );

  const totalDepenses = useMemo(
    () => data.depenses.reduce((acc, d) => acc + toNumber(d.montantAnnuel), 0),
    [data.depenses]
  );

  const totalFinancements = useMemo(
    () => data.financements.reduce((acc, f) => acc + toNumber(f.paiementAnnuel), 0),
    [data.financements]
  );

  const surplusAvantReserve = useMemo(() => {
    // Surplus = revenus - (dépenses + financements)
    return totalRevenus - (totalDepenses + totalFinancements);
  }, [totalRevenus, totalDepenses, totalFinancements]);

  const reserveMontant = useMemo(() => toNumber(data.reserve?.montantAnnuel || ""), [data.reserve]);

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

  // Dépenses: idem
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

  // Quand totalRevenus change (ex.: loyers changent), on recalc les lignes dont pratiquePct est rempli
  useEffect(() => {
    setData((p) => {
      const nextRevenus = p.revenus.map((r) => {
        const pct = parsePct(r.pratiquePct);
        if (!pct) return r;
        return { ...r, montantAnnuel: String((totalRevenus * pct).toFixed(2)) };
      });

      const nextDepenses = p.depenses.map((d) => {
        const pct = parsePct(d.pratiquePct);
        if (!pct) return d;
        return { ...d, montantAnnuel: String((totalRevenus * pct).toFixed(2)) };
      });

      // evita loop: só atualiza se mudou algo de fato
      const changed =
        JSON.stringify(nextRevenus) !== JSON.stringify(p.revenus) ||
        JSON.stringify(nextDepenses) !== JSON.stringify(p.depenses);

      return changed ? { ...p, revenus: nextRevenus, depenses: nextDepenses } : p;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalRevenus]);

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
      depenses: [...p.depenses, { id: uid(), poste: "Nouvelle dépense", pratiquePct: "", montantAnnuel: "", notes: "" }],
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
    const lines: string[] = [];
    lines.push("BUDGET — Coop (année courante)");
    lines.push("");
    lines.push(`Revenu net total annuel (Loyers) : ${formatCAD(revenuNetTotalAnnuel)}`);
    lines.push(`Total revenus (incluant autres revenus) : ${formatCAD(totalRevenus)}`);
    lines.push("");

    lines.push("Revenus (annuel)");
    lines.push(`- Loyers (net) — auto : ${formatCAD(revenuNetTotalAnnuel)}`);
    data.revenus.forEach((r) => {
      lines.push(`- ${r.poste} : ${formatCAD(toNumber(r.montantAnnuel))} | Pratique: ${r.pratiquePct || "-"} | Notes: ${r.notes || "-"}`);
    });
    lines.push(`Total revenus : ${formatCAD(totalRevenus)}`);
    lines.push("");

    lines.push("Dépenses (annuel)");
    data.depenses.forEach((d) => {
      lines.push(`- ${d.poste} : ${formatCAD(toNumber(d.montantAnnuel))} | Pratique: ${d.pratiquePct || "-"} | Notes: ${d.notes || "-"}`);
    });
    lines.push(`Total dépenses : ${formatCAD(totalDepenses)}`);
    lines.push("");

    lines.push("Financements (paiement annuel)");
    if (data.financements.length === 0) lines.push("- (aucun)");
    data.financements.forEach((f) => {
      lines.push(`- ${f.titre} : ${formatCAD(toNumber(f.paiementAnnuel))} | Emprunt: ${formatCAD(toNumber(f.montantEmprunte))} | Durée: ${f.dureeAns || "-"} ans`);
    });
    lines.push(`Total financements : ${formatCAD(totalFinancements)}`);
    lines.push("");

    lines.push(`Surplus / Déficit : ${formatCAD(surplusAvantReserve)}`);

    if (data.reserve) {
      lines.push("");
      lines.push(`Réserve de remplacement : ${formatCAD(toNumber(data.reserve.montantAnnuel))} | Notes: ${data.reserve.notes || "-"}`);
      lines.push(`Surplus après investissement dans la réserve : ${formatCAD(surplusApresReserve)}`);
    }

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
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
            <div style={{ fontWeight: 800, fontSize: 16 }}>Revenu net total annuel (année courante)</div>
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
              Copier le résumé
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
            <div style={{ fontWeight: 800, marginBottom: 6 }}>Comptes (résumé)</div>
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
                  <b>Loyers (net) — auto</b>
                  <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>Depuis Loyers</div>
                </td>
                <td style={tdStyle}>
                  <span style={{ opacity: 0.6 }}>—</span>
                </td>
                <td style={tdStyle}>
                  <div style={{ fontWeight: 800 }}>{formatCAD(revenuNetTotalAnnuel)}</div>
                </td>
                <td style={tdStyle}>
                  <span style={{ opacity: 0.6 }}>—</span>
                </td>
                <td style={{ ...tdStyle, textAlign: "right" }} className="no-print"></td>
              </tr>

              {data.revenus.map((r) => (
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
                      placeholder="Ex.: estimation / contrat / détail"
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
        title="Dépenses (annuel)"
        right={
          <button
            className="no-print"
            onClick={addDepense}
            style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
          >
            + Ajouter une dépense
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
              {data.depenses.map((d) => (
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
                  <b>Total dépenses</b>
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
                <th style={thStyle}>Montant emprunté</th>
                <th style={thStyle}>Durée</th>
                <th style={{ ...thStyle, textAlign: "right" }} className="no-print"></th>
              </tr>
            </thead>
            <tbody>
              {data.financements.length === 0 ? (
                <tr>
                  <td style={tdStyle} colSpan={5}>
                    <span style={{ opacity: 0.75 }}>Aucun financement ajouté.</span>
                  </td>
                </tr>
              ) : null}

              {data.financements.map((f) => (
                <tr key={f.id}>
                  <td style={tdStyle}>{f.titre}</td>
                  <td style={tdStyle}>{formatCAD(toNumber(f.paiementAnnuel))}</td>
                  <td style={tdStyle}>{formatCAD(toNumber(f.montantEmprunte))}</td>
                  <td style={tdStyle}>{f.dureeAns ? `${toNumber(f.dureeAns)} ans` : "—"}</td>
                  <td style={{ ...tdStyle, textAlign: "right" }} className="no-print">
                    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
                      <button
                        onClick={() => setDetailsFin(f)}
                        style={{ padding: "8px 10px", borderRadius: 12, border: "1px solid #ddd", background: "white", cursor: "pointer" }}
                      >
                        Détails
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

      {/* SURPLUS / DÉFICIT */}
      <div style={{ border: "1px solid #eee", borderRadius: 14, padding: 12 }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>Surplus / Déficit (annuel)</div>
        <div style={{ marginTop: 6 }}>
          <Pill value={surplusAvantReserve} />
        </div>
        <div style={{ fontSize: 13, opacity: 0.75, marginTop: 10 }}>
          Calcul : Total revenus − (Total dépenses + financements).
        </div>

        {/* Réserve: doit être ENTRE surplus et surplus après réserve */}
        <div style={{ marginTop: 14, borderTop: "1px solid #eee", paddingTop: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
            <div style={{ fontWeight: 800 }}>Réserve de remplacement</div>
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
                    placeholder="Ex.: à ajuster selon surplus / plan"
                  />
                </div>
              </div>

              {/* Surplus après réserve DANS la même section */}
              <div style={{ marginTop: 14, borderTop: "1px dashed #ddd", paddingTop: 12 }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>Surplus après investissement dans la réserve</div>
                <Pill value={surplusApresReserve} />
                <div style={{ fontSize: 13, opacity: 0.75, marginTop: 10 }}>
                  Calcul : Total revenus − (Total dépenses + financements + réserve de remplacement).
                </div>
              </div>
            </>
          ) : (
            <div style={{ fontSize: 13, opacity: 0.75, marginTop: 10 }}>
              Optionnel : ajoute une réserve pour calculer le surplus après investissement.
            </div>
          )}
        </div>
      </div>

      {/* FOOTNOTE */}
      <div style={{ fontSize: 13, opacity: 0.75, paddingLeft: 2 }}>
        Astuce : tu peux utiliser « Pratique (%) » pour des postes calculés automatiquement (ex. : 2% du total revenus).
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
                <input value={finTitre} onChange={(e) => setFinTitre(e.target.value)} style={inputStyle} placeholder="Ex.: Hypothèque Desjardins" />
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
                <span style={{ fontWeight: 700 }}>Montant emprunté</span>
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
                <span style={{ fontWeight: 700 }}>Durée (années)</span>
                <input value={finDureeAns} onChange={(e) => setFinDureeAns(e.target.value)} style={inputStyle} placeholder="Ex.: 30" inputMode="numeric" />
              </label>

              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 700 }}>Taux d&apos;intérêt (%)</span>
                <input value={finTauxInteret} onChange={(e) => setFinTauxInteret(e.target.value)} style={inputStyle} placeholder="Ex.: 5.25" inputMode="decimal" />
              </label>

              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 700 }}>Notes</span>
                <input value={finNotes} onChange={(e) => setFinNotes(e.target.value)} style={inputStyle} placeholder="Ex.: conditions / contrat / détails" />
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
          MODAL: Détails financement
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
              <div style={{ fontWeight: 900, fontSize: 16 }}>Détails — {detailsFin.titre}</div>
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
                  <div style={{ fontSize: 13, opacity: 0.75 }}>Montant emprunté</div>
                  <div style={{ fontWeight: 900 }}>{formatCAD(toNumber(detailsFin.montantEmprunte))}</div>
                </div>
                <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
                  <div style={{ fontSize: 13, opacity: 0.75 }}>Durée</div>
                  <div style={{ fontWeight: 900 }}>{detailsFin.dureeAns ? `${toNumber(detailsFin.dureeAns)} ans` : "—"}</div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
                  <div style={{ fontSize: 13, opacity: 0.75 }}>Taux d&apos;intérêt</div>
                  <div style={{ fontWeight: 900 }}>{detailsFin.tauxInteret ? `${detailsFin.tauxInteret}%` : "—"}</div>
                </div>
                <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
                  <div style={{ fontSize: 13, opacity: 0.75 }}>Notes</div>
                  <div style={{ fontWeight: 700 }}>{detailsFin.notes || "—"}</div>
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
