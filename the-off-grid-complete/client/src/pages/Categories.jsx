import React,{useMemo} from "react";
import {Link,useNavigate} from "react-router-dom";
import {ArrowLeft,ChevronRight,Search} from "lucide-react";

const HINTS=["OVERSIZED TEES","STRAIGHT FIT JEANS","BOMBER JACKETS","CARGO PANTS","GRAPHIC HOODIES","SNEAKERS","LINEN SHIRTS"];
const norm=s=>String(s||"").toUpperCase().replace(/[^A-Z]/g,"");
export default function Categories({products=[]}){
 const nav=useNavigate();
 const [i,setI]=React.useState(0);
 React.useEffect(()=>{const id=setInterval(()=>setI(x=>(x+1)%HINTS.length),2400);return()=>clearInterval(id)},[]);
 const cats=useMemo(()=>[...new Set(products.map(p=>p.category).filter(Boolean))],[products]);
 const pic=c=>products.find(p=>norm(p.category)===norm(c))?.image||products[0]?.image;
 const go=c=>nav(c?`/?category=${encodeURIComponent(c)}#shop`:"/#shop");
 const feat=[["NEW IN",products[0],"/#shop"],["ON SALE",products[3]||products[0],"/#shop"],["LOOKS",products[6]||products[0],"/lookbook"],["CLUB",products[9]||products[0],"/account"]];
 return <div className="page categories-page">
  <div className="categories-top"><button type="button" onClick={()=>nav(-1)} aria-label="Go back"><ArrowLeft size={20}/></button><h1>CATEGORIES</h1></div>
  <button type="button" className="categories-search" onClick={()=>go(null)} aria-label="Search the collection"><Search size={18}/><span>Search <b key={i}>"{HINTS[i]}"</b></span></button>
  <div className="categories-feat">{feat.map(([label,p,to])=><Link key={label} to={to} className="categories-feat-card">{p?.image&&<img src={p.image} alt="" loading="lazy"/>}<i/><span>{label}</span></Link>)}</div>
  <div className="categories-list">
   <button type="button" onClick={()=>go(null)}><span>SHOP ALL</span><ChevronRight size={20}/></button>
   {cats.map(c=><button type="button" key={c} onClick={()=>go(c)}><span>{String(c).toUpperCase()}</span><ChevronRight size={20}/></button>)}
  </div>
 </div>;
}
