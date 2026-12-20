import { productUrl } from "../utils/productUrl";
import React,{useEffect,useRef,useState} from "react";
import {flushSync} from "react-dom";
import {tiltMove,tiltReset,flipElement,flyToBag} from "./Effects";
import {Link,useNavigate} from "react-router-dom";
import {Heart,ShoppingBag,Eye,X,Check,ArrowRight,ChevronRight,RotateCw} from "lucide-react";
const money=v=>`₹${Number(v||0).toLocaleString("en-IN")}`;
export default function ProductCard({p,add,wish=[],toggle}){
 const [firstOrder,setFirstOrder]=useState(()=>typeof window!=="undefined"&&window.__offgridFirstOrder===true);
 useEffect(()=>{const on=e=>setFirstOrder(Boolean(e.detail));window.addEventListener("offgrid:firstorder",on);return()=>window.removeEventListener("offgrid:firstorder",on)},[]);
 const [added,setAdded]=useState(false),[quickView,setQuickView]=useState(false),[flipped,setFlipped]=useState(false),card=useRef(null);
 if(!p)return null;
 const liked=wish.some(x=>String(x)===String(p.id));
 const discount=p.old_price&&p.price?Math.round((Number(p.old_price)-Number(p.price))/Number(p.old_price)*100):0;
 const images=Array.isArray(p.images)&&p.images.length?p.images:[p.image];
 const requiresOptions=(Array.isArray(p.sizes)&&p.sizes.length>0)||Boolean(p.size)||Boolean(Array.isArray(p.variants)&&p.variants.length);const doFlip=e=>{e.preventDefault();e.stopPropagation();flipElement(card.current,()=>flushSync(()=>setFlipped(f=>!f)),flipped?-1:1)};const handleAdd=e=>{e.preventDefault();e.stopPropagation();if(!p.stock)return;if(requiresOptions){setQuickView(true);return}add?.(p);flyToBag(card.current?.querySelector(".product-card-image img"));setAdded(true);setTimeout(()=>setAdded(false),1500)};
 return <><article ref={card} className={`product-card ${flipped?"is-flipped":""}`} onPointerMove={tiltMove} onPointerLeave={tiltReset}><div className="product-image-wrap"><Link to={productUrl(p)} className="product-image product-card-image"><img src={images[0]} alt={p.name} loading="lazy"/>{images[1]&&<img className="product-hover-image" src={images[1]} alt="" aria-hidden="true" loading="lazy" onLoad={e=>e.currentTarget.classList.add("is-ready")} onError={e=>e.currentTarget.remove()}/>}</Link><div className="product-badges">{discount>0&&<span className="badge sale">-{discount}%</span>}{!p.stock&&<span className="badge sold">SOLD OUT</span>}{liked&&Number(p.stock)>=1&&Number(p.stock)<=3&&<span className="badge low">ONLY {Number(p.stock)} LEFT</span>}{p.condition==="BESTSELLER"&&<span className="badge bestseller">BESTSELLER</span>}</div><button className={`wishlist-button ${liked?"active":""}`} onClick={e=>{e.preventDefault();e.stopPropagation();toggle?.(p.id)}} aria-label="Toggle wishlist"><Heart size={18} fill={liked?"currentColor":"none"}/></button><button type="button" className="product-flip-btn" onClick={doFlip} aria-label="Flip card to see details"><RotateCw size={14}/></button><button className="quick-view-button" onClick={e=>{e.preventDefault();e.stopPropagation();setQuickView(true)}}><Eye size={14}/> QUICK VIEW</button></div><div className="product-content"><div className="product-info"><div><div className="product-category">{p.category}{p.gender?` · ${p.gender}`:""}</div><h3><Link to={productUrl(p)}>{p.name}</Link></h3></div><div className="product-price"><strong>{money(p.price)}</strong>{p.old_price&&<del>{money(p.old_price)}</del>}</div></div>{firstOrder&&Number(p.price)>0&&<div className="product-welcome">With WELCOME10 {money(Math.round(Number(p.price)*0.9))}</div>}{p.colors?.length>0&&<div className="product-color-preview">{p.colors.slice(0,5).map(c=><span key={c} title={c} aria-label={c} style={{backgroundColor:String(c).toLowerCase()}}></span>)}<small>{p.colors.length} COLOURS</small></div>}<div className="product-meta">{p.fit&&<span>{p.fit}</span>}{p.size&&<span>{p.size}</span>}</div><button className={`product-add-button ${added?"added":""}`} disabled={!p.stock} onClick={handleAdd}>{added?<><Check size={15}/> ADDED</>:<><ShoppingBag size={15}/>{p.stock?(requiresOptions?"SELECT OPTIONS":"ADD TO BAG"):"SOLD OUT"}</>}</button></div>{flipped&&<div className="product-back"><button type="button" className="product-back-close" onClick={doFlip}><RotateCw size={13}/> FLIP BACK</button><span className="pb-cat">{p.category}{p.gender?` · ${p.gender}`:""}</span><h3>{p.name}</h3><div className="pb-price"><strong>{money(p.price)}</strong>{p.old_price&&<del>{money(p.old_price)}</del>}</div>{p.fit&&<p><b>FIT</b> {p.fit}</p>}{Array.isArray(p.sizes)&&p.sizes.length>0&&<p><b>SIZES</b> {p.sizes.join(" · ")}</p>}{p.colors?.length>0&&<div className="pb-colors">{p.colors.slice(0,6).map(c=><span key={c} title={c} style={{backgroundColor:String(c).toLowerCase()}}></span>)}</div>}<Link to={productUrl(p)} className="pb-view">VIEW PRODUCT <ArrowRight size={14}/></Link></div>}</article>{quickView&&<QuickViewModal product={p} onClose={()=>setQuickView(false)} isWishlisted={liked} onAdd={add} onToggleWishlist={toggle}/>}</>;
}
function QuickViewModal({product,onClose,isWishlisted,onAdd,onToggleWishlist}){
 const navigate=useNavigate();
 const variants=Array.isArray(product.variants)?product.variants:[];
 const sizes=product.sizes?.length?product.sizes:variants.length?[...new Set(variants.map(v=>v.size).filter(Boolean))]:String(product.size||"").split("/").map(x=>x.trim()).filter(Boolean);
 const colors=product.colors?.length?product.colors:variants.length?[...new Set(variants.map(v=>v.color).filter(Boolean))]:[product.color].filter(Boolean);
 const [size,setSize]=useState("");
 React.useEffect(()=>{const handler=(e)=>{if(e.key==="Escape")onClose();};window.addEventListener("keydown",handler);return()=>window.removeEventListener("keydown",handler);},[onClose]);
 const [color,setColor]=useState(product.color||colors[0]||"");
 const discount=product.old_price?Math.round((product.old_price-product.price)/product.old_price*100):0;
 const selectedVariant=variants.length?variants.find(v=>(!size||String(v.size)===String(size))&&(!color||String(v.color||"")===String(color))):null;
 const sizeStock=(s)=>variants.length?Number(variants.find(v=>String(v.size)===String(s)&&(!color||String(v.color||"")===String(color)))?.stock||0):Number(product.stock||0);
 const variantSoldOut=Boolean(variants.length&&(size||!sizes.length)&&(!selectedVariant||Number(selectedVariant.stock)<=0));
 const go=()=>{
  if(sizes.length&&!size){alert("PLEASE SELECT A SIZE");return}
  if(!product.stock||variantSoldOut)return;
  onAdd?.({...product,selectedSize:size||null,selectedColor:color||null,stock:selectedVariant?Number(selectedVariant.stock):product.stock});
  onClose();
 };
 return <div className="quick-view-overlay" role="presentation" onClick={e=>e.target===e.currentTarget&&onClose()}>
  <div className="quick-view-modal quick-view-premium" role="dialog" aria-modal="true" aria-label={`Quick view: ${product.name}`}>
   <button className="quick-view-close" onClick={onClose} aria-label="Close quick view"><X size={20}/></button>
   <div className="quick-view-image"><img src={(Array.isArray(product.images)&&product.images[0])||product.image} alt={product.name}/></div>
   <div className="quick-view-details">
    <div className="product-category">{product.category}{product.gender? ` · ${product.gender}`:""}</div>
    <h2>{product.name}</h2>
    <div className="quick-view-price"><strong>{money(product.price)}</strong>{product.old_price&&<del>{money(product.old_price)}</del>}{discount>0&&<span>SAVE {discount}%</span>}</div>
    <p className="quick-view-description">{product.description}</p>
    {colors.length>0&&<div className="quick-size quick-color-select"><span>SELECT COLOUR · {color||"CHOOSE"}</span><div>{colors.map(c=><button type="button" className={color===c?"active":""} key={c} onClick={()=>setColor(c)} aria-pressed={color===c}>{c}</button>)}</div></div>}
    {sizes.length>0&&<div className="quick-size"><span>SELECT SIZE</span><div>{sizes.map(s=><button type="button" className={`${size===s?"active":""}${sizeStock(s)<=0?" unavailable":""}`} key={s} onClick={()=>setSize(s)} disabled={sizeStock(s)<=0} aria-pressed={size===s} aria-label={`${s}${sizeStock(s)<=0?" unavailable":""}`}>{s}</button>)}</div></div>}
    {variantSoldOut&&<p className="quick-variant-stock" role="status">THIS SIZE AND COLOUR ARE CURRENTLY UNAVAILABLE.</p>}
    <div className="quick-view-actions"><button className="product-detail-add" disabled={!product.stock||variantSoldOut} onClick={go}>{!product.stock?"SOLD OUT":variantSoldOut?"UNAVAILABLE":"ADD TO BAG"}<ShoppingBag size={18}/></button><button className={`product-detail-wishlist ${isWishlisted?"active":""}`} onClick={()=>onToggleWishlist?.(product.id)} aria-label="Toggle wishlist"><Heart fill={isWishlisted?"currentColor":"none"}/></button></div>
    <button className="quick-view-details-link" onClick={()=>{onClose();navigate(productUrl(product))}}>VIEW FULL DETAILS <ArrowRight size={15}/></button>
   </div>
  </div>
 </div>;
}
