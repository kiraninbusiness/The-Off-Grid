// Spreadsheet download. Cells that start with = + - @ are prefixed so customer-typed text can never run as a formula.
export function downloadCsv(filename, head, rows) {
  const cell = (v) => {
    let t = String(v ?? "").replace(/\r?\n/g, " ").trim();
    if (/^[=+\-@\t]/.test(t)) t = "'" + t;
    return `"${t.replace(/"/g, '""')}"`;
  };
  const csv = "﻿" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
