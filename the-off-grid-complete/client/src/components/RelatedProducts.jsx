import React from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { productUrl } from "../utils/productUrl";
const money = n => `₹${Number(n || 0).toLocaleString("en-IN")}`;
export default function RelatedProducts({ current, products = [], wishlist = [], toggle }) {
 const others = products.filter(p => String(p.id) !== String(current.id));
 const same = others.filter(p => p.category === current.category);
 const rest = others.filter(p => p.category !== current.category);
 const related = [...same, ...rest].slice(0, 10);
 if (!related.length) return null;
 const liked = id => (wishlist || []).some(w => String(typeof w === "object" ? (w?.id ?? w?.product_id) : w) === String(id));
 return <section className="related-products">
  <div className="related-products-head"><h2><span>YOU MAY</span><strong>ALSO LIKE</strong></h2></div>
  <div className="related-products-grid">
   {related.map(p => <Link className="related-card" to={productUrl(p)} key={p.id}>
    <div className="related-card-image"><img src={p.image} alt={p.name} loading="lazy" decoding="async" />
     {toggle && <button type="button" className={`related-heart ${liked(p.id) ? "active" : ""}`} aria-label="Toggle wishlist" onClick={e => { e.preventDefault(); e.stopPropagation(); toggle(p.id); }}><Heart size={20} fill={liked(p.id) ? "currentColor" : "none"} /></button>}
    </div>
    <div className="related-card-info"><h4>{p.name}</h4><div className="related-card-price"><strong>{money(p.price)}</strong>{p.old_price && <del>{money(p.old_price)}</del>}<span className="related-plus" aria-hidden="true">+</span></div></div>
   </Link>)}
  </div>
 </section>;
}
