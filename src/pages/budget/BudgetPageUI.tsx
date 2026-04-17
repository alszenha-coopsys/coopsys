import React from "react";
import { formatCAD } from "../../core/coopsys";

export function Pill({ value }: { value: number }) {
  const ok = value >= 0;
  return (
    <span
      style={{
        display: "inline-block",
        padding: "8px 10px",
        borderRadius: 999,
        border: "1px solid #ddd",
        background: ok ? "rgba(0, 128, 0, 0.06)" : "rgba(255, 0, 0, 0.06)",
        fontWeight: 800,
        whiteSpace: "nowrap",
      }}
    >
      {formatCAD(value)}
    </span>
  );
}

export function Section({
  title,
  right,
  children,
}: {
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div style={{ border: "1px solid #e8e8e8", borderRadius: 16, padding: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
        <div style={{ fontWeight: 800, fontSize: 18 }}>{title}</div>
        {right}
      </div>
      <div style={{ marginTop: 12 }}>{children}</div>
    </div>
  );
}
