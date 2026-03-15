import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toNumber } from "../core/coopsys";
import type { AdminParamsData } from "../core/coopsys";
import AdminPage from "../pages/AdminPage";
import BudgetPage from "../pages/BudgetPage";
import LoyersPage from "../pages/LoyersPage";
import {
  loadAdministrationData,
  saveAdministrationData,
} from "../services/administration/administrationService";
import { computeRevenuNetAnnuelFromLoyers } from "../services/loyers/loyersService";
import SettingsPage from "./pages/SettingsPage";

type TenantModule = "administration" | "loyers" | "budget" | "settings";

function toTenantModule(value: string | undefined): TenantModule {
  if (value === "loyers") return "loyers";
  if (value === "budget") return "budget";
  if (value === "settings") return "settings";
  return "administration";
}

export default function TenantAppShell() {
  const navigate = useNavigate();
  const { module } = useParams<{ module: string }>();
  const activeModule = toTenantModule(module);

  const [adminData, setAdminData] = React.useState<AdminParamsData>(() => loadAdministrationData());

  React.useEffect(() => {
    saveAdministrationData(adminData);
  }, [adminData]);

  const [revenuNetAnnuel, setRevenuNetAnnuel] = React.useState<number>(() =>
    computeRevenuNetAnnuelFromLoyers()
  );

  const comptesResume = React.useMemo(() => {
    const comptes = adminData?.comptes || [];
    return comptes
      .map((c) => ({
        label: `${c.banque || "Banque"} â€” ${c.typeCompte || ""} (${c.numeroCompte || "â€”"})`,
        montant: toNumber(c.solde),
        date: c.dateSolde || undefined,
      }))
      .filter((x) => Number.isFinite(x.montant));
  }, [adminData]);

  const tabBtn = (key: TenantModule, label: string) => (
    <button
      onClick={() => navigate(`/tenant/${key}`)}
      style={{
        padding: "10px 12px",
        borderRadius: 12,
        border: "1px solid #ddd",
        background: activeModule === key ? "#111" : "white",
        color: activeModule === key ? "white" : "#111",
        cursor: "pointer",
        fontWeight: 800,
      }}
    >
      {label}
    </button>
  );

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: 14, display: "grid", gap: 14 }}>
      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          border: "1px solid #eee",
          borderRadius: 14,
          padding: 12,
        }}
      >
        <div style={{ fontWeight: 900, fontSize: 16 }}>CoopSys</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {tabBtn("administration", "Administration")}
          {tabBtn("loyers", "Loyers")}
          {tabBtn("budget", "Budget")}
          {tabBtn("settings", "Settings")}
        </div>
      </div>

      {activeModule === "administration" ? <AdminPage data={adminData} onChange={setAdminData} /> : null}

      {activeModule === "loyers" ? (
        <LoyersPage admin={adminData} onRevenuNetAnnuelChange={setRevenuNetAnnuel} />
      ) : null}

      {activeModule === "budget" ? (
        <BudgetPage revenuNetTotalAnnuel={revenuNetAnnuel} comptesResume={comptesResume} />
      ) : null}

      {activeModule === "settings" ? <SettingsPage /> : null}
    </div>
  );
}

