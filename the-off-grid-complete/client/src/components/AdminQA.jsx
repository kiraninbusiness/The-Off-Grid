import React, { useEffect, useState } from "react";
import { api } from "../api";

// Admin: product questions from the app. Unanswered ones come first; a reply is shown to customers as
// "THE OFF GRID" and notifies the person who asked.
export default function AdminQA() {
  const [rows, setRows] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(0);

  const load = () =>
    api("/qa/admin/inbox")
      .then((r) => { setRows(Array.isArray(r) ? r : []); setMsg(""); })
      .catch((e) => { setRows([]); setMsg(e.message || "Could not load questions"); });
  useEffect(() => { load(); }, []);

  async function reply(q) {
    const body = (drafts[q.id] || "").trim();
    if (body.length < 3) return setMsg("Write an answer first.");
    setBusy(q.id); setMsg("");
    try {
      await api(`/qa/questions/${q.id}/answers`, { method: "POST", body: JSON.stringify({ body }) });
      setDrafts((d) => ({ ...d, [q.id]: "" }));
      await load();
    } catch (e) { setMsg(e.message); } finally { setBusy(0); }
  }
  async function hide(q) {
    if (!window.confirm("Hide this question from customers?")) return;
    try { await api(`/qa/admin/questions/${q.id}`, { method: "PATCH", body: JSON.stringify({ status: "hidden" }) }); await load(); }
    catch (e) { setMsg(e.message); }
  }

  const waiting = (rows || []).filter((r) => !r.staff_answered).length;
  return (
    <div className="admin-form-panel">
      <h3>PRODUCT QUESTIONS {rows && <small>· {waiting} waiting for an answer</small>}</h3>
      {msg && <p className="muted">{msg}</p>}
      {rows === null && <p className="muted">Loading…</p>}
      {rows && !rows.length && !msg && <p className="muted">No questions yet.</p>}
      <div className="admin-product-list">
        {(rows || []).map((q) => (
          <article key={q.id} className="admin-product-row" style={{ display: "block" }}>
            <small>{q.product_name} · asked by {q.asker} · {new Date(q.created_at).toLocaleDateString("en-IN")} · {q.staff_answered ? "answered" : "WAITING"} ({q.answer_count} answer{q.answer_count === 1 ? "" : "s"})</small>
            <p><strong>{q.question}</strong></p>
            <textarea rows={2} style={{ width: "100%" }} placeholder="Write the store's answer…" maxLength={800}
              value={drafts[q.id] || ""} onChange={(e) => setDrafts((d) => ({ ...d, [q.id]: e.target.value }))} />
            <div className="admin-product-actions">
              <button type="button" disabled={busy === q.id} onClick={() => reply(q)}>{busy === q.id ? "Sending…" : "Send answer"}</button>
              <button type="button" className="delete" onClick={() => hide(q)}>Hide question</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
