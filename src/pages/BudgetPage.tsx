import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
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

type ProjectionMode = "25" | "30" | "custom";

type ReserveIntervention = {
  id: string;
  yearOffset: number;
  intervention: string;
  categorie: string;
  baseCost: number;
};

type ProjectionRow = {
  annee: number;
  intervention: string;
  categorie: string;
  projectedCost: number;
  impact: number;
};

const DEMO_INTERVENTIONS: ReserveIntervention[] = [
  {
    id: "toiture-partielle",
    yearOffset: 3,
    intervention: "Réfection partielle de toiture",
    categorie: "Toiture",
    baseCost: 145000,
  },
  {
    id: "balcons-phase-1",
    yearOffset: 6,
    intervention: "Remplacement de balcons (phase 1)",
    categorie: "Structure",
    baseCost: 98000,
  },
  {
    id: "fenestration",
    yearOffset: 9,
    intervention: "Modernisation de fenestration",
    categorie: "Enveloppe",
    baseCost: 172000,
  },
  {
    id: "mecanique",
    yearOffset: 12,
    intervention: "Remplacement chauffe-eau / mécanique",
    categorie: "Mécanique",
    baseCost: 86000,
  },
  {
    id: "maconnerie",
    yearOffset: 16,
    intervention: "Réfection maçonnerie extérieure",
    categorie: "Enveloppe",
    baseCost: 210000,
  },
  {
    id: "balcons-phase-2",
    yearOffset: 20,
    intervention: "Remplacement de balcons (phase 2)",
    categorie: "Structure",
    baseCost: 126000,
  },
  {
    id: "toiture-majeure",
    yearOffset: 24,
    intervention: "Réfection majeure de toiture",
    categorie: "Toiture",
    baseCost: 240000,
  },
];

const STORAGE_KEY_PROJECTION_SCENARIO = "coopsys.budget.projection.v1";

type ProjectionScenarioState = {
  projectionMode: ProjectionMode;
  projectionCustomHorizon: string;
  projectionStartYear: string;
  projectionInitialBalance: string;
  projectionAnnualContribution: string;
  projectionInflationPct: string;
  projectionRendementPct: string;
  interventions: ReserveIntervention[];
};

type ProjectionScenarioRecord = Partial<{
  projectionMode: unknown;
  projectionCustomHorizon: unknown;
  projectionStartYear: unknown;
  projectionInitialBalance: unknown;
  projectionAnnualContribution: unknown;
  projectionInflationPct: unknown;
  projectionRendementPct: unknown;
  interventions: unknown;
}>;

function defaultProjectionScenario(): ProjectionScenarioState {
  return {
    projectionMode: "25",
    projectionCustomHorizon: "28",
    projectionStartYear: "2026",
    projectionInitialBalance: "185000",
    projectionAnnualContribution: "24000",
    projectionInflationPct: "3",
    projectionRendementPct: "2",
    interventions: DEMO_INTERVENTIONS,
  };
}

function normalizeIntervention(value: unknown, fallbackId: string): ReserveIntervention | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const candidate = value as Partial<Record<keyof ReserveIntervention, unknown>>;
  const id = typeof candidate.id === "string" && candidate.id.trim() ? candidate.id : fallbackId;
  const intervention =
    typeof candidate.intervention === "string" && candidate.intervention.trim()
      ? candidate.intervention
      : "Intervention";
  const categorie =
    typeof candidate.categorie === "string" && candidate.categorie.trim()
      ? candidate.categorie
      : "Travaux";

  const yearOffset = Math.max(1, Math.round(toNumber(String(candidate.yearOffset ?? ""))));
  const baseCost = Math.max(0, toNumber(String(candidate.baseCost ?? "")));

  return {
    id,
    yearOffset: Number.isFinite(yearOffset) ? yearOffset : 1,
    intervention,
    categorie,
    baseCost: Number.isFinite(baseCost) ? baseCost : 0,
  };
}

function loadProjectionScenario(): ProjectionScenarioState {
  const fallback = defaultProjectionScenario();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PROJECTION_SCENARIO);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw) as ProjectionScenarioRecord;
    const projectionMode =
      parsed.projectionMode === "25" || parsed.projectionMode === "30" || parsed.projectionMode === "custom"
        ? parsed.projectionMode
        : fallback.projectionMode;

    const parsedInterventions = Array.isArray(parsed.interventions)
      ? parsed.interventions
          .map((item, index) => normalizeIntervention(item, `intervention-${index + 1}`))
          .filter((item): item is ReserveIntervention => item !== null)
      : fallback.interventions;

    return {
      projectionMode,
      projectionCustomHorizon:
        typeof parsed.projectionCustomHorizon === "string"
          ? parsed.projectionCustomHorizon
          : fallback.projectionCustomHorizon,
      projectionStartYear:
        typeof parsed.projectionStartYear === "string"
          ? parsed.projectionStartYear
          : fallback.projectionStartYear,
      projectionInitialBalance:
        typeof parsed.projectionInitialBalance === "string"
          ? parsed.projectionInitialBalance
          : fallback.projectionInitialBalance,
      projectionAnnualContribution:
        typeof parsed.projectionAnnualContribution === "string"
          ? parsed.projectionAnnualContribution
          : fallback.projectionAnnualContribution,
      projectionInflationPct:
        typeof parsed.projectionInflationPct === "string"
          ? parsed.projectionInflationPct
          : fallback.projectionInflationPct,
      projectionRendementPct:
        typeof parsed.projectionRendementPct === "string"
          ? parsed.projectionRendementPct
          : fallback.projectionRendementPct,
      interventions: parsedInterventions.length > 0 ? parsedInterventions : fallback.interventions,
    };
  } catch {
    return fallback;
  }
}

function saveProjectionScenario(data: ProjectionScenarioState) {
  try {
    window.localStorage.setItem(STORAGE_KEY_PROJECTION_SCENARIO, JSON.stringify(data));
  } catch {
    // noop: mode hors quota ou stockage indisponible
  }
}

function parsePositiveNumber(value: string, fallback: number): number {
  const parsed = toNumber(value);
  return parsed > 0 ? parsed : fallback;
}

function simulateReserveProjection(params: {
  startYear: number;
  horizonYears: number;
  initialBalance: number;
  annualContribution: number;
  inflationRate: number;
  rendementRate: number;
  interventions: ReserveIntervention[];
}) {
  const {
    startYear,
    horizonYears,
    initialBalance,
    annualContribution,
    inflationRate,
    rendementRate,
    interventions,
  } = params;

  const rows: ProjectionRow[] = interventions
    .filter((item) => item.yearOffset >= 1 && item.yearOffset <= horizonYears)
    .map((item) => {
      const projectedCost = item.baseCost * Math.pow(1 + inflationRate, item.yearOffset);
      return {
        annee: startYear + item.yearOffset,
        intervention: item.intervention,
        categorie: item.categorie,
        projectedCost,
        impact: -projectedCost,
      };
    })
    .sort((a, b) => a.annee - b.annee);

  const yearlyCosts = new Map<number, number>();
  rows.forEach((row) => {
    const current = yearlyCosts.get(row.annee) || 0;
    yearlyCosts.set(row.annee, current + row.projectedCost);
  });

  let balance = initialBalance;
  let minBalance = initialBalance;
  let firstDeficitYear: number | null = null;

  for (let offset = 1; offset <= horizonYears; offset++) {
    const currentYear = startYear + offset;
    balance = balance * (1 + rendementRate) + annualContribution;
    balance -= yearlyCosts.get(currentYear) || 0;

    if (balance < minBalance) {
      minBalance = balance;
    }
    if (firstDeficitYear === null && balance < 0) {
      firstDeficitYear = currentYear;
    }
  }

  const totalPlannedCosts = rows.reduce((acc, row) => acc + row.projectedCost, 0);

  return {
    rows,
    finalBalance: balance,
    minBalance,
    firstDeficitYear,
    totalPlannedCosts,
  };
}

function findRecommendedContribution(params: {
  startYear: number;
  horizonYears: number;
  initialBalance: number;
  annualContribution: number;
  inflationRate: number;
  rendementRate: number;
  interventions: ReserveIntervention[];
}): number | null {
  const baseline = simulateReserveProjection(params);
  if (baseline.firstDeficitYear === null) return params.annualContribution;

  const step = 500;
  const maxExtra = 280000;
  for (let extra = step; extra <= maxExtra; extra += step) {
    const candidate = simulateReserveProjection({
      ...params,
      annualContribution: params.annualContribution + extra,
    });
    if (candidate.firstDeficitYear === null) {
      return params.annualContribution + extra;
    }
  }

  return null;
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
  const initialProjectionScenario = useMemo(() => loadProjectionScenario(), []);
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

  // Détails "modal"
  const [detailsFin, setDetailsFin] = useState<Financement | null>(null);

  // Projection réserve de remplacement (testable)
  const [projectionMode, setProjectionMode] = useState<ProjectionMode>(
    initialProjectionScenario.projectionMode
  );
  const [projectionCustomHorizon, setProjectionCustomHorizon] = useState(
    initialProjectionScenario.projectionCustomHorizon
  );
  const [projectionStartYear, setProjectionStartYear] = useState(
    initialProjectionScenario.projectionStartYear
  );
  const [projectionInitialBalance, setProjectionInitialBalance] = useState(
    initialProjectionScenario.projectionInitialBalance
  );
  const [projectionAnnualContribution, setProjectionAnnualContribution] = useState(
    initialProjectionScenario.projectionAnnualContribution
  );
  const [projectionInflationPct, setProjectionInflationPct] = useState(
    initialProjectionScenario.projectionInflationPct
  );
  const [projectionRendementPct, setProjectionRendementPct] = useState(
    initialProjectionScenario.projectionRendementPct
  );
  const [projectionInterventions, setProjectionInterventions] = useState<ReserveIntervention[]>(
    initialProjectionScenario.interventions
  );

  const dataCalculated = useMemo<BudgetData>(
    () => getCalculatedBudgetData(data, revenuNetTotalAnnuel),
    [data, revenuNetTotalAnnuel]
  );

  const horizonYears = useMemo(() => {
    if (projectionMode === "25") return 25;
    if (projectionMode === "30") return 30;
    const custom = Math.round(toNumber(projectionCustomHorizon));
    return custom >= 5 ? custom : 25;
  }, [projectionMode, projectionCustomHorizon]);

  const simulationStartYear = useMemo(() => {
    const parsed = Math.round(toNumber(projectionStartYear));
    return parsed >= 2020 ? parsed : 2026;
  }, [projectionStartYear]);

  const simulationInitialBalance = useMemo(
    () => parsePositiveNumber(projectionInitialBalance, 185000),
    [projectionInitialBalance]
  );
  const simulationAnnualContribution = useMemo(
    () => parsePositiveNumber(projectionAnnualContribution, 24000),
    [projectionAnnualContribution]
  );
  const simulationInflation = useMemo(
    () => parsePositiveNumber(projectionInflationPct, 3) / 100,
    [projectionInflationPct]
  );
  const simulationRendement = useMemo(
    () => parsePositiveNumber(projectionRendementPct, 2) / 100,
    [projectionRendementPct]
  );

  const projectionResult = useMemo(
    () =>
      simulateReserveProjection({
        startYear: simulationStartYear,
        horizonYears,
        initialBalance: simulationInitialBalance,
        annualContribution: simulationAnnualContribution,
        inflationRate: simulationInflation,
        rendementRate: simulationRendement,
        interventions: projectionInterventions,
      }),
    [
      simulationStartYear,
      horizonYears,
      simulationInitialBalance,
      simulationAnnualContribution,
      simulationInflation,
      simulationRendement,
      projectionInterventions,
    ]
  );

  const recommendedContribution = useMemo(
    () =>
      findRecommendedContribution({
        startYear: simulationStartYear,
        horizonYears,
        initialBalance: simulationInitialBalance,
        annualContribution: simulationAnnualContribution,
        inflationRate: simulationInflation,
        rendementRate: simulationRendement,
        interventions: projectionInterventions,
      }),
    [
      simulationStartYear,
      horizonYears,
      simulationInitialBalance,
      simulationAnnualContribution,
      simulationInflation,
      simulationRendement,
      projectionInterventions,
    ]
  );

  useEffect(() => {
    saveBudgetData(dataCalculated);
  }, [dataCalculated]);

  useEffect(() => {
    saveProjectionScenario({
      projectionMode,
      projectionCustomHorizon,
      projectionStartYear,
      projectionInitialBalance,
      projectionAnnualContribution,
      projectionInflationPct,
      projectionRendementPct,
      interventions: projectionInterventions,
    });
  }, [
    projectionMode,
    projectionCustomHorizon,
    projectionStartYear,
    projectionInitialBalance,
    projectionAnnualContribution,
    projectionInflationPct,
    projectionRendementPct,
    projectionInterventions,
  ]);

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

  const needLoan = projectionResult.minBalance < 0;
  const estimatedLoan = needLoan ? Math.abs(projectionResult.minBalance) : 0;
  const projectedDeficitYearLabel = projectionResult.firstDeficitYear
    ? String(projectionResult.firstDeficitYear)
    : "Aucune";
  const contributionRecommendedLabel =
    recommendedContribution === null
      ? "À valider"
      : formatCAD(recommendedContribution);
  const totalBaseInterventions = projectionInterventions.reduce(
    (acc, item) => acc + item.baseCost,
    0
  );

  const interpretationText = projectionResult.firstDeficitYear
    ? `La réserve actuelle couvre les besoins jusqu’en ${
        projectionResult.firstDeficitYear - 1
      }. Un déficit apparaît ensuite si la contribution demeure inchangée.`
    : `La réserve actuelle couvre l’horizon de ${horizonYears} ans dans ce scénario.`;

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

  function updateProjectionIntervention(
    id: string,
    patch: Partial<Pick<ReserveIntervention, "yearOffset" | "intervention" | "categorie" | "baseCost">>
  ) {
    setProjectionInterventions((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          yearOffset: patch.yearOffset !== undefined ? Math.max(1, patch.yearOffset) : item.yearOffset,
          intervention: patch.intervention !== undefined ? patch.intervention : item.intervention,
          categorie: patch.categorie !== undefined ? patch.categorie : item.categorie,
          baseCost: patch.baseCost !== undefined ? Math.max(0, patch.baseCost) : item.baseCost,
        };
      })
    );
  }

  function addProjectionIntervention() {
    setProjectionInterventions((prev) => [
      ...prev,
      {
        id: uid(),
        yearOffset: 5,
        intervention: "Nouvelle intervention",
        categorie: "Travaux",
        baseCost: 50000,
      },
    ]);
  }

  function removeProjectionIntervention(id: string) {
    setProjectionInterventions((prev) => prev.filter((item) => item.id !== id));
  }

  function resetProjectionScenario() {
    const defaults = defaultProjectionScenario();
    setProjectionMode(defaults.projectionMode);
    setProjectionCustomHorizon(defaults.projectionCustomHorizon);
    setProjectionStartYear(defaults.projectionStartYear);
    setProjectionInitialBalance(defaults.projectionInitialBalance);
    setProjectionAnnualContribution(defaults.projectionAnnualContribution);
    setProjectionInflationPct(defaults.projectionInflationPct);
    setProjectionRendementPct(defaults.projectionRendementPct);
    setProjectionInterventions(defaults.interventions);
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
    <div style={{ display: "grid", gap: 16 }}>
      {/* print css */}
      <style>{`
        @media print {
          button { display: none !important; }
          input { border: 1px solid #999 !important; }
          .no-print { display: none !important; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <h2 style={{ marginTop: 0, marginBottom: 8, fontSize: 30 }}>Budget</h2>
        <div style={{ opacity: 0.82, fontSize: 15, lineHeight: 1.4 }}>
          Suivi des revenus, des dépenses et de la capacité financière de l’organisation dans la section Finances.
        </div>
      </section>

      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 14 }} className="no-print">
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link
            to="/tenant/finances?section=loyers"
            style={{
              display: "inline-block",
              minHeight: 42,
              padding: "8px 12px",
              borderRadius: 12,
              border: "1px solid #d9d9d9",
              background: "white",
              color: "#111",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            Finances · Loyers
          </Link>
          <Link
            to="/tenant/finances?section=projection"
            style={{
              display: "inline-block",
              minHeight: 42,
              padding: "8px 12px",
              borderRadius: 12,
              border: "1px solid #d9d9d9",
              background: "white",
              color: "#111",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            Finances · Projection
          </Link>
          <Link
            to="/tenant/finances?section=emprunt"
            style={{
              display: "inline-block",
              minHeight: 42,
              padding: "8px 12px",
              borderRadius: 12,
              border: "1px solid #d9d9d9",
              background: "white",
              color: "#111",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            Finances · Emprunt
          </Link>
        </div>
      </section>

      {/* TOP BAR: revenu net + (optionnel) comptes */}
      <div style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
          <div style={{ flex: 1, minWidth: 280 }}>
            <div style={{ fontWeight: 800, fontSize: 16 }}>Revenu net total annuel (année courante)</div>
            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 2 }}>
              Valeur récupérée automatiquement depuis la page Loyers.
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

      <Section title="Projection de la réserve de remplacement">
        <div style={{ fontSize: 14, opacity: 0.8, marginBottom: 12 }}>
          Simulation financière sur l’horizon de planification des travaux majeurs
        </div>

        <div style={{ border: "1px solid #eee", borderRadius: 12, padding: 12 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
              gap: 10,
            }}
          >
            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>Horizon d’analyse</span>
              <select
                value={projectionMode}
                onChange={(e) => setProjectionMode(e.target.value as ProjectionMode)}
                style={{ ...inputStyle, background: "white" }}
              >
                <option value="25">25 ans</option>
                <option value="30">30 ans</option>
                <option value="custom">Personnalisé</option>
              </select>
            </label>

            {projectionMode === "custom" ? (
              <label style={{ display: "grid", gap: 6 }}>
                <span style={{ fontWeight: 700 }}>Horizon personnalisé (ans)</span>
                <input
                  value={projectionCustomHorizon}
                  onChange={(e) => setProjectionCustomHorizon(e.target.value)}
                  inputMode="numeric"
                  style={inputStyle}
                />
              </label>
            ) : null}

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>Solde initial de la réserve</span>
              <input
                value={projectionInitialBalance}
                onChange={(e) => setProjectionInitialBalance(e.target.value)}
                inputMode="decimal"
                style={inputStyle}
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>Contribution annuelle actuelle</span>
              <input
                value={projectionAnnualContribution}
                onChange={(e) => setProjectionAnnualContribution(e.target.value)}
                inputMode="decimal"
                style={inputStyle}
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>Taux d’inflation (%)</span>
              <input
                value={projectionInflationPct}
                onChange={(e) => setProjectionInflationPct(e.target.value)}
                inputMode="decimal"
                style={inputStyle}
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>Taux de rendement (%)</span>
              <input
                value={projectionRendementPct}
                onChange={(e) => setProjectionRendementPct(e.target.value)}
                inputMode="decimal"
                style={inputStyle}
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>Coût total projeté des interventions</span>
              <input value={formatCAD(projectionResult.totalPlannedCosts)} readOnly style={inputStyle} />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 700 }}>Début de la simulation</span>
              <input
                value={projectionStartYear}
                onChange={(e) => setProjectionStartYear(e.target.value)}
                inputMode="numeric"
                style={inputStyle}
              />
            </label>
          </div>
        </div>

        <div style={{ marginTop: 12, border: "1px solid #eee", borderRadius: 12, padding: 12 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <div>
              <div style={{ fontWeight: 800 }}>Interventions planifiées (modifiable)</div>
              <div style={{ fontSize: 13, opacity: 0.78 }}>
                Ajustez cet échéancier pour tester des scénarios réalistes.
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={addProjectionIntervention}
                style={{
                  padding: "8px 10px",
                  borderRadius: 12,
                  border: "1px solid #ddd",
                  background: "white",
                  cursor: "pointer",
                }}
              >
                + Ajouter une intervention
              </button>
              <button
                type="button"
                onClick={resetProjectionScenario}
                style={{
                  padding: "8px 10px",
                  borderRadius: 12,
                  border: "1px solid #ddd",
                  background: "white",
                  cursor: "pointer",
                }}
              >
                Réinitialiser le scénario
              </button>
            </div>
          </div>

          <div style={{ marginTop: 10, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
              <colgroup>
                <col style={{ width: "16%" }} />
                <col style={{ width: "31%" }} />
                <col style={{ width: "21%" }} />
                <col style={{ width: "22%" }} />
                <col style={{ width: "10%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th style={thStyle}>Année relative</th>
                  <th style={thStyle}>Intervention</th>
                  <th style={thStyle}>Catégorie</th>
                  <th style={thStyle}>Coût de base</th>
                  <th style={{ ...thStyle, textAlign: "right" }}></th>
                </tr>
              </thead>
              <tbody>
                {projectionInterventions.map((item) => (
                  <tr key={item.id}>
                    <td style={tdStyle}>
                      <input
                        value={String(item.yearOffset)}
                        onChange={(e) =>
                          updateProjectionIntervention(item.id, {
                            yearOffset: Math.max(1, Math.round(toNumber(e.target.value))),
                          })
                        }
                        style={inputStyle}
                        inputMode="numeric"
                      />
                    </td>
                    <td style={tdStyle}>
                      <input
                        value={item.intervention}
                        onChange={(e) =>
                          updateProjectionIntervention(item.id, { intervention: e.target.value })
                        }
                        style={inputStyle}
                      />
                    </td>
                    <td style={tdStyle}>
                      <input
                        value={item.categorie}
                        onChange={(e) =>
                          updateProjectionIntervention(item.id, { categorie: e.target.value })
                        }
                        style={inputStyle}
                      />
                    </td>
                    <td style={tdStyle}>
                      <input
                        value={String(item.baseCost)}
                        onChange={(e) =>
                          updateProjectionIntervention(item.id, {
                            baseCost: Math.max(0, toNumber(e.target.value)),
                          })
                        }
                        style={inputStyle}
                        inputMode="decimal"
                      />
                      <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>
                        {formatCAD(item.baseCost)}
                      </div>
                    </td>
                    <td style={{ ...tdStyle, textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => removeProjectionIntervention(item.id)}
                        style={{
                          padding: "8px 10px",
                          borderRadius: 12,
                          border: "1px solid #ddd",
                          background: "white",
                          cursor: "pointer",
                        }}
                        disabled={projectionInterventions.length <= 1}
                        title={
                          projectionInterventions.length <= 1
                            ? "Conservez au moins une intervention"
                            : "Supprimer"
                        }
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 8, fontSize: 13, opacity: 0.78 }}>
            Coût de base total saisi: <strong>{formatCAD(totalBaseInterventions)}</strong>
          </div>
        </div>

        <div
          style={{
            marginTop: 12,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 10,
          }}
        >
          <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
            <div style={{ fontSize: 13, opacity: 0.8 }}>Solde projeté fin d’horizon</div>
            <div style={{ marginTop: 4, fontWeight: 900, fontSize: 21 }}>
              {formatCAD(projectionResult.finalBalance)}
            </div>
          </div>

          <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
            <div style={{ fontSize: 13, opacity: 0.8 }}>Dépenses totales planifiées</div>
            <div style={{ marginTop: 4, fontWeight: 900, fontSize: 21 }}>
              {formatCAD(projectionResult.totalPlannedCosts)}
            </div>
          </div>

          <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
            <div style={{ fontSize: 13, opacity: 0.8 }}>Contribution annuelle recommandée</div>
            <div style={{ marginTop: 4, fontWeight: 900, fontSize: 21 }}>
              {contributionRecommendedLabel}
            </div>
          </div>

          <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
            <div style={{ fontSize: 13, opacity: 0.8 }}>Année de déficit potentiel</div>
            <div style={{ marginTop: 4, fontWeight: 900, fontSize: 21 }}>{projectedDeficitYearLabel}</div>
          </div>

          <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
            <div style={{ fontSize: 13, opacity: 0.8 }}>Besoin d’emprunt</div>
            <div style={{ marginTop: 4, fontWeight: 900, fontSize: 21, color: needLoan ? "#b00020" : "#14532d" }}>
              {needLoan ? "Oui" : "Non"}
            </div>
          </div>

          <div style={{ border: "1px solid #eee", borderRadius: 12, padding: "10px 12px" }}>
            <div style={{ fontSize: 13, opacity: 0.8 }}>Montant estimé d’emprunt requis</div>
            <div style={{ marginTop: 4, fontWeight: 900, fontSize: 21 }}>
              {needLoan ? formatCAD(estimatedLoan) : formatCAD(0)}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 12, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
            <colgroup>
              <col style={{ width: "13%" }} />
              <col style={{ width: "33%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "19%" }} />
              <col style={{ width: "19%" }} />
            </colgroup>
            <thead>
              <tr>
                <th style={thStyle}>Année</th>
                <th style={thStyle}>Intervention</th>
                <th style={thStyle}>Catégorie</th>
                <th style={thStyle}>Coût projeté</th>
                <th style={thStyle}>Impact sur la réserve</th>
              </tr>
            </thead>
            <tbody>
              {projectionResult.rows.map((row) => (
                <tr key={`${row.annee}-${row.intervention}`}>
                  <td style={tdStyle}>{row.annee}</td>
                  <td style={tdStyle}>{row.intervention}</td>
                  <td style={tdStyle}>{row.categorie}</td>
                  <td style={tdStyle}>{formatCAD(row.projectedCost)}</td>
                  <td style={tdStyle}>{formatCAD(row.impact)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div
          style={{
            marginTop: 12,
            border: "1px solid #eee",
            borderRadius: 12,
            padding: "10px 12px",
            background: "#fafafa",
          }}
        >
          <div style={{ fontWeight: 800 }}>Interprétation</div>
          <div style={{ marginTop: 6, fontSize: 14, opacity: 0.9 }}>{interpretationText}</div>
          <div style={{ marginTop: 6, fontSize: 14, opacity: 0.9 }}>
            {needLoan
              ? "Une hausse de contribution ou un financement complémentaire pourrait être requis."
              : "Le scénario demeure soutenable avec les hypothèses actuelles."}
          </div>
        </div>

        <div style={{ marginTop: 10, fontSize: 14, opacity: 0.85 }}>
          La plateforme aide à planifier les travaux majeurs, estimer l’évolution de la réserve,
          visualiser les années critiques et appuyer la décision sur les contributions et le financement.
        </div>
      </Section>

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
                <th style={thStyle}>Ajustement (%)</th>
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
                    <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>Calculé sur le total des revenus</div>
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
                <th style={thStyle}>Ajustement (%)</th>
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
                    <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>Calculé sur le total des revenus</div>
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
              {dataCalculated.financements.length === 0 ? (
                <tr>
                  <td style={tdStyle} colSpan={5}>
                    <span style={{ opacity: 0.75 }}>Aucun financement ajouté.</span>
                  </td>
                </tr>
              ) : null}

              {dataCalculated.financements.map((f) => (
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
      <div style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 16 }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>Surplus / Déficit (annuel)</div>
        <div style={{ marginTop: 6 }}>
          <Pill value={surplusAvantReserve} />
        </div>
        <div style={{ fontSize: 13, opacity: 0.75, marginTop: 10 }}>
          Calcul : Total revenus → (Total dépenses + financements).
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
                  Calcul : Total revenus → (Total dépenses + financements + réserve de remplacement).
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
        Astuce : tu peux utiliser « Ajustement (%) » pour des postes calculés automatiquement (ex. : 2% du total revenus).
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



