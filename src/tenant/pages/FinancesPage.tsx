import React from "react";
import { Link, useNavigate } from "react-router-dom";
import type { AdminParamsData } from "../../core/coopsys";
import { formatCAD, toNumber } from "../../core/coopsys";
import BudgetPage from "../../pages/BudgetPage";
import LoyersPage from "../../pages/LoyersPage";
import { loadBudgetData } from "../../services/budget/budgetService";

export type FinanceSection = "vue-ensemble" | "loyers" | "budget" | "projection" | "emprunt";

type CompteResume = {
  label: string;
  montant: number;
  date?: string;
};

type FinancesPageProps = {
  adminData: AdminParamsData;
  revenuNetAnnuel: number;
  comptesResume: CompteResume[];
  initialSection: FinanceSection;
  onRevenuNetAnnuelChange: (value: number) => void;
};

const navItems: { key: FinanceSection; label: string }[] = [
  { key: "vue-ensemble", label: "Vue d’ensemble" },
  { key: "loyers", label: "Loyers" },
  { key: "budget", label: "Budget annuel" },
  { key: "projection", label: "Réserve et projection" },
  { key: "emprunt", label: "Emprunt et capacité" },
];

function sectionButtonStyle(active: boolean): React.CSSProperties {
  return {
    minHeight: 42,
    padding: "8px 12px",
    borderRadius: 12,
    border: active ? "1px solid #111" : "1px solid #d9d9d9",
    background: active ? "#111" : "white",
    color: active ? "white" : "#111",
    cursor: "pointer",
    fontWeight: active ? 800 : 700,
    fontSize: 14,
  };
}

function quickLinkStyle(): React.CSSProperties {
  return {
    display: "inline-block",
    minHeight: 42,
    padding: "8px 12px",
    borderRadius: 12,
    border: "1px solid #d9d9d9",
    background: "white",
    color: "#111",
    textDecoration: "none",
    fontWeight: 700,
  };
}

export default function FinancesPage({
  adminData,
  revenuNetAnnuel,
  comptesResume,
  initialSection,
  onRevenuNetAnnuelChange,
}: FinancesPageProps) {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = React.useState<FinanceSection>(initialSection);

  React.useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  const budgetSnapshot = loadBudgetData();

  const reserveContribution = React.useMemo(
    () => toNumber(budgetSnapshot.reserve?.montantAnnuel || ""),
    [budgetSnapshot.reserve]
  );

  const financementAnnuel = React.useMemo(
    () => budgetSnapshot.financements.reduce((acc, item) => acc + toNumber(item.paiementAnnuel), 0),
    [budgetSnapshot.financements]
  );

  const totalTresorerie = React.useMemo(
    () => comptesResume.reduce((acc, item) => acc + item.montant, 0),
    [comptesResume]
  );

  const handleSectionChange = React.useCallback(
    (section: FinanceSection) => {
      setActiveSection(section);
      navigate(`/tenant/finances?section=${section}`);
    },
    [navigate]
  );

  const sectionContext = React.useMemo(() => {
    if (activeSection === "budget") {
      return {
        title: "Budget annuel",
        message:
          "Cette vue consolide les revenus, les dépenses et les financements pour évaluer l’équilibre annuel.",
      };
    }

    if (activeSection === "projection") {
      return {
        title: "Réserve de remplacement et projection",
        message:
          "Utilisez la simulation pour visualiser les années critiques, le déficit potentiel et la contribution recommandée.",
      };
    }

    if (activeSection === "emprunt") {
      return {
        title: "Capacité d’emprunt",
        message:
          "Le scénario financier relie les travaux majeurs à la capacité de paiement pour estimer un besoin d’emprunt.",
      };
    }

    return null;
  }, [activeSection]);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <h2 style={{ marginTop: 0, marginBottom: 8, fontSize: 30 }}>Finances</h2>
        <div style={{ opacity: 0.82, fontSize: 15, lineHeight: 1.4 }}>
          Vue intégrée des loyers, du budget annuel, de la réserve de remplacement et de la capacité financière.
        </div>
      </section>

      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 14 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handleSectionChange(item.key)}
              style={sectionButtonStyle(activeSection === item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
        }}
      >
        <article style={{ border: "1px solid #eaeaea", borderRadius: 14, padding: 14, background: "white" }}>
          <div style={{ fontSize: 14, opacity: 0.82 }}>Revenus locatifs annuels</div>
          <div style={{ marginTop: 6, fontSize: 24, fontWeight: 900 }}>{formatCAD(revenuNetAnnuel)}</div>
          <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>Donnée issue des loyers</div>
        </article>

        <article style={{ border: "1px solid #eaeaea", borderRadius: 14, padding: 14, background: "white" }}>
          <div style={{ fontSize: 14, opacity: 0.82 }}>Financements annuels</div>
          <div style={{ marginTop: 6, fontSize: 24, fontWeight: 900 }}>{formatCAD(financementAnnuel)}</div>
          <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>Paiements d’emprunts déclarés</div>
        </article>

        <article style={{ border: "1px solid #eaeaea", borderRadius: 14, padding: 14, background: "white" }}>
          <div style={{ fontSize: 14, opacity: 0.82 }}>Contribution à la réserve</div>
          <div style={{ marginTop: 6, fontSize: 24, fontWeight: 900 }}>{formatCAD(reserveContribution)}</div>
          <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>Montant annuel configuré</div>
        </article>

        <article style={{ border: "1px solid #eaeaea", borderRadius: 14, padding: 14, background: "white" }}>
          <div style={{ fontSize: 14, opacity: 0.82 }}>Trésorerie suivie</div>
          <div style={{ marginTop: 6, fontSize: 24, fontWeight: 900 }}>{formatCAD(totalTresorerie)}</div>
          <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>Somme des comptes enregistrés</div>
        </article>
      </section>

      {activeSection === "vue-ensemble" ? (
        <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
          <h3 style={{ marginTop: 0, marginBottom: 12, fontSize: 20 }}>Parcours financier de la démo</h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: 12,
            }}
          >
            <article style={{ border: "1px solid #eaeaea", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontWeight: 800, marginBottom: 6 }}>1. Loyers</div>
              <div style={{ opacity: 0.82, fontSize: 14 }}>
                Ajustez les montants par unité pour alimenter automatiquement la base de revenus annuels.
              </div>
            </article>

            <article style={{ border: "1px solid #eaeaea", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontWeight: 800, marginBottom: 6 }}>2. Budget annuel</div>
              <div style={{ opacity: 0.82, fontSize: 14 }}>
                Reliez les revenus aux dépenses et aux financements pour suivre le surplus ou déficit annuel.
              </div>
            </article>

            <article style={{ border: "1px solid #eaeaea", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontWeight: 800, marginBottom: 6 }}>3. Réserve et projection</div>
              <div style={{ opacity: 0.82, fontSize: 14 }}>
                Simulez 25, 30 ans ou un horizon personnalisé pour repérer les années critiques.
              </div>
            </article>

            <article style={{ border: "1px solid #eaeaea", borderRadius: 12, padding: "12px 14px" }}>
              <div style={{ fontWeight: 800, marginBottom: 6 }}>4. Besoin d’emprunt</div>
              <div style={{ opacity: 0.82, fontSize: 14 }}>
                Identifiez le déficit potentiel et l’impact d’une contribution recommandée sur la capacité financière.
              </div>
            </article>
          </div>

          <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" onClick={() => handleSectionChange("loyers")} style={sectionButtonStyle(false)}>
              Ouvrir les loyers
            </button>
            <button type="button" onClick={() => handleSectionChange("budget")} style={sectionButtonStyle(false)}>
              Ouvrir le budget annuel
            </button>
            <button type="button" onClick={() => handleSectionChange("projection")} style={sectionButtonStyle(false)}>
              Ouvrir la projection
            </button>
            <button type="button" onClick={() => handleSectionChange("emprunt")} style={sectionButtonStyle(false)}>
              Ouvrir l’analyse d’emprunt
            </button>
          </div>

          <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link to="/tenant/organisation" style={quickLinkStyle()}>
              Retour à l’organisation
            </Link>
            <Link to="/tenant/immeubles" style={quickLinkStyle()}>
              Voir les immeubles
            </Link>
          </div>
        </section>
      ) : null}

      {activeSection === "loyers" ? (
        <section style={{ display: "grid", gap: 12 }}>
          <div style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 16, background: "#fafafa" }}>
            <div style={{ fontWeight: 800, marginBottom: 6 }}>Loyers</div>
            <div style={{ opacity: 0.82 }}>
              Les loyers constituent la base de la capacité financière. Les changements saisis ici se répercutent sur le budget annuel.
            </div>
          </div>

          <LoyersPage admin={adminData} onRevenuNetAnnuelChange={onRevenuNetAnnuelChange} />
        </section>
      ) : null}

      {activeSection === "budget" || activeSection === "projection" || activeSection === "emprunt" ? (
        <section style={{ display: "grid", gap: 12 }}>
          {sectionContext ? (
            <div style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 16, background: "#fafafa" }}>
              <div style={{ fontWeight: 800, marginBottom: 6 }}>{sectionContext.title}</div>
              <div style={{ opacity: 0.82 }}>{sectionContext.message}</div>
            </div>
          ) : null}

          <BudgetPage revenuNetTotalAnnuel={revenuNetAnnuel} comptesResume={comptesResume} />
        </section>
      ) : null}
    </div>
  );
}
