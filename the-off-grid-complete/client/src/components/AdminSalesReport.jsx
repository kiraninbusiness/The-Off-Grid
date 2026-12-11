import React, { useEffect, useState } from "react";
import { api } from "../api";
import { downloadCsv } from "../lib/csv";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

// Admin: what sold, by category and by product, and what is sitting unsold.
export default function AdminSalesReport() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    setData(null);
    api(`/admin/sales-report?days=${days}`)
      .then((r) => { setData(r); setErr(""); })
      .catch((e) => { setData({ categories: [], products: [], slow_movers: [], totals: { units: 0, revenue: 0 } }); setErr(e.message || "Could not load the report."); });
  }, [days]);
  if (!data) return <p className="muted">Loading…</p>;
  const maxCat = Math.max(1, ...data.categories.map((c) => c.revenue));
  return (
    <div className="admin-product-list">
      <div className="admin-form" style={{ display: "grid", gap: 10 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Report period">
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last 12 months</option>
          </select>
          {data.products.length > 0 && (
            <button type="button" className="admin-slip-btn" onClick={() => downloadCsv(`sales-report-${days}d.csv`, ["Product", "Category", "Units sold", "Revenue", "In stock", "Last sold"], data.products.map((p) => [p.name, p.category || "", p.units, p.revenue, p.stock, p.last_sold ? new Date(p.last_sold).toLocaleDateString("en-IN") : ""]))}>DOWNLOAD CSV</button>
          )}
        </div>
        <p className="muted">{data.totals.units} units sold · {money(data.totals.revenue)} in item sales (before coupons and other order discounts; cancelled orders left out).</p>
        {err && <p className="notify-me-error" role="alert">{err}</p>}
      </div>

      <h4 style={{ margin: "8px 0 0" }}>BY CATEGORY</h4>
      {data.categories.map((c) => (
        <article key={c.category} className="admin-product-card">
          <div style={{ width: "100%" }}>
            <div className="admin-product-title"><strong>{c.category}</strong><span>{money(c.revenue)} · {c.units} units</span></div>
            <div className="sales-bar" aria-hidden="true"><i style={{ width: `${Math.max(2, (c.revenue / maxCat) * 100)}%` }} /></div>
          </div>
        </article>
      ))}

      <h4 style={{ margin: "14px 0 0" }}>BEST SELLERS</h4>
      {!data.products.length && !err && <p className="muted">Nothing sold in this period.</p>}
      {data.products.slice(0, 20).map((p, i) => (
        <article key={p.id} className="admin-product-card">
          <div>
            <div className="admin-product-title"><strong>{i + 1}. {p.name}</strong><span>{money(p.revenue)}</span></div>
            <p className="muted" style={{ margin: "4px 0 0" }}>{p.units} sold · {p.stock} in stock · {p.category || "Uncategorised"}</p>
          </div>
        </article>
      ))}

      <h4 style={{ margin: "14px 0 0" }}>IN STOCK BUT NOT SELLING</h4>
      {!data.slow_movers.length && <p className="muted">Everything in stock sold at least once in this period.</p>}
      {data.slow_movers.map((p) => (
        <article key={p.id} className="admin-product-card">
          <div>
            <div className="admin-product-title"><strong>{p.name}</strong><span>{p.stock} in stock</span></div>
            <p className="muted" style={{ margin: "4px 0 0" }}>No sales in the last {days} days · {p.category || "Uncategorised"}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
