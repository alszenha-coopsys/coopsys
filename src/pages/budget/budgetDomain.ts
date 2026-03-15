import {
  formatCAD,
  readJSONFromStorage,
  toNumber,
  uid,
  writeJSONToStorage,
} from "../../core/coopsys";

export type RevenuRow = {
  id: string;
  poste: string;
  pratiquePct: string;
  montantAnnuel: string;
  notes: string;
};

export type DepenseRow = {
  id: string;
  poste: string;
  pratiquePct: string;
  montantAnnuel: string;
  notes: string;
};

export type Financement = {
  id: string;
  titre: string;
  paiementAnnuel: string;
  montantEmprunte: string;
  dureeAns: string;
  tauxInteret: string;
  notes: string;
};

export type ReserveRemplacement = {
  montantAnnuel: string;
  notes: string;
} | null;

export type BudgetData = {
  revenus: RevenuRow[];
  depenses: DepenseRow[];
  financements: Financement[];
  reserve: ReserveRemplacement;
};

const STORAGE_KEY_BUDGET = "coopsys.budget.courant.v4";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : String(value ?? "");
}

// Permet "2", "2%", "2.5%", "2,5" => 0.02 / 0.025
export function parsePct(v: string) {
  const s = String(v || "").trim();
  if (!s) return null;
  const cleaned = s.replace("%", "");
  const n = toNumber(cleaned);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n / 100;
}

const DEFAULT_REVENUS: RevenuRow[] = [
  { id: uid(), poste: "Stationnements", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "IntÃ©rÃªts", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Autres revenus ou rÃ©cupÃ©rations", pratiquePct: "", montantAnnuel: "", notes: "" },
];

const DEFAULT_DEPENSES: DepenseRow[] = [
  { id: uid(), poste: "Taxes municipales", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Taxes scolaires", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Assurances", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Services publics (Ã©lectricitÃ©/chauffage/wi-fi)", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "RÃ©parations et entretiens", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "EmployÃ©s", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "DÃ©duction Ã  la source", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Frais de gardiennage", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Honoraires professionnels", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Autres charges", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Gestion et Administration (frais de rÃ©union / location / bancaires)", pratiquePct: "", montantAnnuel: "", notes: "" },
  { id: uid(), poste: "Fonds d'urgence (rÃ©serve)", pratiquePct: "", montantAnnuel: "", notes: "" },
];

function defaultBudgetData(): BudgetData {
  return {
    revenus: DEFAULT_REVENUS,
    depenses: DEFAULT_DEPENSES,
    financements: [],
    reserve: null,
  };
}

function normalizeRevenuRow(value: unknown): RevenuRow {
  if (!isRecord(value)) return { id: uid(), poste: "", pratiquePct: "", montantAnnuel: "", notes: "" };
  return {
    id: asString(value.id) || uid(),
    poste: asString(value.poste),
    pratiquePct: asString(value.pratiquePct),
    montantAnnuel: asString(value.montantAnnuel),
    notes: asString(value.notes),
  };
}

function normalizeDepenseRow(value: unknown): DepenseRow {
  if (!isRecord(value)) return { id: uid(), poste: "", pratiquePct: "", montantAnnuel: "", notes: "" };
  return {
    id: asString(value.id) || uid(),
    poste: asString(value.poste),
    pratiquePct: asString(value.pratiquePct),
    montantAnnuel: asString(value.montantAnnuel),
    notes: asString(value.notes),
  };
}

function normalizeFinancement(value: unknown): Financement {
  if (!isRecord(value)) {
    return {
      id: uid(),
      titre: "",
      paiementAnnuel: "",
      montantEmprunte: "",
      dureeAns: "",
      tauxInteret: "",
      notes: "",
    };
  }

  return {
    id: asString(value.id) || uid(),
    titre: asString(value.titre),
    paiementAnnuel: asString(value.paiementAnnuel),
    montantEmprunte: asString(value.montantEmprunte),
    dureeAns: asString(value.dureeAns),
    tauxInteret: asString(value.tauxInteret),
    notes: asString(value.notes),
  };
}

function normalizeReserve(value: unknown): ReserveRemplacement {
  if (!isRecord(value)) return null;
  return {
    montantAnnuel: asString(value.montantAnnuel),
    notes: asString(value.notes),
  };
}

export function loadBudget(): BudgetData {
  const parsed = readJSONFromStorage(STORAGE_KEY_BUDGET);
  if (!isRecord(parsed)) {
    return defaultBudgetData();
  }

  return {
    revenus: Array.isArray(parsed.revenus) ? parsed.revenus.map(normalizeRevenuRow) : DEFAULT_REVENUS,
    depenses: Array.isArray(parsed.depenses) ? parsed.depenses.map(normalizeDepenseRow) : DEFAULT_DEPENSES,
    financements: Array.isArray(parsed.financements)
      ? parsed.financements.map(normalizeFinancement)
      : [],
    reserve: normalizeReserve(parsed.reserve),
  };
}

export function saveBudget(data: BudgetData) {
  writeJSONToStorage(STORAGE_KEY_BUDGET, data);
}

export function getCalculatedBudgetData(
  data: BudgetData,
  revenuNetTotalAnnuel: number
): BudgetData {
  let revenus = data.revenus;

  // Stabilise les lignes "pratique %" revenus (meme regle qu'avant, sans setState en effect)
  for (let i = 0; i < 10; i++) {
    const totalAutres = revenus.reduce((acc, r) => acc + toNumber(r.montantAnnuel), 0);
    const baseTotalRevenus = revenuNetTotalAnnuel + totalAutres;
    const nextRevenus = revenus.map((r) => {
      const pct = parsePct(r.pratiquePct);
      if (!pct) return r;
      return { ...r, montantAnnuel: String((baseTotalRevenus * pct).toFixed(2)) };
    });
    if (JSON.stringify(nextRevenus) === JSON.stringify(revenus)) break;
    revenus = nextRevenus;
  }

  const totalAutresFinal = revenus.reduce((acc, r) => acc + toNumber(r.montantAnnuel), 0);
  const totalRevenusFinal = revenuNetTotalAnnuel + totalAutresFinal;

  const depenses = data.depenses.map((d) => {
    const pct = parsePct(d.pratiquePct);
    if (!pct) return d;
    return { ...d, montantAnnuel: String((totalRevenusFinal * pct).toFixed(2)) };
  });

  return { ...data, revenus, depenses };
}

export function buildBudgetResumeText(params: {
  data: BudgetData;
  revenuNetTotalAnnuel: number;
  totalRevenus: number;
  totalDepenses: number;
  totalFinancements: number;
  surplusAvantReserve: number;
  surplusApresReserve: number;
}) {
  const {
    data,
    revenuNetTotalAnnuel,
    totalRevenus,
    totalDepenses,
    totalFinancements,
    surplusAvantReserve,
    surplusApresReserve,
  } = params;

  const lines: string[] = [];
  lines.push("BUDGET â€” Coop (annÃ©e courante)");
  lines.push("");
  lines.push(`Revenu net total annuel (Loyers) : ${formatCAD(revenuNetTotalAnnuel)}`);
  lines.push(`Total revenus (incluant autres revenus) : ${formatCAD(totalRevenus)}`);
  lines.push("");

  lines.push("Revenus (annuel)");
  lines.push(`- Loyers (net) â€” auto : ${formatCAD(revenuNetTotalAnnuel)}`);
  data.revenus.forEach((r) => {
    lines.push(`- ${r.poste} : ${formatCAD(toNumber(r.montantAnnuel))} | Pratique: ${r.pratiquePct || "-"} | Notes: ${r.notes || "-"}`);
  });
  lines.push(`Total revenus : ${formatCAD(totalRevenus)}`);
  lines.push("");

  lines.push("DÃ©penses (annuel)");
  data.depenses.forEach((d) => {
    lines.push(`- ${d.poste} : ${formatCAD(toNumber(d.montantAnnuel))} | Pratique: ${d.pratiquePct || "-"} | Notes: ${d.notes || "-"}`);
  });
  lines.push(`Total dÃ©penses : ${formatCAD(totalDepenses)}`);
  lines.push("");

  lines.push("Financements (paiement annuel)");
  if (data.financements.length === 0) lines.push("- (aucun)");
  data.financements.forEach((f) => {
    lines.push(`- ${f.titre} : ${formatCAD(toNumber(f.paiementAnnuel))} | Emprunt: ${formatCAD(toNumber(f.montantEmprunte))} | DurÃ©e: ${f.dureeAns || "-"} ans`);
  });
  lines.push(`Total financements : ${formatCAD(totalFinancements)}`);
  lines.push("");

  lines.push(`Surplus / DÃ©ficit : ${formatCAD(surplusAvantReserve)}`);

  if (data.reserve) {
    lines.push("");
    lines.push(`RÃ©serve de remplacement : ${formatCAD(toNumber(data.reserve.montantAnnuel))} | Notes: ${data.reserve.notes || "-"}`);
    lines.push(`Surplus aprÃ¨s investissement dans la rÃ©serve : ${formatCAD(surplusApresReserve)}`);
  }

  return lines.join("\n");
}

