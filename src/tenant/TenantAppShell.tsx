import React from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { toNumber } from "../core/coopsys";
import type { AdminParamsData } from "../core/coopsys";
import { loadAdministrationData } from "../services/administration/administrationService";
import { computeRevenuNetAnnuelFromLoyers } from "../services/loyers/loyersService";
import DashboardPage from "./pages/DashboardPage";
import FinancesPage, { type FinanceSection } from "./pages/FinancesPage";
import ImmeublesPage from "./pages/ImmeublesPage";
import OrganisationPage from "./pages/OrganisationPage";
import SettingsPage from "./pages/SettingsPage";

type TenantModule =
  | "dashboard"
  | "organisation"
  | "immeubles"
  | "finances"
  | "parametres";

type TenantRouteResolution = {
  module: TenantModule;
  financeSection?: FinanceSection;
};

function toFinanceSection(value: string | null | undefined): FinanceSection | undefined {
  if (value === "vue-ensemble") return "vue-ensemble";
  if (value === "loyers") return "loyers";
  if (value === "budget") return "budget";
  if (value === "projection") return "projection";
  if (value === "emprunt") return "emprunt";
  return undefined;
}

function resolveTenantRoute(value: string | undefined): TenantRouteResolution {
  if (value === "dashboard") return { module: "dashboard" };
  if (value === "organisation" || value === "administration") return { module: "organisation" };
  if (value === "immeubles") return { module: "immeubles" };
  if (value === "finances") return { module: "finances" };
  if (value === "loyers") return { module: "finances", financeSection: "loyers" };
  if (value === "budget") return { module: "finances", financeSection: "budget" };
  if (value === "parametres" || value === "settings") return { module: "parametres" };
  return { module: "dashboard" };
}

export default function TenantAppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { module } = useParams<{ module: string }>();
  const routeResolution = resolveTenantRoute(module);
  const activeModule = routeResolution.module;

  const sectionFromQuery = React.useMemo(
    () => toFinanceSection(new URLSearchParams(location.search).get("section")),
    [location.search]
  );

  const financeInitialSection = sectionFromQuery || routeResolution.financeSection || "vue-ensemble";

  const [adminData] = React.useState<AdminParamsData>(() => loadAdministrationData());

  const [revenuNetAnnuel, setRevenuNetAnnuel] = React.useState<number>(() =>
    computeRevenuNetAnnuelFromLoyers()
  );

  const comptesResume = React.useMemo(() => {
    const comptes = adminData?.comptes || [];
    return comptes
      .map((c) => ({
        label: `${c.banque || "Banque"} — ${c.typeCompte || ""} (${c.numeroCompte || "—"})`,
        montant: toNumber(c.solde),
        date: c.dateSolde || undefined,
      }))
      .filter((item) => Number.isFinite(item.montant));
  }, [adminData]);

  const tabBtn = (key: TenantModule, label: string) => (
    <button
      onClick={() => navigate(`/tenant/${key}`)}
      style={{
        minHeight: 46,
        padding: "10px 16px",
        borderRadius: 12,
        border: activeModule === key ? "1px solid #111" : "1px solid #d9d9d9",
        background: activeModule === key ? "#111" : "white",
        color: activeModule === key ? "white" : "#111",
        cursor: "pointer",
        fontWeight: activeModule === key ? 800 : 700,
        fontSize: 15,
        boxShadow: activeModule === key ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
      }}
    >
      {label}
    </button>
  );

  return (
    <div
      style={{
        maxWidth: 1200,
        margin: "0 auto",
        padding: "20px 20px 30px",
        display: "grid",
        gap: 20,
      }}
    >
      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          border: "1px solid #e8e8e8",
          borderRadius: 16,
          padding: 16,
          background: "white",
          boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
        }}
      >
        <div style={{ fontWeight: 900, fontSize: 20 }}>CoopSys</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {tabBtn("dashboard", "Tableau de bord")}
          {tabBtn("organisation", "Organisation")}
          {tabBtn("immeubles", "Immeubles")}
          {tabBtn("finances", "Finances")}
          {tabBtn("parametres", "Paramètres")}
        </div>
      </div>

      {activeModule === "dashboard" ? <DashboardPage /> : null}

      {activeModule === "organisation" ? <OrganisationPage /> : null}

      {activeModule === "immeubles" ? <ImmeublesPage /> : null}

      {activeModule === "finances" ? (
        <FinancesPage
          adminData={adminData}
          revenuNetAnnuel={revenuNetAnnuel}
          comptesResume={comptesResume}
          initialSection={financeInitialSection}
          onRevenuNetAnnuelChange={setRevenuNetAnnuel}
        />
      ) : null}

      {activeModule === "parametres" ? <SettingsPage /> : null}
    </div>
  );
}
