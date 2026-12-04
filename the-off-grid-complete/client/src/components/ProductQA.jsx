import React,{useCallback,useEffect,useState} from "react";
import {ThumbsUp} from "lucide-react";
import {api} from "../api";

const ago=d=>{const m=Math.max(1,Math.round((Date.now()-new Date(d).getTime())/60000));if(m<60)return `${m}m ago`;const h=Math.round(m/60);if(h<24)return `${h}h ago`;const days=Math.round(h/24);return days<30?`${days}d ago`:new Date(d).toLocaleDateString("en-IN")};

// Product questions & answers. Hidden entirely if the backend Q&A tables are not live yet.
export default function ProductQA({productId,user}){
 const [items,setItems]=useState([]);
 const [loaded,setLoaded]=useState(false);
 const [off,setOff]=useState(false);
 const [sort,setSort]=useState("helpful");
 const [showAll,setShowAll]=useState(false);
 const [q,setQ]=useState("");
 const [replyFor,setReplyFor]=useState(null);
 const [reply,setReply]=useState("");
 const [busy,setBusy]=useState(false);
 const [msg,setMsg]=useState("");
 const [err,setErr]=useState("");

 const load=useCallback(async()=>{
  try{const d=await api(`/qa/product/${productId}?sort=${sort}`);setItems(Array.isArray(d?.questions)?d.questions:[]);setOff(false)}
  catch(e){if(e.status===503||e.status===404)setOff(true)}
  setLoaded(true);
 },[productId,sort,user?.id]);
 useEffect(()=>{load()},[load]);

 const needLogin=()=>{setErr("Sign in to ask, answer or vote.");return false};
 const ask=async e=>{
  e.preventDefault();setMsg("");setErr("");
  if(!user){needLogin();return}
  const text=q.trim();if(text.length<8){setErr("Please write at least a short sentence.");return}
  setBusy(true);
  try{await api(`/qa/product/${productId}`,{method:"POST",body:JSON.stringify({question:text})});setQ("");setMsg("Question posted. Our team and customers who bought this will answer.");await load()}
  catch(e2){setErr(e2.message||"Could not post your question.")}
  finally{setBusy(false)}
 };
 const sendReply=async qid=>{
  const text=reply.trim();if(text.length<3)return;
  setBusy(true);setErr("");
  try{await api(`/qa/questions/${qid}/answers`,{method:"POST",body:JSON.stringify({body:text})});setReply("");setReplyFor(null);await load()}
  catch(e2){setErr(e2.message||"Could not post your answer.")}
  finally{setBusy(false)}
 };
 const vote=async a=>{
  setErr("");
  if(!user){needLogin();return}
  try{const res=await api(`/qa/answers/${a.id}/helpful`,{method:"POST"});setItems(cur=>cur.map(x=>({...x,answers:x.answers.map(y=>y.id===a.id?{...y,viewer_voted:res.voted,helpful_count:res.helpful_count}:y)})))}
  catch(e2){setErr(e2.message||"Could not save your vote.")}
 };
 if(off)return null;
 const shown=showAll?items:items.slice(0,3);
 return <section className="qa-section">
  <div className="section-title"><div><span>PRODUCT / QUESTIONS</span><h2>ASK <em>ANYTHING.</em></h2></div>{items.length>1&&<label className="review-sort">SORT BY <select value={sort} onChange={e=>setSort(e.target.value)}><option value="helpful">MOST HELPFUL</option><option value="new">NEWEST</option></select></label>}</div>
  <form className="qa-ask" onSubmit={ask}>
   <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Ask about fit, fabric, care..." maxLength={300} aria-label="Ask a question about this product"/>
   <button className="orange-btn" disabled={busy}>{busy?"POSTING...":"ASK"}</button>
  </form>
  {err&&<p className="notify-me-error" role="alert">{err}</p>}{msg&&<p className="notify-me-success" role="status">{msg}</p>}
  {!loaded?<p className="qa-empty">LOADING QUESTIONS...</p>:items.length===0?<p className="qa-empty">NO QUESTIONS YET. BE THE FIRST TO ASK.</p>:<div className="qa-list">{shown.map(it=><article key={it.id} className="qa-card">
   <p className="qa-q"><b>Q</b> {it.question}</p><small>{it.asker} · {ago(it.created_at)}</small>
   {it.answers.map(a=><div key={a.id} className="qa-answer"><p><b>A</b> {a.body}</p><small>{a.is_staff?"THE OFF GRID TEAM":a.author}{a.verified_buyer&&!a.is_staff?" · VERIFIED BUYER":""} · {ago(a.created_at)}</small>
    <button type="button" className={`review-helpful${a.viewer_voted?" on":""}`} aria-pressed={!!a.viewer_voted} onClick={()=>vote(a)}><ThumbsUp size={13}/> HELPFUL{a.helpful_count>0?` (${a.helpful_count})`:""}</button></div>)}
   {replyFor===it.id?<div className="qa-reply"><input value={reply} onChange={e=>setReply(e.target.value)} placeholder="Share what you know..." maxLength={600} aria-label="Your answer"/><button type="button" className="outline-btn" disabled={busy} onClick={()=>sendReply(it.id)}>POST ANSWER</button></div>:<button type="button" className="qa-answer-btn" onClick={()=>{if(!user){needLogin();return}setReplyFor(it.id);setReply("")}}>ANSWER THIS</button>}
  </article>)}{items.length>3&&<button type="button" className="outline-btn" onClick={()=>setShowAll(v=>!v)}>{showAll?"SHOW FEWER":`SHOW ALL ${items.length} QUESTIONS`}</button>}</div>}
 </section>
}
