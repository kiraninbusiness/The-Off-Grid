import React, { useEffect, useState } from "react";
import { api } from "../api";

const LABELS = { support: "Support (orders view, returns view, customer messages, Q&A)", warehouse: "Warehouse (orders view, ship and deliver orders, returns view, stock)" };

// Admin only: give an existing customer account a limited staff role.
export default function AdminStaff() {
  const [staff, setStaff] = useState([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("support");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try { const d = await api("/admin/staff"); setStaff(Array.isArray(d?.staff) ? d.staff : []); }
    catch (e) { setErr(e.message || "Could not load staff."); }
  };
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault(); setMsg(""); setErr(""); setBusy(true);
    try {
      const r = await api("/admin/staff", { method: "POST", body: JSON.stringify({ email, role }) });
      setMsg(`${r.name || r.email} is now ${r.role}. They sign in with their email and password and open the Admin page.`);
      setEmail(""); await load();
    } catch (e2) { setErr(e2.message || "Could not add staff."); }
    finally { setBusy(false); }
  };
  const remove = async (s) => {
    if (!window.confirm(`Remove staff access for ${s.name || s.email}? They become a normal customer.`)) return;
    try { await api(`/admin/staff/${s.id}`, { method: "DELETE" }); await load(); }
    catch (e) { setErr(e.message || "Could not remove."); }
  };

  return (
    <div className="admin-product-list">
      <form className="admin-form" onSubmit={add} style={{ display: "grid", gap: 10, maxWidth: 520 }}>
        <p className="muted">The person must already have an account (email and password sign-up). Staff cannot see products, coupons, refunds, analytics or other admin tools.</p>
        <label>STAFF EMAIL<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@example.com" /></label>
        <label>ROLE
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            {Object.entries(LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <button className="orange-btn" disabled={busy}>{busy ? "SAVING..." : "ADD STAFF MEMBER"}</button>
        {err && <p className="notify-me-error" role="alert">{err}</p>}
        {msg && <p className="notify-me-success" role="status">{msg}</p>}
      </form>
      {staff.length === 0 && <div className="admin-empty"><p>No staff accounts yet.</p></div>}
      {staff.map((s) => (
        <article key={s.id} className="admin-product-row" style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <div><strong>{s.name || "—"}</strong><br /><small>{s.email} · {String(s.role).toUpperCase()}</small></div>
          <button type="button" onClick={() => remove(s)}>Remove</button>
        </article>
      ))}
    </div>
  );
}
