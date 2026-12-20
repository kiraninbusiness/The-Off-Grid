import React,{useState} from "react";
import {Link} from "react-router-dom";
import {Instagram,Youtube} from "lucide-react";
import {api} from "../api";

export default function ProductFooter(){
 const [email,setEmail]=useState(""),[status,setStatus]=useState("idle");
 const submit=async e=>{e.preventDefault();const v=email.trim();if(!v)return;setStatus("loading");try{await api("/newsletter",{method:"POST",body:JSON.stringify({email:v})});setStatus("success");setEmail("")}catch{setStatus("error")}};
 return <footer className="pf" aria-label="Site footer">
  <div className="pf-grid">
   <div><h4>HELP</h4><Link to="/contact">Contact us</Link><Link to="/faq">FAQ</Link><Link to="/shipping-policy">Shipping policy</Link><Link to="/cancellation-policy">Cancellation policy</Link><Link to="/delete-account">Delete account</Link></div>
   <div><h4>QUICK LINKS</h4><Link to="/account">My account</Link><Link to="/returns-policy">Returns / Exchange</Link><Link to="/orders">Order tracking</Link><Link to="/wishlist">Wishlist</Link><Link to="/lookbook">Lookbook</Link><Link to="/journal">Journal</Link></div>
   <div><h4>FOLLOW US</h4><a href="https://instagram.com/theoffgrid.in" target="_blank" rel="noreferrer"><Instagram size={18}/> Instagram</a><a href="https://youtube.com" target="_blank" rel="noreferrer"><Youtube size={18}/> YouTube</a></div>
   <div><h4>NEWSLETTER</h4><p>Sign up to receive our news, updates, and exclusive offers.</p>
    {status==="success"?<p className="pf-ok">You're in. Check your inbox.</p>:<form onSubmit={submit}><input type="email" required placeholder="Your email address" value={email} onChange={e=>{setEmail(e.target.value);if(status==="error")setStatus("idle")}} aria-label="Email address"/><button type="submit" disabled={status==="loading"}>{status==="loading"?"...":"SUBSCRIBE"}</button></form>}
    {status==="error"&&<p className="pf-err">Couldn't subscribe. Try again.</p>}
   </div>
  </div>
  <div className="pf-bottom"><span>ALL RIGHTS RESERVED THE OFF GRID © {new Date().getFullYear()}</span><span><Link to="/privacy-policy">Privacy Policy</Link><Link to="/terms-of-service">Terms &amp; Conditions</Link><Link to="/cookie-policy">Cookie Policy</Link></span></div>
 </footer>
}
