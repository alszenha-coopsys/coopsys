// src/App.tsx
import React from "react";
import AdminPage from "./pages/AdminPage";
import LoyersPage from "./pages/LoyersPage";
import BudgetPage from "./pages/BudgetPage";

import {
  computeRevenuNetAnnuelFromLoyersStorage,
  loadAdminFromStorage,
  saveAdminToStorage,
  toNumber,
} from "./core/coopsys";

import type { AdminParamsData } from "./core/coopsys";

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  static getDerivedStateFromError(err: any) {
    return { hasError: true, message: String(err?.message || err) };
  }
  componentDidCatch(err: any) {
    console.error("App crashed:", err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 16, fontFamily: "sans-serif" }}>
          <h2 style={{ marginTop: 0 }}>Erreur (écran blanc évité)</h2>
          <pre
            style={{
              whiteSpace: "pre-wrap",
              padding: 12,
              border: "1px solid #eee",
              borderRadius: 12,
              background: "#fafafa",
            }}
          >
            {this.state.message}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [tab, setTab] = React.useState<"admin" | "loyers" | "budget">("admin");

  const [adminData, setAdminData] = React.useState<AdminParamsData>(() => loadAdminFromStorage());

  React.useEffect(() => {
    saveAdminToStorage(adminData);
  }, [adminData]);

  const [revenuNetAnnuel, setRevenuNetAnnuel] = React.useState<number>(() =>
    computeRevenuNetAnnuelFromLoyersStorage()
  );

  const comptesResume = React.useMemo(() => {
    const comptes = adminData?.comptes || [];
    return comptes
      .map((c) => ({
        label: `${c.banque || "Banque"} — ${c.typeCompte || ""} (${c.numeroCompte || "—"})`,
        montant: toNumber(c.solde),
        date: c.dateSolde || undefined,
      }))
      .filter((x) => Number.isFinite(x.montant));
  }, [adminData]);

  const tabBtn = (key: "admin" | "loyers" | "budget", label: string) => (
    <button
      onClick={() => setTab(key)}
      style={{
        padding: "10px 12px",
        borderRadius: 12,
        border: "1px solid #ddd",
        background: tab === key ? "#111" : "white",
        color: tab === key ? "white" : "#111",
        cursor: "pointer",
        fontWeight: 800,
      }}
    >
      {label}
    </button>
  );

  return (
    <ErrorBoundary>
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
            {tabBtn("admin", "Administration")}
            {tabBtn("loyers", "Loyers")}
            {tabBtn("budget", "Budget")}
          </div>
        </div>

        {tab === "admin" ? <AdminPage data={adminData} onChange={setAdminData} /> : null}

        {tab === "loyers" ? (
          <LoyersPage admin={adminData} onRevenuNetAnnuelChange={setRevenuNetAnnuel} />
        ) : null}

        {tab === "budget" ? (
          <BudgetPage revenuNetTotalAnnuel={revenuNetAnnuel} comptesResume={comptesResume} />
        ) : null}
      </div>
    </ErrorBoundary>
  );
}
