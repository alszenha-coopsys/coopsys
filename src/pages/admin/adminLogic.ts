import { uid } from "../../core/coopsys";
import type { AdminParamsData, CompteAdmin } from "../../core/coopsys";

export function computeAdminCompletion(data: AdminParamsData): number {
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
    for (const row of imm.logementsParType || []) values.push(row.type, row.quantite, row.notes);
  }

  const filled = values.filter((v) => String(v ?? "").trim().length > 0).length;
  const total = values.length || 1;
  return Math.round((filled / total) * 100);
}

export function toCompteType(value: string): CompteAdmin["typeCompte"] {
  return value === "Investissement" ? "Investissement" : "Courant";
}

export function createNewCompte(): CompteAdmin {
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

