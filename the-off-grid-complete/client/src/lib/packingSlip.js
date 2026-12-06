// Printable packing slip. The window is opened first (so pop-up blockers allow it) and filled once the order loads.
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export function openSlipWindow() {
  const w = window.open("", "_blank");
  if (w) w.document.write("<p style=\"font:14px sans-serif;padding:24px\">Loading packing slip…</p>");
  return w;
}

export function fillSlip(w, o) {
  if (!w) return false;
  const items = Array.isArray(o.items) ? o.items : [];
  const cod = String(o.payment_method || "").toLowerCase() === "cod";
  const rows = items.map((i) => `<tr><td>${esc(i.name)}</td><td>${esc(i.selected_size || "-")}</td><td>${esc(i.selected_color || "-")}</td><td class="n">${esc(i.quantity)}</td><td class="n">${money(i.price)}</td></tr>`).join("");
  const units = items.reduce((t, i) => t + Number(i.quantity || 0), 0);
  w.document.open();
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Packing slip #${esc(o.id)}</title>
<style>
body{font:13px/1.5 Helvetica,Arial,sans-serif;color:#0d0d0d;margin:32px;max-width:720px}
h1{font-size:22px;letter-spacing:.12em;margin:0 0 2px}small{color:#59626A}
.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0d0d0d;padding-bottom:12px;margin-bottom:16px}
.box{border:1px solid #bbb;border-radius:8px;padding:10px 12px;margin-bottom:14px}
.cod{border:2px solid #0d0d0d;font-weight:700;font-size:15px}
table{width:100%;border-collapse:collapse;margin-top:6px}th,td{text-align:left;padding:7px 6px;border-bottom:1px solid #ddd}th{font-size:11px;letter-spacing:.08em}
.n{text-align:right}.tot{text-align:right;font-weight:700;margin-top:10px}
@media print{body{margin:12mm}.noprint{display:none}}
</style></head><body>
<div class="top"><div><h1>THE OFF GRID</h1><small>PACKING SLIP</small></div><div style="text-align:right"><b>Order #${esc(o.id)}</b><br><small>${esc(o.created_at ? new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "")}</small></div></div>
<div class="box"><b>Ship to</b><br>${esc(o.name)}<br>${esc(o.shipping_address).replace(/\n/g, "<br>")}${o.phone ? `<br>Phone: ${esc(o.phone)}` : ""}</div>
${cod ? `<div class="box cod">CASH ON DELIVERY: COLLECT ${money(o.total)}</div>` : `<div class="box">Payment: ${esc(o.payment_method || "online")} (${esc(o.payment_status || "-")})</div>`}
<table><thead><tr><th>ITEM</th><th>SIZE</th><th>COLOUR</th><th class="n">QTY</th><th class="n">PRICE</th></tr></thead><tbody>${rows || "<tr><td colspan=5>No items found</td></tr>"}</tbody></table>
<div class="tot">${units} item${units === 1 ? "" : "s"} · Order total ${money(o.total)}</div>
<p><small>Check every item against this slip before sealing the parcel.</small></p>
<p class="noprint"><button onclick="window.print()">Print</button></p>
<script>window.onload=function(){setTimeout(function(){window.print()},300)}</script>
</body></html>`);
  w.document.close();
  return true;
}
