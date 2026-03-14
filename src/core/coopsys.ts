// src/core/coopsys.ts

/* =========================
   TYPES + CONSTANTS
========================= */

export type OrganisationInfo = {
  organisation: string;
  neq: string;
  adresseOrganisation: string;
  telephoneOrganisation: string;
  courrielOrganisation: string;
};

export type GestionnaireInfo = {
  gestionnaireNomPrenom: string;
  telephoneGestionnaire: string;
  courrielGestionnaire: string;
};

export type LegalInfo = {
  dateImmatriculation: string;
  formeJuridique: string;
  dateConstitution: string;
  regimeConstitutif: string;
  administrateursDirigeants: string;
  comites: string;
};

export const LOGEMENT_TYPES = [
  "Studio",
  "1 1/2",
  "2 1/2",
  "3 1/2",
  "4 1/2",
  "5 1/2",
  "6 1/2",
  "7 1/2",
] as const;

export type LogementType = (typeof LOGEMENT_TYPES)[number];

export type LogementRow = {
  id: string;
  type: LogementType;
  quantite: string;
  notes: string;
};

export type Immeuble = {
  id: string;
  adresseImmeuble: string;
  anneeConstruction: string;
  superficies: string;
  quantiteEtages: string;
  logementsParType: LogementRow[];
};

/** ===== Comptes (Admin) ===== */
export type CompteAdmin = {
  id: string;
  typeCompte: "Courant" | "Investissement";
  banque: string;
  numeroCompte: string;
  gestionnaireNom: string;
  gestionnaireEmail: string;
  gestionnaireTelephone: string;
  solde: string; // input string
  dateSolde: string; // yyyy-mm-dd
  tauxInteret?: string; // si Investissement
  notes?: string;
};

export type AdminParamsData = {
  organisation: OrganisationInfo;
  gestionnaire: GestionnaireInfo;
  legal: LegalInfo;
  immeubles: Immeuble[];
  comptes: CompteAdmin[];
};

/* =========================
   LOYERS TYPES
========================= */

export type LoyerUnite = {
  id: string; // stable key = immId|type|index
  immeubleId: string;
  immeubleLabel: string; // "Immeuble 1"
  type: LogementType;
  index: number; // 1..N
  numero: string;
  loyerBail: string;
  rabaisMembre: string;
};

export type LoyersData = {
  unites: LoyerUnite[];
};

/* =========================
   STORAGE KEYS
========================= */

export const STORAGE_KEY_ADMIN = "coopsys.adminParams.v4";
export const STORAGE_KEY_LOYERS = "coopsys.loyers.v1";

/* =========================
   HELPERS
========================= */

export function uid() {
  return "id-" + Math.random().toString(16).slice(2) + "-" + Date.now().toString(16);
}

export function toNumber(v: string) {
  const cleaned = String(v || "")
    .replace(/\s/g, "")
    .replace(/,/g, ".")
    .replace(/[^0-9.]/g, "");
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

const moneyCAD = new Intl.NumberFormat("fr-CA", {
  style: "currency",
  currency: "CAD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCAD(n: number) {
  return moneyCAD.format(n);
}

export function sumLogements(imm: Immeuble) {
  return (imm.logementsParType || []).reduce((acc, r) => {
    const n = parseInt(String(r.quantite || "").replace(/[^\d]/g, ""), 10);
    return acc + (Number.isFinite(n) ? n : 0);
  }, 0);
}

/* =========================
   DEFAULT ADMIN
========================= */

export const defaultAdminData: AdminParamsData = {
  organisation: {
    organisation: "",
    neq: "",
    adresseOrganisation: "",
    telephoneOrganisation: "",
    courrielOrganisation: "",
  },
  gestionnaire: {
    gestionnaireNomPrenom: "",
    telephoneGestionnaire: "",
    courrielGestionnaire: "",
  },
  legal: {
    dateImmatriculation: "",
    formeJuridique: "",
    dateConstitution: "",
    regimeConstitutif: "",
    administrateursDirigeants: "",
    comites: "",
  },
  immeubles: [
    {
      id: "imm-1",
      adresseImmeuble: "",
      anneeConstruction: "",
      superficies: "",
      quantiteEtages: "",
      logementsParType: [{ id: "row-1", type: "3 1/2", quantite: "", notes: "" }],
    },
  ],
  comptes: [],
};

export function loadAdminFromStorage(): AdminParamsData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ADMIN);
    if (!raw) return defaultAdminData;

    const parsed = JSON.parse(raw) as Partial<AdminParamsData>;

    const immeubles =
      Array.isArray(parsed.immeubles) && parsed.immeubles.length > 0
        ? parsed.immeubles.map((imm: any) => ({
            id: String(imm.id || uid()),
            adresseImmeuble: String(imm.adresseImmeuble || ""),
            anneeConstruction: String(imm.anneeConstruction || ""),
            superficies: String(imm.superficies || ""),
            quantiteEtages: String(imm.quantiteEtages || ""),
            logementsParType:
              Array.isArray(imm.logementsParType) && imm.logementsParType.length > 0
                ? imm.logementsParType.map((r: any) => ({
                    id: String(r.id || uid()),
                    type: (LOGEMENT_TYPES.includes(r.type) ? r.type : "3 1/2") as LogementType,
                    quantite: String(r.quantite || ""),
                    notes: String(r.notes || ""),
                  }))
                : [{ id: uid(), type: "3 1/2" as LogementType, quantite: "", notes: "" }],
          }))
        : defaultAdminData.immeubles;

    const comptes =
      Array.isArray((parsed as any).comptes) ? ((parsed as any).comptes as CompteAdmin[]) : [];

    return {
      ...defaultAdminData,
      ...parsed,
      organisation: { ...defaultAdminData.organisation, ...(parsed.organisation || {}) },
      gestionnaire: { ...defaultAdminData.gestionnaire, ...(parsed.gestionnaire || {}) },
      legal: { ...defaultAdminData.legal, ...(parsed.legal || {}) },
      immeubles,
      comptes,
    };
  } catch {
    return defaultAdminData;
  }
}

export function saveAdminToStorage(data: AdminParamsData) {
  localStorage.setItem(STORAGE_KEY_ADMIN, JSON.stringify(data));
}

/* =========================
   LOYERS STORAGE + HELPERS
========================= */

export function loadLoyersFromStorage(): LoyersData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LOYERS);
    if (!raw) return { unites: [] };
    const parsed = JSON.parse(raw) as Partial<LoyersData>;
    return { unites: Array.isArray(parsed.unites) ? (parsed.unites as LoyerUnite[]) : [] };
  } catch {
    return { unites: [] };
  }
}

export function saveLoyersToStorage(data: LoyersData) {
  localStorage.setItem(STORAGE_KEY_LOYERS, JSON.stringify(data));
}

export function buildExpectedUnits(admin: AdminParamsData): Array<{
  id: string;
  immeubleId: string;
  immeubleLabel: string;
  type: LogementType;
  index: number;
}> {
  const expected: any[] = [];
  admin.immeubles.forEach((imm, immIndex) => {
    const label = `Immeuble ${immIndex + 1}`;
    (imm.logementsParType || []).forEach((row) => {
      const qty = parseInt(String(row.quantite || "").replace(/[^\d]/g, ""), 10) || 0;
      for (let i = 1; i <= qty; i++) {
        const id = `${imm.id}|${row.type}|${i}`;
        expected.push({ id, immeubleId: imm.id, immeubleLabel: label, type: row.type, index: i });
      }
    });
  });
  return expected;
}

export function computeRevenuNetAnnuelFromLoyersStorage(): number {
  const loyers = loadLoyersFromStorage();
  const revenuBailMensuel = loyers.unites.reduce((acc, u) => acc + toNumber(u.loyerBail), 0);
  const rabaisMensuel = loyers.unites.reduce((acc, u) => acc + toNumber(u.rabaisMembre), 0);
  const netMensuel = revenuBailMensuel - rabaisMensuel;
  return netMensuel * 12;
}
