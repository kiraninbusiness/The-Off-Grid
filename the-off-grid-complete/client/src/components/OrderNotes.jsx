import React, { useState } from "react";
import { api } from "../api";

// Staff-only notes on one order. Customers never see these.
export default function OrderNotes({ orderId }) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function load() {
    try {
      const r = await api(`/orders/${orderId}/notes`);
      setNotes(Array.isArray(r) ? r : []);
      setErr("");
    } catch (e) {
      setNotes([]);
      setErr(e.message || "Could not load notes.");
    }
  }
  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && notes === null) load();
  }
  async function add(e) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const n = await api(`/orders/${orderId}/notes`, { method: "POST", body: JSON.stringify({ body: text.trim() }) });
      setNotes((cur) => [n, ...(cur || [])]);
      setText("");
      setErr("");
    } catch (e2) {
      setErr(e2.message || "Could not save the note.");
    }
    setBusy(false);
  }
  return (
    <div className="order-notes">
      <button type="button" className="admin-slip-btn" onClick={toggle}>{open ? "HIDE NOTES" : `NOTES${notes && notes.length ? ` (${notes.length})` : ""}`}</button>
      {open && (
        <div className="order-notes-box">
          <p className="muted" style={{ margin: 0, fontSize: 12 }}>Internal only. The customer cannot see these.</p>
          <form onSubmit={add} style={{ display: "grid", gap: 6 }}>
            <textarea rows={2} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Customer called, wants delivery after 6pm" aria-label="New internal note" />
            <button type="submit" disabled={busy || !text.trim()}>{busy ? "Saving…" : "Add note"}</button>
          </form>
          {err && <p className="notify-me-error" role="alert">{err}</p>}
          {(notes || []).map((n) => (
            <p key={n.id} className="order-note-row">{n.body}<small>{n.author_email || "staff"} · {new Date(n.created_at).toLocaleString("en-IN")}</small></p>
          ))}
        </div>
      )}
    </div>
  );
}
