import React,{useEffect,useState} from "react";
import {api} from "../api";

const two=n=>String(n).padStart(2,"0");

// Shown instead of the add-to-bag button while a product's launch time is in the future.
export default function DropCountdownBox({productId,launchAt,user,onLive}){
 const target=new Date(launchAt).getTime();
 const [left,setLeft]=useState(target-Date.now());
 const [reminded,setReminded]=useState(false);
 const [msg,setMsg]=useState("");
 useEffect(()=>{const t=setInterval(()=>{const l=target-Date.now();setLeft(l);if(l<=0){clearInterval(t);onLive&&onLive()}},1000);return()=>clearInterval(t)},[target]);
 useEffect(()=>{if(!user)return;api(`/drops/${productId}/status`).then(r=>setReminded(!!r?.reminded)).catch(()=>{})},[productId,user]);
 const toggle=async()=>{
  if(!user){setMsg("Sign in to get a reminder when this drop goes live.");return}
  try{await api(`/drops/${productId}/remind`,{method:reminded?"DELETE":"POST"});setReminded(!reminded);setMsg("")}
  catch(e){setMsg(e.message||"Please try again.")}
 };
 const s=Math.max(0,Math.floor(left/1000));
 const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),sec=s%60;
 const when=new Date(launchAt).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
 return <div className="drop-box" role="timer"><span className="drop-box-label">DROPS {when.toUpperCase()}</span><strong className="drop-box-time">{d>0?`${d}D `:""}{two(h)}:{two(m)}:{two(sec)}</strong><button type="button" className="product-detail-add" onClick={toggle}>{reminded?"REMINDER ON":"REMIND ME"}</button>{msg&&<p className="drop-box-msg" role="alert">{msg}</p>}</div>
}
