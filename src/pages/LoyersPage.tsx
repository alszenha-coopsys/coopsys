import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { buildExpectedUnits, formatCAD, toNumber } from "../core/coopsys";
import type { AdminParamsData, LoyerUnite, LoyersData } from "../core/coopsys";
import { loadLoyersData, saveLoyersData } from "../services/loyers/loyersService";

type UnitValues = Pick<LoyerUnite, "numero" | "loyerBail" | "rabaisMembre">;
type UnitValuesById = Record<string, UnitValues>;

type DemoRow = {
  id: string;
  numero: string;
  type: string;
  superficie: string;
  loyerActuel: number;
  loyerProjete: number;
  statut: "Occupé" | "À relouer" | "Réservé";
};

function toUnitValuesById(loyers: LoyersData): UnitValuesById {
  return loyers.unites.reduce<UnitValuesById>((acc, unit) => {
    acc[unit.id] = {
      numero: unit.numero || "",
      loyerBail: unit.loyerBail || "",
      rabaisMembre: unit.rabaisMembre || "",
    };
    return acc;
  }, {});
}

function getUnitValues(values: UnitValuesById, id: string): UnitValues {
  return values[id] || { numero: "", loyerBail: "", rabaisMembre: "" };
}

function getSuperficieByType(type: string): string {
  if (type === "1 1/2") return "32 m²";
  if (type === "2 1/2") return "42 m²";
  if (type === "3 1/2") return "55 m²";
  if (type === "4 1/2") return "73 m²";
  if (type === "5 1/2") return "92 m²";
  return "65 m²";
}

function getStatusByIndex(index: number): DemoRow["statut"] {
  const cycle: DemoRow["statut"][] = ["Occupé", "Occupé", "Occupé", "À relouer", "Occupé", "Réservé"];
  return cycle[index % cycle.length];
}

function kpiCard(label: string, value: string, hint: string) {
  return (
    <article
      key={label}
      style={{
        border: "1px solid #eaeaea",
        borderRadius: 14,
        padding: 14,
        background: "white",
        minHeight: 120,
        display: "grid",
        alignContent: "start",
      }}
    >
      <div style={{ fontSize: 14, opacity: 0.82 }}>{label}</div>
      <div style={{ marginTop: 6, fontSize: 24, fontWeight: 900 }}>{value}</div>
      <div style={{ marginTop: 4, fontSize: 12, opacity: 0.72 }}>{hint}</div>
    </article>
  );
}

export default function LoyersPage({
  admin,
  onRevenuNetAnnuelChange,
}: {
  admin: AdminParamsData;
  onRevenuNetAnnuelChange?: (n: number) => void;
}) {
  const [unitValuesById, setUnitValuesById] = useState<UnitValuesById>(() =>
    toUnitValuesById(loadLoyersData())
  );

  const expectedUnits = useMemo(() => buildExpectedUnits(admin), [admin]);

  const loyers = useMemo<LoyersData>(
    () => ({
      unites: expectedUnits.map((expected) => {
        const values = getUnitValues(unitValuesById, expected.id);
        return {
          id: expected.id,
          immeubleId: expected.immeubleId,
          immeubleLabel: expected.immeubleLabel,
          type: expected.type,
          index: expected.index,
          numero: values.numero,
          loyerBail: values.loyerBail,
          rabaisMembre: values.rabaisMembre,
        };
      }),
    }),
    [expectedUnits, unitValuesById]
  );

  useEffect(() => {
    saveLoyersData(loyers);
  }, [loyers]);

  function updateUnit(id: string, patch: Partial<UnitValues>) {
    setUnitValuesById((prev) => {
      const current = getUnitValues(prev, id);
      return {
        ...prev,
        [id]: {
          numero: patch.numero ?? current.numero,
          loyerBail: patch.loyerBail ?? current.loyerBail,
          rabaisMembre: patch.rabaisMembre ?? current.rabaisMembre,
        },
      };
    });
  }

  const rows = useMemo<DemoRow[]>(
    () =>
      loyers.unites.map((u, idx) => {
        const loyerActuel = toNumber(u.loyerBail);
        const loyerProjete = loyerActuel * 1.025;

        return {
          id: u.id,
          numero: u.numero || `U-${idx + 1}`,
          type: u.type,
          superficie: getSuperficieByType(u.type),
          loyerActuel,
          loyerProjete,
          statut: getStatusByIndex(idx),
        };
      }),
    [loyers.unites]
  );

  const revenuBail = useMemo(
    () => loyers.unites.reduce((acc, u) => acc + toNumber(u.loyerBail), 0),
    [loyers.unites]
  );
  const totalRabais = useMemo(
    () => loyers.unites.reduce((acc, u) => acc + toNumber(u.rabaisMembre), 0),
    [loyers.unites]
  );
  const revenuNetTotal = useMemo(() => revenuBail - totalRabais, [revenuBail, totalRabais]);
  const revenuNetTotalAnnuel = useMemo(() => revenuNetTotal * 12, [revenuNetTotal]);

  useEffect(() => {
    onRevenuNetAnnuelChange?.(revenuNetTotalAnnuel);
  }, [revenuNetTotalAnnuel, onRevenuNetAnnuelChange]);

  const totalUnites = rows.length;
  const loyerMoyen = totalUnites > 0 ? revenuBail / totalUnites : 0;
  const revenusMensuelsEstimes = revenuNetTotal;
  const revenusAnnuelsEstimes = revenuNetTotalAnnuel;

  const unitesOccupees = rows.filter((row) => row.statut === "Occupé").length;
  const tauxOccupation = totalUnites > 0 ? (unitesOccupees / totalUnites) * 100 : 0;

  const observation =
    tauxOccupation >= 95
      ? "Parc très stable. Prévoir un léger ajustement annuel des loyers."
      : tauxOccupation >= 90
        ? "Situation saine. Quelques unités à suivre dans le prochain trimestre."
        : "Attention: renforcer le suivi locatif sur les unités disponibles.";

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <h2 style={{ marginTop: 0, marginBottom: 8, fontSize: 30 }}>Loyers</h2>
        <div style={{ opacity: 0.82, fontSize: 15, lineHeight: 1.4 }}>
          Vue d’ensemble des unités, des loyers actuels et des estimations qui alimentent la section Finances.
        </div>
      </section>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 12,
        }}
      >
        {kpiCard("Nombre total d’unités", String(totalUnites), "Unités actives dans le parc")}
        {kpiCard("Loyer moyen", formatCAD(loyerMoyen), "Moyenne mensuelle par unité")}
        {kpiCard("Revenus mensuels estimés", formatCAD(revenusMensuelsEstimes), "Après rabais membres")}
        {kpiCard("Revenus annuels estimés", formatCAD(revenusAnnuelsEstimes), "Projection sur 12 mois")}
      </section>

      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <h3 style={{ marginTop: 0, marginBottom: 12, fontSize: 20 }}>Tableau des unités</h3>

        {rows.length === 0 ? (
          <div style={{ opacity: 0.8 }}>
            Aucune unité n’a été générée. Allez dans « Organisation » puis « Immeubles » pour définir les types et quantités.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: 12, borderBottom: "1px solid #eee", fontSize: 14, background: "#fafafa" }}>Unité</th>
                  <th style={{ textAlign: "left", padding: 12, borderBottom: "1px solid #eee", fontSize: 14, background: "#fafafa" }}>Type</th>
                  <th style={{ textAlign: "left", padding: 12, borderBottom: "1px solid #eee", fontSize: 14, background: "#fafafa" }}>Superficie</th>
                  <th style={{ textAlign: "left", padding: 12, borderBottom: "1px solid #eee", fontSize: 14, background: "#fafafa" }}>Loyer actuel</th>
                  <th style={{ textAlign: "left", padding: 12, borderBottom: "1px solid #eee", fontSize: 14, background: "#fafafa" }}>Loyer projeté</th>
                  <th style={{ textAlign: "left", padding: 12, borderBottom: "1px solid #eee", fontSize: 14, background: "#fafafa" }}>Statut</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td style={{ padding: 12, borderBottom: "1px solid #f2f2f2" }}>
                      <input
                        value={loyers.unites.find((u) => u.id === row.id)?.numero || ""}
                        onChange={(event) => updateUnit(row.id, { numero: event.target.value })}
                        placeholder={row.numero}
                        style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd" }}
                      />
                    </td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f2f2f2" }}>{row.type}</td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f2f2f2" }}>{row.superficie}</td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f2f2f2" }}>
                      <input
                        value={loyers.unites.find((u) => u.id === row.id)?.loyerBail || ""}
                        onChange={(event) => updateUnit(row.id, { loyerBail: event.target.value })}
                        placeholder="Ex.: 950"
                        style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd" }}
                        inputMode="decimal"
                      />
                    </td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f2f2f2" }}>
                      <div style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd", background: "#f6f6f6" }}>
                        {formatCAD(row.loyerProjete)}
                      </div>
                    </td>
                    <td style={{ padding: 12, borderBottom: "1px solid #f2f2f2" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "6px 10px",
                          borderRadius: 999,
                          border: "1px solid #ddd",
                          background:
                            row.statut === "Occupé"
                              ? "rgba(20, 83, 45, 0.08)"
                              : row.statut === "À relouer"
                                ? "rgba(146, 64, 14, 0.08)"
                                : "rgba(30, 64, 175, 0.08)",
                          fontSize: 13,
                          fontWeight: 700,
                        }}
                      >
                        {row.statut}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <h3 style={{ marginTop: 0, marginBottom: 12, fontSize: 20 }}>Résumé financier</h3>
        <div style={{ display: "grid", gap: 9 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span style={{ opacity: 0.8 }}>Revenus mensuels totaux</span>
            <strong>{formatCAD(revenusMensuelsEstimes)}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span style={{ opacity: 0.8 }}>Revenus annuels estimés</span>
            <strong>{formatCAD(revenusAnnuelsEstimes)}</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span style={{ opacity: 0.8 }}>Taux d’occupation</span>
            <strong>{tauxOccupation.toFixed(1)} %</strong>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span style={{ opacity: 0.8 }}>Observation générale</span>
            <strong style={{ textAlign: "right" }}>{observation}</strong>
          </div>
        </div>
      </section>

      <section style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
        <div style={{ fontWeight: 800, marginBottom: 10 }}>Actions rapides</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link
            to="/tenant/finances?section=budget"
            style={{
              display: "inline-block",
              minHeight: 44,
              padding: "10px 14px",
              borderRadius: 12,
              border: "1px solid #d9d9d9",
              background: "white",
              color: "#111",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            Finances · Budget
          </Link>
          <Link
            to="/tenant/finances?section=projection"
            style={{
              display: "inline-block",
              minHeight: 44,
              padding: "10px 14px",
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
            to="/tenant/immeubles"
            style={{
              display: "inline-block",
              minHeight: 44,
              padding: "10px 14px",
              borderRadius: 12,
              border: "1px solid #d9d9d9",
              background: "white",
              color: "#111",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            Immeubles
          </Link>
          <Link
            to="/tenant/organisation"
            style={{
              display: "inline-block",
              minHeight: 44,
              padding: "10px 14px",
              borderRadius: 12,
              border: "1px solid #d9d9d9",
              background: "white",
              color: "#111",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            Organisation
          </Link>
        </div>
      </section>
    </div>
  );
}

