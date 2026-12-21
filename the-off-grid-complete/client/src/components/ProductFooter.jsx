import React,{useState} from "react";
import {Link} from "react-router-dom";
import {Instagram,Youtube,ChevronDown,ChevronUp} from "lucide-react";
import {api} from "../api";

export default function ProductFooter({product,products=[]}){
 const [email,setEmail]=useState(""),[status,setStatus]=useState("idle");
 const submit=async e=>{e.preventDefault();const v=email.trim();if(!v)return;setStatus("loading");try{await api("/newsletter",{method:"POST",body:JSON.stringify({email:v})});setStatus("success");setEmail("")}catch{setStatus("error")}};
 const cat=String(product?.category||"").trim();
 const more=[];
 if(cat){const q=encodeURIComponent(cat);more.push([`MORE ${cat}`,`/?category=${q}#shop`]);
  if(product.color)more.push([`MORE ${String(product.color).split(/[\/,]/)[0].trim()} ${cat}`,`/?category=${q}#shop`]);
  if(product.fit)more.push([`MORE ${product.fit} ${cat}`,`/?category=${q}#shop`]);
  more.push([`NEW ARRIVALS`,`/#shop`])}
 const cats=[...new Set((products||[]).map(p=>p.category).filter(Boolean))];
 return <>
  {more.length>0&&<nav className="pf-more" aria-label="More like this">{more.map(([t,h])=><Link key={t} to={h}>{t.toUpperCase()}</Link>)}</nav>}
  <footer className="pf" aria-label="Site footer">
  <div className="pf-grid">
   <div><h4>HELP</h4><Link to="/contact">Contact us</Link><Link to="/faq">FAQ</Link><Link to="/shipping-policy">Shipping policy</Link><Link to="/cancellation-policy">Cancellation policy</Link><Link to="/delete-account">Delete account</Link></div>
   <div><h4>QUICK LINKS</h4><Link to="/account">My account</Link><Link to="/returns-policy">Returns / Exchange</Link><Link to="/orders">Order tracking</Link><Link to="/wishlist">Wishlist</Link><Link to="/lookbook">Lookbook</Link><Link to="/journal">Journal</Link></div>
   <div><h4>FOLLOW US</h4><a href="https://instagram.com/theoffgrid.in" target="_blank" rel="noreferrer"><Instagram size={18}/> Instagram</a><a href="https://youtube.com" target="_blank" rel="noreferrer"><Youtube size={18}/> YouTube</a></div>
   <div><h4>NEWSLETTER</h4><p>Sign up to receive our news, updates, and exclusive offers.</p>
    {status==="success"?<p className="pf-ok">You're in. Check your inbox.</p>:<form onSubmit={submit}><input type="email" required placeholder="Your email address" value={email} onChange={e=>{setEmail(e.target.value);if(status==="error")setStatus("idle")}} aria-label="Email address"/><button type="submit" disabled={status==="loading"}>{status==="loading"?"...":"SUBSCRIBE"}</button></form>}
    {status==="error"&&<p className="pf-err">Couldn't subscribe. Try again.</p>}
   </div>
  </div>
  {cats.length>0&&<details className="pf-most"><summary>Most Searched<ChevronDown size={18}/></summary><div>{cats.map(c=><Link key={c} to={`/?category=${encodeURIComponent(c)}#shop`}>{c}</Link>)}</div></details>}
  <button type="button" className="pf-top" onClick={()=>window.scrollTo({top:0,behavior:"smooth"})} aria-label="Back to top"><ChevronUp size={22}/></button>
  <div className="pf-bottom"><span>ALL RIGHTS RESERVED THE OFF GRID © {new Date().getFullYear()}</span><span><Link to="/privacy-policy">Privacy Policy</Link><Link to="/terms-of-service">Terms &amp; Conditions</Link><Link to="/cookie-policy">Cookie Policy</Link></span></div>
 </footer></>
}
