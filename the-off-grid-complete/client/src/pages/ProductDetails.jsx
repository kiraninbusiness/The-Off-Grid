import React,{useEffect,useMemo,useRef,useState} from "react";
import {trackViewItem} from "../lib/tracking";
import {Link,useNavigate} from "react-router-dom";
import {ArrowLeft,Heart,ShoppingBag,Truck,ShieldCheck,RotateCcw,Minus,Plus,Bell,ZoomIn,Check,ChevronLeft,ChevronRight,Ruler,Share2,Copy,ChevronDown} from "lucide-react";
import SpinViewer from "../components/SpinViewer";
import DropCountdownBox from "../components/DropCountdownBox";
import SizeGuideModal from "../components/SizeGuideModal";
import SizeFinderModal from "../components/SizeFinderModal";
import ProductReviews from "../components/ProductReviews";
import ProductQA from "../components/ProductQA";
import RelatedProducts from "../components/RelatedProducts";
import RecentlyViewed,{trackRecentlyViewed} from "../components/RecentlyViewed";
import DeliveryCheck from "../components/DeliveryCheck";
import CompleteTheLook from "../components/CompleteTheLook";
import ProductFooter from "../components/ProductFooter";
import {api} from "../api";
import {PRODUCTS} from "../data/products.js";
import {productUrl} from "../utils/productUrl";
import {useSeo} from "../utils/useSeo";

const money=n=>`₹${Number(n||0).toLocaleString("en-IN")}`;
const colorClass=(c)=>String(c||"").toLowerCase().replace(/[^a-z0-9]+/g,"-");

export default function ProductDetails({product,products=PRODUCTS,add,wishlist=[],toggle,user,openCart}){
 const nav=useNavigate();
 const [qty,setQty]=useState(1),[size,setSize]=useState(""),[color,setColor]=useState(product?.color||""),[guide,setGuide]=useState(false),[finder,setFinder]=useState(false),[zoom,setZoom]=useState(false),[imageIndex,setImageIndex]=useState(0);
 const [notifyEmail,setNotifyEmail]=useState(""),[notifyStatus,setNotifyStatus]=useState("idle"),[shareCopied,setShareCopied]=useState(false);
 const touchStartX=useRef(null);

 useSeo(product ? {
  title: product.meta_title || `${product.name} | THE OFF GRID`,
  description: product.meta_description || (product.description ? String(product.description).slice(0, 155) : `Shop ${product.name} at THE OFF GRID — ${product.category}, ₹${product.price}.`),
  canonical: `${window.location.origin}${productUrl(product)}`,
  image: product.image,
  jsonLd: {
   "@context": "https://schema.org/",
   "@type": "Product",
   name: product.name,
   description: product.description || product.name,
   image: [product.image, ...(Array.isArray(product.images) ? product.images : [])].filter(Boolean),
   brand: { "@type": "Brand", name: "THE OFF GRID" },
   ...(product.rating_count > 0 ? {
    aggregateRating: {
     "@type": "AggregateRating",
     ratingValue: product.rating_average,
     reviewCount: product.rating_count
    }
   } : {}),
   offers: {
    "@type": "Offer",
    priceCurrency: "INR",
    price: product.price,
    availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    url: `${window.location.origin}${productUrl(product)}`
   }
  }
 } : {});

 useEffect(()=>{if(product){trackRecentlyViewed(product.id);trackViewItem(product)}},[product?.id]);
 useEffect(()=>{setSize("");setColor(product?.color||"");setImageIndex(0);setQty(1)},[product?.id]);
 useEffect(()=>{
  const handleLook=(event)=>{
   const look=Array.isArray(event.detail)?event.detail:[];
   if(!look.length)return;
   look.forEach(item=>add?.(item));
   nav("/checkout");
  };
  window.addEventListener("offgrid-add-look",handleLook);
  return()=>window.removeEventListener("offgrid-add-look",handleLook);
 },[add,nav]);
 if(!product)return <div className="product-not-found-page"><div><span>THE OFF GRID</span><h1>PRODUCT NOT<br/>FOUND</h1><p>We couldn't find the product you're looking for.</p><button className="orange-btn" onClick={()=>nav("/")}>BACK TO SHOP</button></div></div>;
 const images=useMemo(()=>Array.from(new Set([product.image,...(Array.isArray(product.images)?product.images:[])].filter(Boolean))),[product]);
 const sizes=Array.isArray(product.sizes)&&product.sizes.length?product.sizes:String(product.size||"").split("/").map(x=>x.trim()).filter(Boolean);
 const colors=Array.isArray(product.colors)&&product.colors.length?product.colors:[product.color].filter(Boolean);
 const variants=Array.isArray(product.variants)?product.variants:[];
 const hasVariants=variants.length>0;
 const [launched,setLaunched]=useState(false);const upcoming=!launched&&product.launch_at&&new Date(product.launch_at).getTime()>Date.now();
 const variantStock=(s,c)=>{const v=variants.find(v=>v.size===s&&(v.color||"")===(c||""));return v?Number(v.stock):null};
 const sizeSoldOut=(s)=>{if(!hasVariants)return false;const st=variantStock(s,color);return st===null||st<=0};
 const selectedVariantStock=hasVariants&&size?(variantStock(size,color)??0):null;
 const maxQty=hasVariants&&size?Math.max(1,selectedVariantStock||0):Math.max(1,Number(product.stock||1));
 useEffect(()=>{setQty(current=>Math.min(current,maxQty));},[maxQty]);
 const liked=wishlist.some(x=>String(x)===String(product.id));
 const discount=product.old_price?Math.round((Number(product.old_price)-Number(product.price))/Number(product.old_price)*100):0;
 const related=products.filter(p=>String(p.id)!==String(product.id)).sort((a,b)=>(a.category===product.category?0:1)-(b.category===product.category?0:1)).slice(0,3);
 const addNow=()=>{if(!product.stock)return;if(sizes.length&&!size){alert("PLEASE SELECT A SIZE");return}if(hasVariants&&selectedVariantStock<=0){alert("THIS SIZE/COLOR IS OUT OF STOCK");return}for(let i=0;i<qty;i++)add({...product,stock:hasVariants?selectedVariantStock:product.stock,selectedSize:size||null,selectedColor:color||null});if(openCart)openCart();else nav("/checkout")};
 const [firstOrder,setFirstOrder]=useState(()=>typeof window!=="undefined"&&window.__offgridFirstOrder===true);
 useEffect(()=>{const on=e=>setFirstOrder(Boolean(e.detail));window.addEventListener("offgrid:firstorder",on);return()=>window.removeEventListener("offgrid:firstorder",on)},[]);
 const buyNow=()=>{if(!product.stock)return;if(sizes.length&&!size){alert("PLEASE SELECT A SIZE");return}if(hasVariants&&selectedVariantStock<=0){alert("THIS SIZE/COLOR IS OUT OF STOCK");return}for(let i=0;i<qty;i++)add({...product,stock:hasVariants?selectedVariantStock:product.stock,selectedSize:size||null,selectedColor:color||null});nav("/checkout")};
 const soldOutNow=!product.stock||(hasVariants&&size&&selectedVariantStock<=0);
 const stickyTap=()=>{if(soldOutNow)return;if(sizes.length&&!size){document.querySelector(".product-size-section")?.scrollIntoView({behavior:"smooth",block:"center"});return}addNow()};
 const shareProduct=async()=>{
  const url=`${window.location.origin}${productUrl(product)}`;
  try{
   if(navigator.share){await navigator.share({title:`${product.name} | THE OFF GRID`,text:product.description||"Discover this piece from THE OFF GRID.",url});return;}
   await navigator.clipboard.writeText(url);
   setShareCopied(true);window.setTimeout(()=>setShareCopied(false),2200);
  }catch(error){
   if(error?.name==="AbortError")return;
   try{const field=document.createElement("textarea");field.value=url;document.body.appendChild(field);field.select();document.execCommand("copy");field.remove();setShareCopied(true);window.setTimeout(()=>setShareCopied(false),2200);}catch{}
  }
 };
 const notifyMe=async e=>{e.preventDefault();if(!/^\S+@\S+\.\S+$/.test(notifyEmail.trim())){setNotifyStatus("error");return}setNotifyStatus("loading");try{await api(`/products/${product.id}/notify`,{method:"POST",body:JSON.stringify({email:notifyEmail.trim(),size:size||null,color:color||null})});setNotifyStatus("success")}catch{setNotifyStatus("error")}};
 const prev=()=>setImageIndex(i=>(i-1+images.length)%images.length),next=()=>setImageIndex(i=>(i+1)%images.length);
 return <div className="product-details-page">
  <header className="product-details-header"><button className="product-back" onClick={()=>nav(-1)} aria-label="Back" title="Back"><ArrowLeft size={22}/></button><Link to="/" className="product-details-logo"><small>THE</small><strong>OFF<em>GRID</em></strong></Link><span>PRODUCT / {String(product.id).padStart(2,"0")}</span></header>
  <main className="product-details-main product-details-premium">
   <div className={`product-gallery${images.length>1||product.video?" pd-multi":""}`}>
    <div className="product-gallery-thumbs">{images.map((src,i)=><button key={src+i} className={i===imageIndex?"active":""} onClick={()=>setImageIndex(i)}><img src={src} alt={`${product.name} view ${i+1}`}/></button>)}{product.video&&<button className={imageIndex==="video"?"active":""} onClick={()=>setImageIndex("video")}><span className="video-thumb-badge">▶</span></button>}</div>
    <SpinViewer frames={product.spin_images}/>
    <div className="pd-photo-grid">{images.map((src,i)=><button type="button" key={src+i} className="pd-photo" onClick={()=>{setImageIndex(i);setZoom(true)}} aria-label={`Zoom photo ${i+1}`}><img src={src} alt={`${product.name} view ${i+1}`} loading={i<2?"eager":"lazy"}/></button>)}{product.video&&<div className="pd-photo pd-photo-video"><video src={product.video} controls muted loop playsInline/></div>}</div>
    {imageIndex==="video"&&product.video?<div className="product-details-image product-gallery-main product-gallery-video"><video src={product.video} controls autoPlay muted loop playsInline/></div>:
    <div className="product-details-image product-gallery-main" onTouchStart={e=>{touchStartX.current=e.touches[0]?.clientX??null}} onTouchEnd={e=>{const end=e.changedTouches[0]?.clientX;const delta=touchStartX.current==null?0:end-touchStartX.current;if(Math.abs(delta)>45)(delta<0?next():prev)();touchStartX.current=null}}><img src={images[imageIndex]} alt={product.name} onClick={()=>setZoom(true)}/><button className="gallery-zoom" onClick={()=>setZoom(true)}><ZoomIn size={15}/> ZOOM</button><button className="gallery-arrow gallery-prev" onClick={prev} aria-label="Previous image"><ChevronLeft/></button><button className="gallery-arrow gallery-next" onClick={next} aria-label="Next image"><ChevronRight/></button><div className="product-details-image-badge">{discount>0&&<span>-{discount}%</span>}<span>{product.condition}</span></div></div>}
   </div>
   <div className="product-details-info"><div className="product-details-number">01 / THE OFF GRID</div><div className="product-details-category">{product.category} · {product.gender}<button type="button" className="product-share-btn" onClick={shareProduct} aria-label="Share this product">{shareCopied?<Check size={14}/>:<Share2 size={14}/>} {shareCopied?"LINK COPIED":"SHARE"}</button></div><h1>{product.name}</h1><div className="product-details-price"><strong>{money(product.price)}</strong>{product.old_price&&<del>{money(product.old_price)}</del>}{discount>0&&<span>SAVE {discount}%</span>}</div><small className="pd-tax">*MRP inclusive of all taxes</small>{firstOrder&&<div className="pd-offer"><span className="pd-offer-code">WELCOME10</span><p>Enjoy 10% off on your first order</p></div>}<p className="product-details-description">{product.description}</p>
    <div className="product-details-specs"><div><span>COLOR</span><strong>{color||product.color}</strong></div><div><span>FIT</span><strong>{product.fit}</strong></div><div><span>MATERIAL</span><strong>{product.material||"Premium fabric"}</strong></div></div>
    {colors.length>1&&<div className="product-option-section"><div className="product-size-title"><span>SELECT COLOR</span><strong>{color}</strong></div><div className="product-color-options">{colors.map(c=><button key={c} className={color===c?"active":""} onClick={()=>setColor(c)}><i className={`swatch swatch-${colorClass(c)}`}></i>{c}{color===c&&<Check size={13}/>}</button>)}</div></div>}
    {sizes.length>0&&<div className="product-size-section"><div className="product-size-title"><span>SELECT SIZE</span><div className="product-size-title-links"><button className="link-like" onClick={()=>setFinder(true)}><Ruler size={13}/> FIND MY SIZE</button><button className="link-like" onClick={()=>setGuide(true)}><Ruler size={13}/> SIZE GUIDE</button></div></div><div className="product-size-buttons">{sizes.map(s=><button key={s} disabled={sizeSoldOut(s)} className={`${size===s?"active":""} ${sizeSoldOut(s)?"size-sold-out":""}`} onClick={()=>setSize(s)}>{s}</button>)}</div><p className="fit-helper">{product.fit} FIT · {product.model||"Check the size guide for measurements"}</p>{hasVariants&&size&&<p className={selectedVariantStock>0?"variant-stock-ok":"variant-stock-out"}>{selectedVariantStock>0?`${selectedVariantStock} left in ${size}${color?` / ${color}`:""}`:`${size}${color?` / ${color}`:""} is out of stock`}</p>}</div>}
    <div className="product-buy-row"><div className="product-quantity"><button onClick={()=>setQty(q=>Math.max(1,q-1))}><Minus size={15}/></button><span>{qty}</span><button onClick={()=>setQty(q=>Math.min(maxQty,q+1))}><Plus size={15}/></button></div><button className={`product-detail-wishlist ${liked?"active":""}`} onClick={()=>toggle(product.id)}><Heart fill={liked?"currentColor":"none"}/></button></div>
    {(()=>{const left=hasVariants&&size?selectedVariantStock:null;const low=Number.isFinite(left)&&left>0&&left<=5;const bought=Number(product.bought_recent)||0;if(!low&&!bought)return null;return <div className="scarcity">{low&&<strong className="scarcity-low" role="alert">{`ONLY ${left} LEFT${size?` IN ${String(size).toUpperCase()}`:""}`}</strong>}{bought>0&&<span className="scarcity-bought">{`${bought} bought in the last 7 days`}</span>}</div>})()}
    {upcoming?<DropCountdownBox productId={product.id} launchAt={product.launch_at} user={user} onLive={()=>setLaunched(true)}/>:null}
    {!upcoming&&<><button className="product-detail-add" disabled={!product.stock||(hasVariants&&size&&selectedVariantStock<=0)} onClick={addNow}>{product.stock&&!(hasVariants&&size&&selectedVariantStock<=0)?"ADD TO BAG":"SOLD OUT"}<ShoppingBag size={19}/></button>{product.stock>0&&!(hasVariants&&size&&selectedVariantStock<=0)&&<button type="button" className="product-buy-now" onClick={buyNow}>BUY NOW</button>}<p className="product-stock">{product.stock<=5&&product.stock>0?`ONLY ${product.stock} LEFT`:product.stock?`${product.stock} AVAILABLE`:`CURRENTLY OUT OF STOCK`}</p></>}
    {!upcoming&&(!product.stock||(hasVariants&&size&&selectedVariantStock<=0))&&<form className="notify-me" onSubmit={notifyMe}><div className="notify-me-title"><Bell size={15}/><span>NOTIFY ME WHEN {size?`${size}${color?` / ${color}`:""}`:"BACK"} IS IN STOCK</span></div>{notifyStatus==="success"?<p className="notify-me-success">You're on the list — we'll email you the moment it's back.</p>:<><div className="notify-me-row"><input type="email" placeholder="YOUR EMAIL" value={notifyEmail} onChange={e=>{setNotifyEmail(e.target.value);if(notifyStatus==="error")setNotifyStatus("idle")}}/><button type="submit" disabled={notifyStatus==="loading"}>{notifyStatus==="loading"?"...":"NOTIFY ME"}</button></div>{notifyStatus==="error"&&<p className="notify-me-error">Enter a valid email address.</p>}</>}</form>}
    <div className="pd-acc">
     <details open><summary>DELIVERY<span className="pd-acc-ic" aria-hidden="true"/></summary><div className="pd-acc-body"><DeliveryCheck/></div></details>
     <details><summary>DESCRIPTION & FIT<span className="pd-acc-ic" aria-hidden="true"/></summary><div className="pd-acc-body"><p>{product.description}</p>{(product.details||[]).length>0&&<div className="product-detail-points">{(product.details||[]).map(x=><div key={x}>✓ {x}</div>)}</div>}{product.fit&&<p><strong>FIT</strong><br/>{product.fit}{product.model?` · ${product.model}`:""}</p>}<p><strong>MATERIAL</strong><br/>{product.material||"Premium fabric selected for everyday wear."}</p>{product.care_instructions&&<p><strong>CARE</strong><br/>{product.care_instructions}</p>}</div></details>
     <details><summary>REVIEWS<span className="pd-acc-ic" aria-hidden="true"/></summary><div className="pd-acc-body"><p>See what other customers say about this piece.</p><button type="button" className="link-like" onClick={()=>document.getElementById("pd-reviews")?.scrollIntoView({behavior:"smooth",block:"start"})}>READ ALL REVIEWS</button></div></details>
     <details><summary>RETURNS<span className="pd-acc-ic" aria-hidden="true"/></summary><div className="pd-acc-body"><p>Easy returns and exchanges. Read our <Link to="/returns-policy">return policy</Link> for the details. Pay by UPI, cards, net banking or cash on delivery. We ship across India.</p></div></details>
    </div>
   </div>
  </main>
  <CompleteTheLook current={{...product,selectedSize:size,selectedColor:color}} products={products} selectedSize={size}/>
  <ProductQA productId={product.id} user={user}/><div id="pd-reviews"><ProductReviews productId={product.id} user={user}/></div><RelatedProducts current={product} products={products} wishlist={wishlist} toggle={toggle}/><RecentlyViewed current={product} products={products} wishlist={wishlist} toggle={toggle}/><ProductFooter product={product} products={products}/>
    {!upcoming&&<div className="pd-sticky-bar" role="region" aria-label="Quick add to bag"><div className="pd-sticky-price"><strong>{money(product.price)}</strong>{product.old_price&&<del>{money(product.old_price)}</del>}</div><button type="button" className="pd-sticky-add" disabled={soldOutNow} onClick={stickyTap}>{soldOutNow?"SOLD OUT":(sizes.length&&!size?"SELECT SIZE":"ADD TO BAG")}<ShoppingBag size={17}/></button></div>}
  {guide&&<SizeGuideModal onClose={()=>setGuide(false)} product={product}/>} {finder&&<SizeFinderModal onClose={()=>setFinder(false)} sizes={sizes} onSelect={s=>{setSize(s);setFinder(false)}}/>} {zoom&&<div className="product-zoom-overlay" onClick={e=>e.target===e.currentTarget&&setZoom(false)}><button onClick={()=>setZoom(false)}>CLOSE ×</button><img src={images[imageIndex]} alt={product.name}/></div>}
 </div>;
}
