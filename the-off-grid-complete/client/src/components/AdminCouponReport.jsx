import React, { useEffect, useState } from "react";
import { api } from "../api";
import { downloadCsv } from "../lib/csv";

// Admin: which coupon codes are being used and how much they have discounted.
export default function AdminCouponReport() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api("/admin/coupon-report")
      .then((r) => setRows(Array.isArray(r) ? r : []))
      .catch((e) => { setRows([]); setErr(e.message || "Could not load the coupon report."); });
  }, []);
  if (rows === null) return <p className="muted">Loading…</p>;
  const totalUses = rows.reduce((s, r) => s + r.uses, 0);
  const totalOff = rows.reduce((s, r) => s + r.total_discount, 0);
  return (
    <div className="admin-product-list">
      <div className="admin-form" style={{ display: "grid", gap: 8 }}>
        <p className="muted">Orders that used a coupon (cancelled orders left out). {totalUses} uses, ₹{totalOff.toLocaleString("en-IN")} given as discount.</p>
        {err && <p className="notify-me-error" role="alert">{err}</p>}
        {rows.length > 0 && (
          <button type="button" className="admin-slip-btn" onClick={() => downloadCsv("coupon-report.csv", ["Code", "Uses", "Total discount", "Order value", "Last used"], rows.map((r) => [r.code, r.uses, r.total_discount, r.order_value, r.last_used ? new Date(r.last_used).toLocaleDateString("en-IN") : ""]))}>DOWNLOAD CSV</button>
        )}
      </div>
      {rows.length === 0 && !err && <p className="muted">No coupon has been used yet.</p>}
      {rows.map((r) => (
        <article key={r.code} className="admin-product-card">
          <div>
            <strong>{r.code}</strong>
            <p className="muted" style={{ margin: "4px 0" }}>{r.uses} {r.uses === 1 ? "use" : "uses"} · ₹{r.total_discount.toLocaleString("en-IN")} discounted · ₹{r.order_value.toLocaleString("en-IN")} order value</p>
            <small>Last used {r.last_used ? new Date(r.last_used).toLocaleDateString("en-IN") : "—"}</small>
          </div>
        </article>
      ))}
    </div>
  );
}
