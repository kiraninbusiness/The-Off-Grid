import React, { useMemo } from "react";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`; };
const DONE = ["delivered", "cancelled", "shipped", "out_for_delivery", "returned", "refunded"];

// Admin home strip: what happened today, what needs shipping, what is running out.
export default function AdminToday({ summary = null, orders = [], products = [] }) {
  const d = useMemo(() => {
    if (summary && Array.isArray(summary.days) && summary.days.length === 7) {
      const days = summary.days.map((x) => ({ label: new Date(`${String(x.day).slice(0, 10)}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short" }), revenue: Number(x.revenue || 0) }));
      const t = summary.days[6];
      const y = summary.days[5];
      const low = products.filter((p) => Number(p.stock || 0) <= 2).sort((a, b) => Number(a.stock || 0) - Number(b.stock || 0));
      return {
        todayCount: Number(t.orders || 0), todayRev: Number(t.revenue || 0), yestRev: Number(y.revenue || 0), yestCount: Number(y.orders || 0),
        toShip: summary.to_ship || [], toShipCount: Number(summary.to_ship_count || 0), low, days,
        recent: summary.recent || [], weekRev: days.reduce((a, x) => a + x.revenue, 0)
      };
    }
    const live = orders.filter((o) => o.status !== "cancelled");
    const now = new Date();
    const keys = [];
    for (let i = 6; i >= 0; i -= 1) { const x = new Date(now); x.setDate(now.getDate() - i); keys.push(dayKey(x)); }
    const perDay = keys.map((k) => live.filter((o) => o.created_at && dayKey(o.created_at) === k));
    const today = perDay[6];
    const yest = perDay[5];
    const sum = (a) => a.reduce((t, o) => t + Number(o.total || 0), 0);
    const toShip = orders.filter((o) => !DONE.includes(String(o.status || "pending")));
    const low = products.filter((p) => Number(p.stock || 0) <= 2).sort((a, b) => Number(a.stock || 0) - Number(b.stock || 0));
    const days = perDay.map((a, i) => ({ label: new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i)).toLocaleDateString("en-IN", { weekday: "short" }), revenue: sum(a) }));
    const recent = [...orders].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)).slice(0, 5);
    return { toShipCount: toShip.length, todayCount: today.length, todayRev: sum(today), yestRev: sum(yest), yestCount: yest.length, toShip, low, days, recent, weekRev: sum(perDay.flat()) };
  }, [summary, orders, products]);

  const max = Math.max(1, ...d.days.map((x) => x.revenue));
  const delta = d.yestRev > 0 ? Math.round(((d.todayRev - d.yestRev) / d.yestRev) * 100) : null;

  return (
    <section className="admin-today" aria-label="Today">
      <div className="admin-today-grid">
        <div className="admin-today-hero">
          <span>TODAY</span>
          <strong>{money(d.todayRev)}</strong>
          <small>{d.todayCount} order{d.todayCount === 1 ? "" : "s"}{delta !== null ? ` · ${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)}% vs yesterday` : d.yestCount ? "" : " · nothing yesterday to compare"}</small>
          <div className="admin-today-bars" role="img" aria-label={`Revenue for the last 7 days, ${money(d.weekRev)} in total`}>
            {d.days.map((x, i) => (
              <div key={i} title={`${x.label}: ${money(x.revenue)}`}>
                <i style={{ height: `${Math.max(4, (x.revenue / max) * 100)}%` }} className={i === 6 ? "now" : ""} />
                <em>{x.label}</em>
              </div>
            ))}
          </div>
          <small>Last 7 days: {money(d.weekRev)}</small>
        </div>

        <div className="admin-today-card">
          <h4>TO PACK & SHIP <b>{d.toShipCount}</b></h4>
          {d.toShipCount === 0 && <p className="muted">All caught up.</p>}
          {d.toShip.slice(0, 6).map((o) => (
            <p key={o.id}><span>OG{String(o.id).padStart(6, "0")} · {o.name || "Customer"}</span><b>{money(o.total)}</b></p>
          ))}
          {d.toShipCount > 6 && <small>+ {d.toShipCount - 6} more in Orders below</small>}
        </div>

        <div className="admin-today-card">
          <h4>RUNNING LOW <b>{d.low.length}</b></h4>
          {d.low.length === 0 && <p className="muted">Stock looks healthy.</p>}
          {d.low.slice(0, 6).map((p) => (
            <p key={p.id}><span>{p.name}</span><b className={Number(p.stock || 0) === 0 ? "out" : ""}>{Number(p.stock || 0) === 0 ? "SOLD OUT" : `${p.stock} left`}</b></p>
          ))}
          {d.low.length > 6 && <small>+ {d.low.length - 6} more in Products below</small>}
        </div>

        <div className="admin-today-card">
          <h4>LATEST ORDERS</h4>
          {d.recent.length === 0 && <p className="muted">No orders yet.</p>}
          {d.recent.map((o) => (
            <p key={o.id}><span>OG{String(o.id).padStart(6, "0")} · {String(o.status || "pending").replace(/_/g, " ")}</span><b>{money(o.total)}</b></p>
          ))}
        </div>
      </div>
    </section>
  );
}
