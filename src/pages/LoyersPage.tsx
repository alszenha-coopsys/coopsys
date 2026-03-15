// src/pages/LoyersPage.tsx
import React, { useEffect, useMemo, useState } from "react";

import { buildExpectedUnits, formatCAD, toNumber } from "../core/coopsys";
import type { AdminParamsData, LoyerUnite, LoyersData } from "../core/coopsys";
import { loadLoyersData, saveLoyersData } from "../services/loyers/loyersService";

type UnitValues = Pick<LoyerUnite, "numero" | "loyerBail" | "rabaisMembre">;
type UnitValuesById = Record<string, UnitValues>;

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

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
      <h2 style={{ marginTop: 0 }}>{title}</h2>
      {children}
    </section>
  );
}

function CardValue({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ border: "1px solid #eee", borderRadius: 14, padding: 12 }}>
      <div style={{ fontSize: 13, opacity: 0.8 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 800 }}>{value}</div>
    </div>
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

  const grouped = useMemo(() => {
    const map = new Map<string, LoyerUnite[]>();
    loyers.unites.forEach((u) => {
      const k = `${u.immeubleLabel} — ${u.type}`;
      const arr = map.get(k) || [];
      arr.push(u);
      map.set(k, arr);
    });
    return Array.from(map.entries());
  }, [loyers.unites]);

  const revenuBail = useMemo(() => loyers.unites.reduce((acc, u) => acc + toNumber(u.loyerBail), 0), [loyers.unites]);
  const totalRabais = useMemo(() => loyers.unites.reduce((acc, u) => acc + toNumber(u.rabaisMembre), 0), [loyers.unites]);
  const revenuNetTotal = useMemo(() => revenuBail - totalRabais, [revenuBail, totalRabais]);

  const revenuBailAnnuel = useMemo(() => revenuBail * 12, [revenuBail]);
  const totalRabaisAnnuel = useMemo(() => totalRabais * 12, [totalRabais]);
  const revenuNetTotalAnnuel = useMemo(() => revenuNetTotal * 12, [revenuNetTotal]);

  useEffect(() => {
    onRevenuNetAnnuelChange?.(revenuNetTotalAnnuel);
  }, [revenuNetTotalAnnuel, onRevenuNetAnnuelChange]);

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ border: "1px solid #eee", borderRadius: 14, padding: 12 }}>
        <div style={{ fontWeight: 700 }}>Loyers</div>
        <div style={{ fontSize: 13, opacity: 0.8 }}>
          La liste est générée automatiquement selon les types et quantités définis dans « Immeubles ».
        </div>
      </div>

      {loyers.unites.length === 0 ? (
        <div style={{ opacity: 0.8 }}>
          Aucune unité générée. Retourne dans « Administration » → « Immeubles » et ajoute des quantités.
        </div>
      ) : null}

      {grouped.map(([groupKey, units]) => (
        <Section key={groupKey} title={groupKey}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Unité</th>
                  <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Numéro</th>
                  <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Loyer (bail)</th>
                  <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Rabais membre</th>
                  <th style={{ textAlign: "left", padding: 10, borderBottom: "1px solid #eee" }}>Loyer (net)</th>
                </tr>
              </thead>

              <tbody>
                {units.map((u, idx) => {
                  const net = toNumber(u.loyerBail) - toNumber(u.rabaisMembre);

                  return (
                    <tr key={u.id}>
                      <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>{idx + 1}</td>

                      <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>
                        <input
                          value={u.numero}
                          onChange={(e) => updateUnit(u.id, { numero: e.target.value })}
                          placeholder="Ex.: 201"
                          style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd" }}
                        />
                      </td>

                      <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>
                        <input
                          value={u.loyerBail}
                          onChange={(e) => updateUnit(u.id, { loyerBail: e.target.value })}
                          placeholder="Ex.: 950"
                          style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd" }}
                        />
                      </td>

                      <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>
                        <input
                          value={u.rabaisMembre}
                          onChange={(e) => updateUnit(u.id, { rabaisMembre: e.target.value })}
                          placeholder="Ex.: 25"
                          style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd" }}
                        />
                      </td>

                      <td style={{ padding: 10, borderBottom: "1px solid #f2f2f2" }}>
                        <div style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd", background: "#f6f6f6" }}>
                          {formatCAD(net)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      ))}

      <div style={{ border: "1px solid #eee", borderRadius: 14, padding: 12 }}>
        <div style={{ fontWeight: 700, marginBottom: 10 }}>Résumé</div>

        <div style={{ fontWeight: 700, marginBottom: 8 }}>Mensuel</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 14 }}>
          <CardValue label="Revenu Bail" value={formatCAD(revenuBail)} />
          <CardValue label="Total rabais membre" value={formatCAD(totalRabais)} />
          <CardValue label="Total revenu net" value={formatCAD(revenuNetTotal)} />
        </div>

        <div style={{ fontWeight: 700, marginBottom: 8 }}>Annuel</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
          <CardValue label="Revenu Bail" value={formatCAD(revenuBailAnnuel)} />
          <CardValue label="Total rabais membre" value={formatCAD(totalRabaisAnnuel)} />
          <CardValue label="Total revenu net" value={formatCAD(revenuNetTotalAnnuel)} />
        </div>
      </div>
    </div>
  );
}
