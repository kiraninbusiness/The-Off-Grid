import React, { useCallback, useEffect, useState } from "react";
import { api } from "../api";

const PERMS = { support: ["orders", "returns", "messages", "qa"], warehouse: ["orders", "returns"] };
const NEXT = { pending: ["processing"], processing: ["shipped"], shipped: ["out_for_delivery", "delivered"], out_for_delivery: ["delivered"] };
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const when = (d) => (d ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");

// Inline answer box for one customer question (posts as "THE OFF GRID").
function AnswerBox({ id, onDone }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const send = async (e) => {
    e.preventDefault();
    if (text.trim().length < 3 || busy) return;
    setBusy(true); setErr("");
    try {
      await api(`/qa/questions/${id}/answers`, { method: "POST", body: JSON.stringify({ body: text.trim() }) });
      setText(""); onDone();
    } catch (e2) { setErr(e2.message || "Could not post the answer."); }
    setBusy(false);
  };
  return (
    <form onSubmit={send} style={{ display: "grid", gap: 6, marginTop: 8 }}>
      <textarea rows={3} maxLength={800} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your answer. The customer is notified and it shows on the product page as THE OFF GRID." aria-label="Your answer" />
      <small className="muted">{text.length}/800</small>
      {err && <p className="notify-me-error" role="alert">{err}</p>}
      <button type="submit" className="outline-btn" disabled={busy || text.trim().length < 3}>{busy ? "POSTING…" : "POST ANSWER"}</button>
    </form>
  );
}

// Limited desk for support and warehouse staff. Admins use the full Admin page.
export default function StaffDesk({ user }) {
  const tabs = PERMS[user.role] || [];
  const [tab, setTab] = useState(tabs[0]);
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const canShip = user.role === "warehouse";

  const load = useCallback(async () => {
    setLoading(true); setErr("");
    try {
      const path = { orders: "/orders", returns: "/returns", messages: "/contact", qa: "/qa/admin/inbox" }[tab];
      const d = await api(path);
      setRows(Array.isArray(d) ? d : []);
    } catch (e) { setRows([]); setErr(e.message || "Could not load."); }
    finally { setLoading(false); }
  }, [tab]);
  useEffect(() => { load(); }, [load]);

  const move = async (order, status) => {
    const body = { status };
    if (status === "shipped") {
      const courier = window.prompt("Courier name (e.g. Delhivery):", order.courier || "");
      if (courier === null) return;
      const awb = window.prompt("Tracking number (AWB):", order.awb || "");
      if (awb === null) return;
      if (courier.trim()) body.courier = courier.trim();
      if (awb.trim()) body.awb = awb.trim();
    }
    try { await api(`/orders/${order.id}/status`, { method: "PATCH", body: JSON.stringify(body) }); await load(); }
    catch (e) { window.alert(e.message || "Could not update the order."); }
  };
  const resolve = async (m) => {
    try { await api(`/contact/${m.id}`, { method: "PATCH", body: JSON.stringify({ resolved: !m.resolved }) }); await load(); }
    catch (e) { window.alert(e.message || "Could not update."); }
  };

  const needle = q.trim().toLowerCase();
  const shown = rows.filter((r) => !needle || JSON.stringify(r).toLowerCase().includes(needle));

  return (
    <main className="page staff-desk">
      <p className="eyebrow">THE OFF GRID · STAFF DESK</p>
      <h1>{user.role === "warehouse" ? "Warehouse" : "Support"}</h1>
      <div className="admin-tabs" role="tablist">
        {tabs.map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>{t === "qa" ? "Q&A" : t.toUpperCase()}</button>)}
      </div>
      <input className="staff-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, email, order number…" aria-label="Search" />
      {err && <p className="notify-me-error" role="alert">{err}</p>}
      {loading && <p className="muted">Loading…</p>}
      {!loading && !shown.length && !err && <p className="muted">Nothing here.</p>}
      <div className="staff-list">
        {tab === "orders" && shown.map((o) => (
          <article key={o.id} className="staff-card">
            <strong>OG{String(o.id).padStart(6, "0")}</strong> · {String(o.status).toUpperCase()} · {inr(o.total)} · {String(o.payment_method || "").toUpperCase()} {o.payment_status ? `(${o.payment_status})` : ""}
            <small>{o.name} · {o.email} · {when(o.created_at)}</small>
            <small>{[o.shipping_name, o.shipping_address, o.shipping_city, o.shipping_pincode].filter(Boolean).join(", ")}</small>
            {o.awb && <small>{o.courier || "Courier"}: {o.awb}</small>}
            {canShip && (NEXT[o.status] || []).map((s) => <button key={s} type="button" className="outline-btn" onClick={() => move(o, s)}>MARK {s.replace(/_/g, " ").toUpperCase()}</button>)}
          </article>
        ))}
        {tab === "returns" && shown.map((r) => (
          <article key={r.id} className="staff-card">
            <strong>RETURN #{r.id}</strong> · {String(r.status).toUpperCase()} · order OG{String(r.order_id).padStart(6, "0")}
            <small>{r.customer_name} · {r.customer_email} · {when(r.created_at)}</small>
            {r.reason && <small>Reason: {r.reason}</small>}
          </article>
        ))}
        {tab === "messages" && shown.map((m) => (
          <article key={m.id} className="staff-card">
            <strong>{m.name}</strong> · {m.email} {m.resolved ? "· RESOLVED" : ""}
            <small>{when(m.created_at)}</small><p>{m.message}</p>
            <button type="button" className="outline-btn" onClick={() => resolve(m)}>{m.resolved ? "REOPEN" : "MARK RESOLVED"}</button>
          </article>
        ))}
        {tab === "qa" && shown.map((x) => (
          <article key={x.id} className="staff-card">
            <strong>{x.product_name}</strong> {x.staff_answered ? "· ANSWERED BY TEAM" : "· NEEDS AN ANSWER"}
            <p>{x.question}</p><small>{x.asker} · {when(x.created_at)}</small>
            <AnswerBox id={x.id} onDone={() => setRows((cur) => cur.map((r) => (r.id === x.id ? { ...r, staff_answered: true, answer_count: (r.answer_count || 0) + 1 } : r)))} />
            <a href={`/product/${x.product_id}`} target="_blank" rel="noreferrer">View on the product page</a>
          </article>
        ))}
      </div>
      <p className="muted">You can do only what your role allows. Ask an admin for anything else.</p>
    </main>
  );
}
