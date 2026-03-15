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

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : String(value ?? "");
}

function isLogementType(value: unknown): value is LogementType {
  return typeof value === "string" && LOGEMENT_TYPES.includes(value as LogementType);
}

export function readJSONFromStorage(key: string): unknown | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

export function writeJSONToStorage(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function removeStorageKey(key: string) {
  localStorage.removeItem(key);
}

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

function normalizeOrganisation(value: unknown): OrganisationInfo {
  if (!isRecord(value)) return { ...defaultAdminData.organisation };
  return {
    organisation: asString(value.organisation),
    neq: asString(value.neq),
    adresseOrganisation: asString(value.adresseOrganisation),
    telephoneOrganisation: asString(value.telephoneOrganisation),
    courrielOrganisation: asString(value.courrielOrganisation),
  };
}

function normalizeGestionnaire(value: unknown): GestionnaireInfo {
  if (!isRecord(value)) return { ...defaultAdminData.gestionnaire };
  return {
    gestionnaireNomPrenom: asString(value.gestionnaireNomPrenom),
    telephoneGestionnaire: asString(value.telephoneGestionnaire),
    courrielGestionnaire: asString(value.courrielGestionnaire),
  };
}

function normalizeLegal(value: unknown): LegalInfo {
  if (!isRecord(value)) return { ...defaultAdminData.legal };
  return {
    dateImmatriculation: asString(value.dateImmatriculation),
    formeJuridique: asString(value.formeJuridique),
    dateConstitution: asString(value.dateConstitution),
    regimeConstitutif: asString(value.regimeConstitutif),
    administrateursDirigeants: asString(value.administrateursDirigeants),
    comites: asString(value.comites),
  };
}

function normalizeLogementRow(value: unknown): LogementRow {
  if (!isRecord(value)) return { id: uid(), type: "3 1/2", quantite: "", notes: "" };
  return {
    id: asString(value.id) || uid(),
    type: isLogementType(value.type) ? value.type : "3 1/2",
    quantite: asString(value.quantite),
    notes: asString(value.notes),
  };
}

function normalizeImmeuble(value: unknown): Immeuble {
  if (!isRecord(value)) {
    return {
      id: uid(),
      adresseImmeuble: "",
      anneeConstruction: "",
      superficies: "",
      quantiteEtages: "",
      logementsParType: [{ id: uid(), type: "3 1/2", quantite: "", notes: "" }],
    };
  }

  const logementsParType = Array.isArray(value.logementsParType)
    ? value.logementsParType.map(normalizeLogementRow)
    : [];

  return {
    id: asString(value.id) || uid(),
    adresseImmeuble: asString(value.adresseImmeuble),
    anneeConstruction: asString(value.anneeConstruction),
    superficies: asString(value.superficies),
    quantiteEtages: asString(value.quantiteEtages),
    logementsParType:
      logementsParType.length > 0
        ? logementsParType
        : [{ id: uid(), type: "3 1/2", quantite: "", notes: "" }],
  };
}

function normalizeCompteAdmin(value: unknown): CompteAdmin {
  if (!isRecord(value)) {
    return {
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
    };
  }

  const typeCompte = value.typeCompte === "Investissement" ? "Investissement" : "Courant";
  return {
    id: asString(value.id) || uid(),
    typeCompte,
    banque: asString(value.banque),
    numeroCompte: asString(value.numeroCompte),
    gestionnaireNom: asString(value.gestionnaireNom),
    gestionnaireEmail: asString(value.gestionnaireEmail),
    gestionnaireTelephone: asString(value.gestionnaireTelephone),
    solde: asString(value.solde),
    dateSolde: asString(value.dateSolde),
    tauxInteret: asString(value.tauxInteret),
    notes: asString(value.notes),
  };
}

export function loadAdminFromStorage(): AdminParamsData {
  const parsed = readJSONFromStorage(STORAGE_KEY_ADMIN);
  if (!isRecord(parsed)) {
    return defaultAdminData;
  }

  const immeubles =
    Array.isArray(parsed.immeubles) && parsed.immeubles.length > 0
      ? parsed.immeubles.map(normalizeImmeuble)
      : defaultAdminData.immeubles;

  const comptes = Array.isArray(parsed.comptes) ? parsed.comptes.map(normalizeCompteAdmin) : [];

  return {
    organisation: normalizeOrganisation(parsed.organisation),
    gestionnaire: normalizeGestionnaire(parsed.gestionnaire),
    legal: normalizeLegal(parsed.legal),
    immeubles,
    comptes,
  };
}

export function saveAdminToStorage(data: AdminParamsData) {
  writeJSONToStorage(STORAGE_KEY_ADMIN, data);
}

/* =========================
   LOYERS STORAGE + HELPERS
========================= */

function normalizeLoyerUnite(value: unknown): LoyerUnite | null {
  if (!isRecord(value) || !isLogementType(value.type)) return null;
  return {
    id: asString(value.id),
    immeubleId: asString(value.immeubleId),
    immeubleLabel: asString(value.immeubleLabel),
    type: value.type,
    index: Number.isFinite(Number(value.index)) ? Number(value.index) : 1,
    numero: asString(value.numero),
    loyerBail: asString(value.loyerBail),
    rabaisMembre: asString(value.rabaisMembre),
  };
}

export function loadLoyersFromStorage(): LoyersData {
  const parsed = readJSONFromStorage(STORAGE_KEY_LOYERS);
  if (!isRecord(parsed) || !Array.isArray(parsed.unites)) {
    return { unites: [] };
  }

  return {
    unites: parsed.unites
      .map(normalizeLoyerUnite)
      .filter((unit): unit is LoyerUnite => unit !== null && unit.id.length > 0),
  };
}

export function saveLoyersToStorage(data: LoyersData) {
  writeJSONToStorage(STORAGE_KEY_LOYERS, data);
}

export function buildExpectedUnits(admin: AdminParamsData): Array<{
  id: string;
  immeubleId: string;
  immeubleLabel: string;
  type: LogementType;
  index: number;
}> {
  const expected: Array<{
    id: string;
    immeubleId: string;
    immeubleLabel: string;
    type: LogementType;
    index: number;
  }> = [];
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
