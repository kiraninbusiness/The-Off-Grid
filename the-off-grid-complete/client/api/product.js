// Vercel serverless function: serves the normal single-page app for /product/:id, but with that
// product's own title, description and image in the <head>, so links shared on WhatsApp,
// Instagram, X or Google show the product instead of the home page. The app then loads as usual.
const SITE = process.env.SITE_URL || "https://theoffgrid.in";
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export default async function handler(req, res) {
  const id = String(req.query.id || "").replace(/[^0-9a-zA-Z_-]/g, "");
  const origin = `https://${req.headers["x-forwarded-host"] || req.headers.host}`;
  let html = "";
  try {
    const r = await fetch(`${origin}/index.html`);
    html = await r.text();
  } catch {
    res.status(502).send("Temporarily unavailable");
    return;
  }
  try {
    const base = process.env.VITE_API_URL || process.env.API_URL;
    if (base && id) {
      const r = await fetch(`${base}/products/${id}`, { signal: AbortSignal.timeout(8000) });
      if (r.ok) {
        const p = await r.json();
        if (p && p.name) {
          const title = `${p.name} | THE OFF GRID`;
          const desc = String(p.description || `${p.name} — ₹${Number(p.price || 0).toLocaleString("en-IN")}. Free shipping above ₹1,499.`).replace(/\s+/g, " ").slice(0, 200);
          const img = p.image || (Array.isArray(p.images) ? p.images[0] : "") || `${SITE}/hero-fashion.jpeg`;
          const url = `${SITE}/product/${id}`;
          const meta = [
            `<meta property="og:type" content="product" />`,
            `<meta property="og:title" content="${esc(title)}" />`,
            `<meta property="og:description" content="${esc(desc)}" />`,
            `<meta property="og:image" content="${esc(img)}" />`,
            `<meta property="og:url" content="${esc(url)}" />`,
            `<meta property="product:price:amount" content="${esc(p.price)}" />`,
            `<meta property="product:price:currency" content="INR" />`,
            `<meta name="twitter:title" content="${esc(title)}" />`,
            `<meta name="twitter:description" content="${esc(desc)}" />`,
            `<meta name="twitter:image" content="${esc(img)}" />`,
            `<link rel="canonical" href="${esc(url)}" />`
          ].join("\n  ");
          html = html
            .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
            .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}" />`)
            .replace(/<meta property="og:(?:type|title|description|image)"[^>]*>\s*/g, "")
            .replace(/<meta name="twitter:(?:title|description|image)"[^>]*>\s*/g, "")
            .replace("</head>", `  ${meta}\n</head>`);
        }
      }
    }
  } catch { /* fall through to the plain page */ }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  res.status(200).send(html);
}
