import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { productUrl } from "../utils/productUrl";
const money = n => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const KEY = "offgrid_recently_viewed";

// Call this from a product page to record a view (keeps the last 8, newest first).
export function trackRecentlyViewed(id) {
 try {
  const list = JSON.parse(localStorage.getItem(KEY) || "[]").filter(x => String(x) !== String(id));
  list.unshift(id);
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 8)));
 } catch {}
}

export default function RecentlyViewed({ current, products = [], wishlist = [], toggle }) {
 const liked = id => (wishlist || []).some(w => String(typeof w === "object" ? (w?.id ?? w?.product_id) : w) === String(id));
 const [ids, setIds] = useState([]);
 useEffect(() => {
  try { setIds(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { setIds([]); }
 }, [current?.id]);

 const items = ids
  .filter(id => String(id) !== String(current?.id))
  .map(id => products.find(p => String(p.id) === String(id)))
  .filter(Boolean)
  .slice(0, 5);

 if (!items.length) return null;
 return <section className="recently-viewed">
  <div className="related-products-head"><h2><span>RECENTLY</span><strong>VIEWED</strong></h2></div>
  <div className="related-products-grid">
   {items.map(p => <Link className="related-card" to={productUrl(p)} key={p.id}>
    <div className="related-card-image"><img src={p.image} alt={p.name} loading="lazy" decoding="async" />
     {toggle && <button type="button" className={`related-heart ${liked(p.id) ? "active" : ""}`} aria-label="Toggle wishlist" onClick={e => { e.preventDefault(); e.stopPropagation(); toggle(p.id); }}><Heart size={20} fill={liked(p.id) ? "currentColor" : "none"} /></button>}
    </div>
    <div className="related-card-info"><h4>{p.name}</h4><div className="related-card-price"><strong>{money(p.price)}</strong>{p.old_price && <del>{money(p.old_price)}</del>}<span className="related-plus" aria-hidden="true">+</span></div></div>
   </Link>)}
  </div>
 </section>;
}
