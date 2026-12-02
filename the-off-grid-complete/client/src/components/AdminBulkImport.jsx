import React, { useState } from "react";
import { api } from "../api";

// Admin: add many products at once from a spreadsheet saved as CSV.
// Step 1 "CHECK" validates every row without saving; step 2 "IMPORT" saves (all or nothing).
const COLUMNS = ["name", "category", "size", "price", "image", "description", "gender", "condition", "old_price", "stock", "color", "fit", "material", "care_instructions"];
const SAMPLE = ["Oversized Black Tee", "T-Shirts", "S/M/L/XL", "1499", "https://example.com/tee.jpg", "Heavyweight cotton tee", "Unisex", "New Arrival", "1999", "40", "Black", "Oversized", "100% cotton", "Machine wash cold"];

// Small CSV reader: handles quoted cells, commas and line breaks inside quotes, and "" escapes.
function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  const src = String(text || "").replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

function toObjects(text) {
  const grid = parseCsv(text);
  if (grid.length < 2) return [];
  const head = grid[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  return grid.slice(1).map((cells) => Object.fromEntries(head.map((h, i) => [h, (cells[i] ?? "").trim()]).filter(([h]) => COLUMNS.includes(h))));
}

const csvCell = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export default function AdminBulkImport() {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const downloadTemplate = () => {
    const csv = [COLUMNS.join(","), SAMPLE.map(csvCell).join(",")].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "the-off-grid-products-template.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => { setText(String(reader.result || "")); setResult(null); setMsg(""); };
    reader.readAsText(f);
  };

  async function run(dryRun) {
    const rows = toObjects(text);
    if (!rows.length) return setMsg("Add a CSV with a header row and at least one product.");
    setBusy(true); setMsg("");
    try {
      const r = await api("/products/bulk", { method: "POST", body: JSON.stringify({ rows, dryRun }) });
      setResult(r); setMsg(r.message || "");
      if (!dryRun && r.imported) setText("");
    } catch (e) {
      setResult(e?.data?.results ? e.data : null);
      setMsg(e?.message || "Import failed");
    } finally { setBusy(false); }
  }

  const ok = result?.results?.filter((x) => x.status === "ok").length || 0;
  const bad = result?.results?.filter((x) => x.status === "error").length || 0;
  const skipped = result?.results?.filter((x) => x.status === "skipped").length || 0;

  return (
    <section className="admin-card">
      <h3>IMPORT PRODUCTS FROM CSV</h3>
      <p className="muted">Required columns: name, category, size, price, image (a link). Optional: {COLUMNS.slice(5).join(", ")}. Up to 200 products at a time; products already in your catalogue are skipped.</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "10px 0" }}>
        <button type="button" onClick={downloadTemplate}>DOWNLOAD TEMPLATE</button>
        <input type="file" accept=".csv,text/csv" onChange={onFile} aria-label="Choose CSV file" />
      </div>
      <textarea rows={8} value={text} onChange={(e) => { setText(e.target.value); setResult(null); }} placeholder="…or paste CSV here (first line = column names)" style={{ width: "100%" }} />
      <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
        <button type="button" disabled={busy || !text.trim()} onClick={() => run(true)}>{busy ? "WORKING..." : "CHECK"}</button>
        <button type="button" disabled={busy || !text.trim()} onClick={() => run(false)}>IMPORT</button>
      </div>
      {msg && <p role="status" style={{ marginTop: 10 }}>{msg}</p>}
      {result?.results && (
        <>
          <p className="muted">{ok} ready · {skipped} skipped · {bad} with errors</p>
          <table className="admin-table" style={{ width: "100%" }}>
            <thead><tr><th>ROW</th><th>PRODUCT</th><th>STATUS</th><th>NOTES</th></tr></thead>
            <tbody>{result.results.map((x) => <tr key={x.row}><td>{x.row}</td><td>{x.name || "—"}</td><td>{x.status.toUpperCase()}</td><td>{x.errors.join("; ")}</td></tr>)}</tbody>
          </table>
        </>
      )}
    </section>
  );
}
