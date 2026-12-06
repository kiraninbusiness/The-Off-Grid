import React, { useState } from "react";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

// Last 30 days of sales as bars. Tap or hover a bar to read that day.
export default function AdminSalesChart({ daily }) {
  const [hover, setHover] = useState(null);
  const rows = Array.isArray(daily) ? daily : [];
  if (!rows.length) return null;
  const max = Math.max(1, ...rows.map((r) => Number(r.revenue) || 0));
  const total = rows.reduce((t, r) => t + (Number(r.revenue) || 0), 0);
  const orders = rows.reduce((t, r) => t + (Number(r.orders) || 0), 0);
  const best = rows.reduce((b, r) => (Number(r.revenue) > Number(b.revenue) ? r : b), rows[0]);
  const shown = hover != null ? rows[hover] : null;
  const W = 600;
  const H = 150;
  const bw = W / rows.length;
  const label = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return (
    <section className="admin-sales-chart" aria-label="Sales over the last 30 days">
      <div className="asc-head">
        <div><span>LAST 30 DAYS</span><strong>{money(total)}</strong></div>
        <div><span>ORDERS</span><strong>{orders}</strong></div>
        <div><span>BEST DAY</span><strong>{Number(best.revenue) > 0 ? `${label(best.day)} · ${money(best.revenue)}` : "-"}</strong></div>
      </div>
      <p className="asc-read" role="status">{shown ? `${label(shown.day)}: ${money(shown.revenue)} from ${shown.orders} order${shown.orders === 1 ? "" : "s"}` : "Tap a bar to see that day."}</p>
      <svg viewBox={`0 0 ${W} ${H + 18}`} width="100%" role="img" aria-label={`Sales per day, highest ${money(max)}`}>
        {rows.map((r, i) => {
          const h = Math.max(Number(r.revenue) > 0 ? 3 : 1, (Number(r.revenue) / max) * H);
          return (
            <g key={r.day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(i)}>
              <rect x={i * bw} y={0} width={bw} height={H} fill="transparent" />
              <rect x={i * bw + 2} y={H - h} width={bw - 4} height={h} rx="2" fill={hover === i ? "#0D0D0D" : Number(r.revenue) > 0 ? "#59626A" : "#D5D9DC"} />
            </g>
          );
        })}
        <text x="0" y={H + 14} fontSize="10" fill="#59626A">{label(rows[0].day)}</text>
        <text x={W} y={H + 14} fontSize="10" fill="#59626A" textAnchor="end">{label(rows[rows.length - 1].day)}</text>
      </svg>
    </section>
  );
}
