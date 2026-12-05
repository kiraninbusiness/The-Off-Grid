import React, { useEffect, useState } from "react";
import { api, apiUpload } from "../api";

const natural = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });

// Admin: attach a 360° photo set to a product. Name the files in rotation order (01.jpg, 02.jpg, ...).
export default function AdminSpin() {
  const [products, setProducts] = useState([]);
  const [pid, setPid] = useState("");
  const [urls, setUrls] = useState([]);
  const [model, setModel] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/products").then((d) => setProducts(Array.isArray(d) ? d : d?.products || [])).catch((e) => setErr(e.message || "Could not load products."));
  }, []);
  useEffect(() => {
    const p = products.find((x) => String(x.id) === String(pid));
    setUrls(Array.isArray(p?.spin_images) ? p.spin_images : []); setModel(p?.model_url || ""); setMsg(""); setErr("");
  }, [pid, products]);

  const upload = async (e) => {
    const files = Array.from(e.target.files || []).sort(natural);
    e.target.value = "";
    if (!files.length) return;
    if (files.length < 8 || files.length > 72) { setErr("Choose between 8 and 72 photos (24 is a good number)."); return; }
    if (files.some((f) => !f.type.startsWith("image/"))) { setErr("All files must be images."); return; }
    setErr(""); setMsg("");
    const out = [];
    try {
      for (let i = 0; i < files.length; i++) {
        setBusy(`Uploading ${i + 1} of ${files.length}…`);
        const { url } = await apiUpload(files[i]);
        out.push(url);
      }
      setUrls(out);
    } catch (e2) { setErr(e2.message || "Upload failed. Nothing was saved."); }
    finally { setBusy(""); }
  };
  const save = async (list) => {
    setErr(""); setMsg(""); setBusy("Saving…");
    try {
      await api(`/products/${pid}`, { method: "PATCH", body: JSON.stringify({ spin_images: list }) });
      setProducts((cur) => cur.map((p) => (String(p.id) === String(pid) ? { ...p, spin_images: list } : p)));
      setMsg(list ? "Saved. The 360° view now shows on this product in the app." : "360° view removed.");
      if (!list) setUrls([]);
    } catch (e) { setErr(e.message || "Could not save."); }
    finally { setBusy(""); }
  };

  const saveModel = async (value) => {
    setErr(""); setMsg(""); setBusy("Saving…");
    try {
      await api(`/products/${pid}`, { method: "PATCH", body: JSON.stringify({ model_url: value }) });
      setProducts((cur) => cur.map((p) => (String(p.id) === String(pid) ? { ...p, model_url: value } : p)));
      setMsg(value ? "Saved. The 3D view now shows on this product in the app." : "3D model removed.");
      if (!value) setModel("");
    } catch (e) { setErr(e.message || "Could not save."); }
    finally { setBusy(""); }
  };

  return (
    <div className="admin-product-list">
      <div className="admin-form" style={{ display: "grid", gap: 10, maxWidth: 560 }}>
        <p className="muted">Photograph the product on a turntable (or rotate it a little each shot) from the same camera spot, about 24 photos. Name the files in order, for example 01.jpg to 24.jpg.</p>
        <label>PRODUCT
          <select value={pid} onChange={(e) => setPid(e.target.value)}>
            <option value="">Choose a product…</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}{Array.isArray(p.spin_images) && p.spin_images.length ? " · has 360°" : ""}</option>)}
          </select>
        </label>
        {pid && <label>360° PHOTOS<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={!!busy} onChange={upload} /></label>}
        {pid && (
          <div style={{ display: "grid", gap: 8, paddingTop: 12, borderTop: "1px solid #D5D9DC" }}>
            <p className="muted">3D MODEL: paste one https link to a .glb or .gltf file (host it with your images). The app shows a 3D VIEW button that customers can turn and zoom.</p>
            <label>3D MODEL LINK<input type="url" inputMode="url" placeholder="https://.../product.glb" value={model} disabled={!!busy} onChange={(e) => setModel(e.target.value)} /></label>
            <button type="button" className="orange-btn" disabled={!!busy || !model.trim()} onClick={() => saveModel(model.trim())}>SAVE 3D MODEL</button>
            {model && <button type="button" className="outline-btn" disabled={!!busy} onClick={() => { if (window.confirm("Remove the 3D model from this product?")) saveModel(null); }}>REMOVE 3D MODEL</button>}
          </div>
        )}
        {busy && <p role="status">{busy}</p>}
        {err && <p className="notify-me-error" role="alert">{err}</p>}
        {msg && <p className="notify-me-success" role="status">{msg}</p>}
        {urls.length > 0 && (
          <>
            <p>{urls.length} photos ready.</p>
            <div style={{ display: "flex", gap: 4, overflowX: "auto" }}>{urls.slice(0, 12).map((u) => <img key={u} src={u} alt="" style={{ width: 56, height: 56, objectFit: "cover" }} />)}</div>
            <button type="button" className="orange-btn" disabled={!!busy} onClick={() => save(urls)}>SAVE 360° VIEW</button>
            <button type="button" className="outline-btn" disabled={!!busy} onClick={() => { if (window.confirm("Remove the 360° view from this product?")) save(null); }}>REMOVE 360° VIEW</button>
          </>
        )}
      </div>
    </div>
  );
}
