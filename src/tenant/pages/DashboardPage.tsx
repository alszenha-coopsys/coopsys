import React from "react";
import { Link } from "react-router-dom";
import { buildExpectedUnits, formatCAD, toNumber } from "../../core/coopsys";
import { loadAdministrationData } from "../../services/administration/administrationService";
import { loadBudgetData } from "../../services/budget/budgetService";
import { loadLoyersData } from "../../services/loyers/loyersService";
import { getCalculatedBudgetData } from "../../pages/budget/budgetDomain";

type ProjectionMode = "25" | "30" | "custom";

type ProjectionIntervention = {
  yearOffset: number;
  intervention: string;
  categorie: string;
  baseCost: number;
};

type ProjectionScenario = {
  projectionMode: ProjectionMode;
  projectionCustomHorizon: string;
  projectionStartYear: string;
  projectionInitialBalance: string;
  projectionAnnualContribution: string;
  projectionInflationPct: string;
  projectionRendementPct: string;
  interventions: ProjectionIntervention[];
};

type ProjectionResult = {
  finalBalance: number;
  minBalance: number;
  firstDeficitYear: number | null;
};

type DashboardSnapshot = {
  nombreTotalUnites: number;
  revenusMensuelsEstimes: number;
  revenusAnnuelsEstimes: number;
  depensesAnnuelles: number;
  financementsAnnuels: number;
  soldeProjeteReserve: number;
  deficitYear: number | null;
  besoinEmprunt: boolean;
  montantEmpruntEstime: number;
  contributionAnnuelleProjection: number;
  contributionRecommandee: number | null;
  horizonYears: number;
  surplusCourant: number;
};

const STORAGE_KEY_PROJECTION_SCENARIO = "coopsys.budget.projection.v1";

const DEFAULT_INTERVENTIONS: ProjectionIntervention[] = [
  { yearOffset: 3, intervention: "Réfection partielle de toiture", categorie: "Toiture", baseCost: 145000 },
  { yearOffset: 6, intervention: "Remplacement de balcons (phase 1)", categorie: "Structure", baseCost: 98000 },
  { yearOffset: 9, intervention: "Modernisation de fenestration", categorie: "Enveloppe", baseCost: 172000 },
  { yearOffset: 12, intervention: "Remplacement chauffe-eau / mécanique", categorie: "Mécanique", baseCost: 86000 },
  { yearOffset: 16, intervention: "Réfection maçonnerie extérieure", categorie: "Enveloppe", baseCost: 210000 },
  { yearOffset: 20, intervention: "Remplacement de balcons (phase 2)", categorie: "Structure", baseCost: 126000 },
  { yearOffset: 24, intervention: "Réfection majeure de toiture", categorie: "Toiture", baseCost: 240000 },
];

function parsePositiveNumber(value: string, fallback: number): number {
  const parsed = toNumber(value);
  return parsed > 0 ? parsed : fallback;
}

function defaultProjectionScenario(): ProjectionScenario {
  return {
    projectionMode: "25",
    projectionCustomHorizon: "28",
    projectionStartYear: "2026",
    projectionInitialBalance: "185000",
    projectionAnnualContribution: "24000",
    projectionInflationPct: "3",
    projectionRendementPct: "2",
    interventions: DEFAULT_INTERVENTIONS,
  };
}

function loadProjectionScenario(): ProjectionScenario {
  const fallback = defaultProjectionScenario();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PROJECTION_SCENARIO);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw) as Partial<{
      projectionMode: unknown;
      projectionCustomHorizon: unknown;
      projectionStartYear: unknown;
      projectionInitialBalance: unknown;
      projectionAnnualContribution: unknown;
      projectionInflationPct: unknown;
      projectionRendementPct: unknown;
      interventions: unknown;
    }>;

    const projectionMode =
      parsed.projectionMode === "25" || parsed.projectionMode === "30" || parsed.projectionMode === "custom"
        ? parsed.projectionMode
        : fallback.projectionMode;

    const interventions = Array.isArray(parsed.interventions)
      ? parsed.interventions
          .map((item) => {
            if (typeof item !== "object" || item === null) return null;
            const candidate = item as Partial<Record<keyof ProjectionIntervention, unknown>>;
            const yearOffset = Math.max(1, Math.round(toNumber(String(candidate.yearOffset ?? ""))));
            const baseCost = Math.max(0, toNumber(String(candidate.baseCost ?? "")));
            return {
              yearOffset,
              intervention:
                typeof candidate.intervention === "string" && candidate.intervention.trim()
                  ? candidate.intervention
                  : "Intervention",
              categorie:
                typeof candidate.categorie === "string" && candidate.categorie.trim()
                  ? candidate.categorie
                  : "Travaux",
              baseCost,
            };
          })
          .filter((item): item is ProjectionIntervention => item !== null)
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
      interventions: interventions.length > 0 ? interventions : fallback.interventions,
    };
  } catch {
    return fallback;
  }
}

function resolveHorizonYears(mode: ProjectionMode, customValue: string): number {
  if (mode === "25") return 25;
  if (mode === "30") return 30;
  const custom = Math.round(toNumber(customValue));
  return custom >= 5 ? custom : 25;
}

function simulateReserveProjection(params: {
  startYear: number;
  horizonYears: number;
  initialBalance: number;
  annualContribution: number;
  inflationRate: number;
  rendementRate: number;
  interventions: ProjectionIntervention[];
}): ProjectionResult {
  const {
    startYear,
    horizonYears,
    initialBalance,
    annualContribution,
    inflationRate,
    rendementRate,
    interventions,
  } = params;

  const yearlyCosts = new Map<number, number>();

  interventions
    .filter((item) => item.yearOffset >= 1 && item.yearOffset <= horizonYears)
    .forEach((item) => {
      const year = startYear + item.yearOffset;
      const projectedCost = item.baseCost * Math.pow(1 + inflationRate, item.yearOffset);
      const currentCost = yearlyCosts.get(year) || 0;
      yearlyCosts.set(year, currentCost + projectedCost);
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

  return {
    finalBalance: balance,
    minBalance,
    firstDeficitYear,
  };
}

function findRecommendedContribution(params: {
  startYear: number;
  horizonYears: number;
  initialBalance: number;
  annualContribution: number;
  inflationRate: number;
  rendementRate: number;
  interventions: ProjectionIntervention[];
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

function computeDashboardSnapshot(): DashboardSnapshot {
  const adminData = loadAdministrationData();
  const loyersData = loadLoyersData();

  const expectedUnitsCount = buildExpectedUnits(adminData).length;
  const nombreTotalUnites = loyersData.unites.length > 0 ? loyersData.unites.length : expectedUnitsCount;

  const revenuBailMensuel = loyersData.unites.reduce((acc, unit) => acc + toNumber(unit.loyerBail), 0);
  const rabaisMensuel = loyersData.unites.reduce((acc, unit) => acc + toNumber(unit.rabaisMembre), 0);
  const revenusMensuelsEstimes = revenuBailMensuel - rabaisMensuel;
  const revenusAnnuelsEstimes = revenusMensuelsEstimes * 12;

  const budgetRaw = loadBudgetData();
  const budgetCalculated = getCalculatedBudgetData(budgetRaw, revenusAnnuelsEstimes);

  const depensesAnnuelles = budgetCalculated.depenses.reduce(
    (acc, depense) => acc + toNumber(depense.montantAnnuel),
    0
  );
  const financementsAnnuels = budgetCalculated.financements.reduce(
    (acc, financement) => acc + toNumber(financement.paiementAnnuel),
    0
  );

  const surplusCourant = revenusAnnuelsEstimes - (depensesAnnuelles + financementsAnnuels);

  const projectionScenario = loadProjectionScenario();

  const horizonYears = resolveHorizonYears(
    projectionScenario.projectionMode,
    projectionScenario.projectionCustomHorizon
  );
  const startYear = Math.max(2020, Math.round(toNumber(projectionScenario.projectionStartYear) || 2026));
  const initialBalance = parsePositiveNumber(projectionScenario.projectionInitialBalance, 185000);
  const annualContribution = parsePositiveNumber(projectionScenario.projectionAnnualContribution, 24000);
  const inflationRate = parsePositiveNumber(projectionScenario.projectionInflationPct, 3) / 100;
  const rendementRate = parsePositiveNumber(projectionScenario.projectionRendementPct, 2) / 100;

  const projectionResult = simulateReserveProjection({
    startYear,
    horizonYears,
    initialBalance,
    annualContribution,
    inflationRate,
    rendementRate,
    interventions: projectionScenario.interventions,
  });

  const contributionRecommandee = findRecommendedContribution({
    startYear,
    horizonYears,
    initialBalance,
    annualContribution,
    inflationRate,
    rendementRate,
    interventions: projectionScenario.interventions,
  });

  const besoinEmprunt = projectionResult.minBalance < 0;
  const montantEmpruntEstime = besoinEmprunt ? Math.abs(projectionResult.minBalance) : 0;

  return {
    nombreTotalUnites,
    revenusMensuelsEstimes,
    revenusAnnuelsEstimes,
    depensesAnnuelles,
    financementsAnnuels,
    soldeProjeteReserve: projectionResult.finalBalance,
    deficitYear: projectionResult.firstDeficitYear,
    besoinEmprunt,
    montantEmpruntEstime,
    contributionAnnuelleProjection: annualContribution,
    contributionRecommandee,
    horizonYears,
    surplusCourant,
  };
}

function kpiCard(label: string, value: string, hint: string, tone?: "neutral" | "ok" | "alert") {
  const valueColor = tone === "ok" ? "#14532d" : tone === "alert" ? "#b00020" : "#111";
  return (
    <article
      key={label}
      style={{
        border: "1px solid #eaeaea",
        borderRadius: 14,
        padding: 14,
        background: "white",
        minHeight: 122,
        display: "grid",
        alignContent: "start",
      }}
    >
      <div style={{ fontSize: 14, opacity: 0.82 }}>{label}</div>
      <div style={{ marginTop: 6, fontSize: 23, fontWeight: 900, color: valueColor }}>{value}</div>
      <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>{hint}</div>
    </article>
  );
}

function actionLinkStyle(): React.CSSProperties {
  return {
    display: "inline-block",
    minHeight: 44,
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid #d9d9d9",
    background: "white",
    color: "#111",
    textDecoration: "none",
    fontWeight: 700,
  };
}

export default function DashboardPage() {
  const [snapshot, setSnapshot] = React.useState<DashboardSnapshot>(() => computeDashboardSnapshot());
  const [lastRefresh, setLastRefresh] = React.useState<string>(() =>
    new Intl.DateTimeFormat("fr-CA", { dateStyle: "medium", timeStyle: "short" }).format(new Date())
  );

  const refreshSnapshot = React.useCallback(() => {
    setSnapshot(computeDashboardSnapshot());
    setLastRefresh(
      new Intl.DateTimeFormat("fr-CA", { dateStyle: "medium", timeStyle: "short" }).format(new Date())
    );
  }, []);

  React.useEffect(() => {
    refreshSnapshot();

    const onStorage = () => refreshSnapshot();
    const onVisibility = () => {
      if (!document.hidden) {
        refreshSnapshot();
      }
    };

    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refreshSnapshot]);

  const couvertureCourante = snapshot.surplusCourant >= 0;
  const couvertureMessage = couvertureCourante
    ? "Les revenus actuels couvrent les dépenses courantes et les financements annuels."
    : "Les revenus actuels ne couvrent pas entièrement les dépenses courantes et les financements annuels.";

  const reserveMessage = snapshot.deficitYear
    ? `La réserve devient critique à partir de ${snapshot.deficitYear} selon le scénario actuel.`
    : `La réserve demeure soutenable sur l’horizon simulé (${snapshot.horizonYears} ans).`;

  const decisionMessage = snapshot.besoinEmprunt
    ? snapshot.contributionRecommandee && snapshot.contributionRecommandee > snapshot.contributionAnnuelleProjection
      ? `Une hausse de contribution vers ${formatCAD(snapshot.contributionRecommandee)} ou un emprunt d’environ ${formatCAD(snapshot.montantEmpruntEstime)} pourrait être requis.`
      : `Un emprunt d’environ ${formatCAD(snapshot.montantEmpruntEstime)} pourrait être requis si les hypothèses restent inchangées.`
    : "Aucun emprunt n’est requis dans le scénario actuel.";

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <h2 style={{ marginTop: 0, marginBottom: 8, fontSize: 30 }}>Tableau de bord</h2>
        <div style={{ opacity: 0.82, fontSize: 15, lineHeight: 1.4 }}>
          Centre de pilotage tenant alimenté par les données saisies dans Loyers, Budget et Projection.
        </div>
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 12,
        }}
      >
        {kpiCard("Nombre total d’unités", String(snapshot.nombreTotalUnites), "Unités actives suivies")}
        {kpiCard("Revenus mensuels estimés", formatCAD(snapshot.revenusMensuelsEstimes), "Après rabais locatifs")}
        {kpiCard("Revenus annuels estimés", formatCAD(snapshot.revenusAnnuelsEstimes), "Base de calcul budgétaire")}
        {kpiCard("Dépenses annuelles", formatCAD(snapshot.depensesAnnuelles), "Total des dépenses budget")}
        {kpiCard(
          "Solde projeté réserve",
          formatCAD(snapshot.soldeProjeteReserve),
          `Projection sur ${snapshot.horizonYears} ans`,
          snapshot.soldeProjeteReserve >= 0 ? "ok" : "alert"
        )}
        {kpiCard(
          "Année de déficit potentiel",
          snapshot.deficitYear ? String(snapshot.deficitYear) : "Aucune",
          "Selon le scénario de projection",
          snapshot.deficitYear ? "alert" : "ok"
        )}
        {kpiCard(
          "Besoin d’emprunt",
          snapshot.besoinEmprunt ? "Oui" : "Non",
          snapshot.besoinEmprunt
            ? `Estimation: ${formatCAD(snapshot.montantEmpruntEstime)}`
            : "Aucun emprunt requis actuellement",
          snapshot.besoinEmprunt ? "alert" : "ok"
        )}
      </section>

      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>Résumé financier intelligent</div>
        <div style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span style={{ opacity: 0.8 }}>Couverture des dépenses courantes</span>
            <strong style={{ color: couvertureCourante ? "#14532d" : "#b00020" }}>{couvertureMessage}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span style={{ opacity: 0.8 }}>Risque sur la réserve</span>
            <strong style={{ textAlign: "right" }}>{reserveMessage}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span style={{ opacity: 0.8 }}>Aide à la décision</span>
            <strong style={{ textAlign: "right" }}>{decisionMessage}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span style={{ opacity: 0.8 }}>Dernière actualisation</span>
            <strong>{lastRefresh}</strong>
          </div>
        </div>
      </section>

      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>Actions utiles</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/tenant/finances?section=loyers" style={actionLinkStyle()}>
            Finances · Loyers
          </Link>
          <Link to="/tenant/finances?section=budget" style={actionLinkStyle()}>
            Finances · Budget
          </Link>
          <Link to="/tenant/finances?section=projection" style={actionLinkStyle()}>
            Finances · Projection
          </Link>
          <Link to="/tenant/organisation" style={actionLinkStyle()}>
            Organisation
          </Link>
          <Link to="/tenant/immeubles" style={actionLinkStyle()}>
            Immeubles
          </Link>
        </div>
      </section>
    </div>
  );
}
