import { code128Svg } from "./code128";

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
  const ref = `OG${String(o.id).padStart(6, "0")}`;
  const units = items.reduce((t, i) => t + Number(i.quantity || 0), 0);
  const subtotal = items.reduce((t, i) => t + Number(i.price || 0) * Number(i.quantity || 0), 0);
  const date = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "-");
  const rows = items.map((i, n) => `<tr><td class="c">${n + 1}</td><td><b>${esc(i.name)}</b>${i.product_id ? `<br><small>Product ID ${esc(i.product_id)}</small>` : ""}</td><td class="c">${esc(i.selected_size || "-")}</td><td class="c">${esc(i.selected_color || "-")}</td><td class="n">${esc(i.quantity)}</td><td class="n">${money(i.price)}</td><td class="n">${money(Number(i.price || 0) * Number(i.quantity || 0))}</td><td class="c tick">&#9744;</td></tr>`).join("");
  const line = (label, amount, neg) => (Number(amount) > 0 ? `<tr><td>${label}</td><td class="n">${neg ? "-" : ""}${money(amount)}</td></tr>` : "");
  const shown = subtotal - Number(o.total || 0);
  const known = Number(o.coupon_discount || 0) + Number(o.discount || 0) + Number(o.gift_card_discount || 0) + Number(o.combo_discount || 0) + Number(o.points_redeemed || 0);
  const delivery = Math.max(0, Number(o.total || 0) - subtotal + known - Number(o.packaging_fee || 0));
  const place = [o.shipping_city, o.shipping_state].filter(Boolean).join(", ");
  w.document.open();
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Packing slip ${esc(ref)}</title>
<style>
*{box-sizing:border-box}
body{font:12.5px/1.45 Helvetica,Arial,sans-serif;color:#0d0d0d;margin:0;padding:28px;max-width:800px}
small{color:#59626A;font-size:10.5px}
.top{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;border-bottom:3px solid #0d0d0d;padding-bottom:14px}
.brand h1{font-size:26px;letter-spacing:.16em;margin:0}.brand p{margin:3px 0 0;font-size:10px;letter-spacing:.2em;color:#59626A}
.courier-bc svg{display:block}.bc{text-align:right}.bc svg{display:block;margin-left:auto}.bc b{font:700 13px/1.6 "Courier New",monospace;letter-spacing:.14em}
.meta{display:grid;grid-template-columns:repeat(4,1fr);gap:0;border:1px solid #0d0d0d;margin:14px 0}
.meta div{padding:8px 10px;border-right:1px solid #0d0d0d}.meta div:last-child{border-right:0}
.meta span{display:block;font-size:9px;letter-spacing:.14em;color:#59626A;margin-bottom:2px}.meta b{font-size:13px}
.two{display:grid;grid-template-columns:1.4fr 1fr;gap:14px;margin-bottom:14px}
.box{border:1px solid #0d0d0d;padding:10px 12px}.box h3{margin:0 0 6px;font-size:9px;letter-spacing:.16em;color:#59626A}
.ship{font-size:15px;line-height:1.4}.ship b{font-size:16px}
.cod{border:3px solid #0d0d0d;padding:10px 14px;text-align:center;font-size:18px;font-weight:800;letter-spacing:.04em;margin-bottom:14px}
.cod small{display:block;font-weight:400;letter-spacing:0;color:#0d0d0d}
table{width:100%;border-collapse:collapse}
.items th{background:#0d0d0d;color:#fff;font-size:9px;letter-spacing:.12em;text-align:left;padding:7px 6px}
.items td{border-bottom:1px solid #cfd4d8;padding:8px 6px;vertical-align:top}
.n{text-align:right;white-space:nowrap}.c{text-align:center}.tick{font-size:18px}
.sum{width:46%;margin:12px 0 0 auto}.sum td{padding:3px 6px}.sum .grand td{border-top:2px solid #0d0d0d;font-size:15px;font-weight:800;padding-top:7px}
.gift{border:1px dashed #0d0d0d;padding:9px 12px;margin:12px 0}
.foot{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:18px;border-top:1px solid #0d0d0d;padding-top:10px}
.sign{margin-top:18px;border-top:1px solid #0d0d0d;width:70%;padding-top:3px;font-size:10px;color:#59626A}
.cut{margin-top:18px;border-top:2px dashed #888;padding-top:8px;font-size:10px;color:#59626A;text-align:center;letter-spacing:.1em}
@media print{body{padding:0}.noprint{display:none}@page{margin:10mm}}
</style></head><body>
<div class="top">
  <div class="brand"><h1>THE OFF GRID</h1><p>PACKING SLIP</p></div>
  <div class="bc">${code128Svg(ref, { height: 52, bar: 1.7 })}<b>${esc(ref)}</b></div>
</div>
<div class="meta">
  <div><span>ORDER DATE</span><b>${esc(date(o.created_at))}</b></div>
  <div><span>PAYMENT</span><b>${cod ? "COD" : esc(String(o.payment_method || "Online").toUpperCase())}</b>${o.payment_status ? `<br><small>${esc(o.payment_status)}</small>` : ""}</div>
  <div><span>ITEMS</span><b>${units} unit${units === 1 ? "" : "s"}</b></div>
  <div><span>STATUS</span><b>${esc(String(o.status || "").toUpperCase() || "-")}</b></div>
</div>
${cod ? `<div class="cod">CASH ON DELIVERY &mdash; COLLECT ${money(o.total)}<small>Verify the amount with the customer before handing over the parcel.</small></div>` : ""}
<div class="two">
  <div class="box"><h3>SHIP TO</h3><div class="ship"><b>${esc(o.shipping_name || o.name)}</b><br>${esc(o.shipping_address).replace(/\n/g, "<br>")}<br>${esc(place)}${o.shipping_pincode ? ` &mdash; <b>${esc(o.shipping_pincode)}</b>` : ""}<br>Phone: <b>${esc(o.shipping_phone || o.phone || "-")}</b></div>${o.shipping_email || o.email ? `<small>${esc(o.shipping_email || o.email)}</small>` : ""}</div>
  <div class="box"><h3>COURIER</h3>${o.courier ? `<b>${esc(o.courier)}</b>` : "<span>Not assigned yet</span>"}${o.awb ? `<div class="courier-bc" style="margin-top:6px">${code128Svg(String(o.awb), { height: 34, bar: 1.2 })}<b style="font:700 11px 'Courier New',monospace">AWB ${esc(o.awb)}</b></div>` : ""}<h3 style="margin-top:10px">SHIP FROM</h3><b>THE OFF GRID</b><br><small>support@theoffgrid.in</small></div>
</div>
<table class="items"><thead><tr><th class="c">#</th><th>ITEM</th><th class="c">SIZE</th><th class="c">COLOUR</th><th class="n">QTY</th><th class="n">PRICE</th><th class="n">AMOUNT</th><th class="c">PACKED</th></tr></thead><tbody>${rows || "<tr><td colspan=8>No items found</td></tr>"}</tbody></table>
<table class="sum"><tbody>
<tr><td>Subtotal</td><td class="n">${money(subtotal)}</td></tr>
${line(o.coupon_code ? `Coupon ${esc(o.coupon_code)}` : "Coupon", o.coupon_discount, true)}${line("Discount", o.discount, true)}${line("Combo discount", o.combo_discount, true)}${line("Gift card", o.gift_card_discount, true)}${line("Points used", o.points_redeemed, true)}${line("Delivery", delivery)}${line("Gift packaging", o.packaging_fee)}
<tr class="grand"><td>${cod ? "TOTAL TO COLLECT" : "TOTAL PAID"}</td><td class="n">${money(o.total)}</td></tr>
</tbody></table>
${o.gift_wrap || o.gift_message ? `<div class="gift"><b>GIFT ORDER</b>${o.gift_wrap ? " &mdash; wrap this parcel" : ""}${o.gift_message ? `<br>Message to include: &ldquo;${esc(o.gift_message)}&rdquo;` : ""}</div>` : ""}
<div class="foot">
  <div><b>Packed by</b><div class="sign">Name / signature</div></div>
  <div><b>Checked by</b><div class="sign">Name / signature</div></div>
</div>
<p><small>Check every item and size against this slip before sealing. Questions: support@theoffgrid.in &middot; Returns accepted within 10 days of delivery.</small></p>
<div class="cut">&#9986; ORDER ${esc(ref)} &middot; ${esc(o.shipping_name || o.name)} &middot; ${esc(o.shipping_pincode || "")}</div>
<p class="noprint"><button onclick="window.print()">Print</button></p>
<script>window.onload=function(){setTimeout(function(){window.print()},300)}</script>
</body></html>`);
  w.document.close();
  return true;
}
