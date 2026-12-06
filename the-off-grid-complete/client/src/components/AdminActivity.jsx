import React, { useEffect, useState } from "react";
import { api } from "../api";

const short = (v) => {
  if (v == null || v === "") return "";
  const t = typeof v === "string" ? v : JSON.stringify(v);
  return t.length > 140 ? t.slice(0, 140) + "…" : t;
};

// Admin: who changed what, newest first (price, stock, status and similar).
export default function AdminActivity() {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const load = () => api("/admin/audit-log").then((r) => { setRows(Array.isArray(r) ? r : []); setErr(""); }).catch((e) => { setRows([]); setErr(e.message || "Could not load the activity log."); });
  useEffect(() => { load(); }, []);
  if (rows === null) return <p className="muted">Loading…</p>;
  const needle = q.trim().toLowerCase();
  const shown = needle ? rows.filter((r) => `${r.admin_email} ${r.action} ${r.entity} ${r.entity_id}`.toLowerCase().includes(needle)) : rows;
  return (
    <div className="admin-product-list">
      <div className="admin-form" style={{ display: "grid", gap: 10 }}>
        <p className="muted">The last 200 admin changes: price edits, stock moves, order updates and more.</p>
        <input type="search" placeholder="Search by person, action or item…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search activity" />
        {err && <p className="notify-me-error" role="alert">{err}</p>}
      </div>
      {shown.length === 0 && !err && <p className="muted">Nothing recorded yet.</p>}
      {shown.map((r) => (
        <article key={r.id} className="admin-product-card">
          <div>
            <strong>{String(r.action || "").replace(/_/g, " ").toUpperCase()}</strong>
            <small> · {r.entity}{r.entity_id ? ` #${r.entity_id}` : ""}</small>
            <p className="muted" style={{ margin: "4px 0" }}>{r.admin_email || "unknown"} · {r.created_at ? new Date(r.created_at).toLocaleString("en-IN") : ""}</p>
            {(r.old_value != null || r.new_value != null) && (
              <p style={{ margin: 0, fontSize: 12, wordBreak: "break-word" }}>
                {r.old_value != null && <span>Before: {short(r.old_value)}<br /></span>}
                {r.new_value != null && <span>After: {short(r.new_value)}</span>}
              </p>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
