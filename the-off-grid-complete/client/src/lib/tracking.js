/*
  Optional analytics. Set VITE_GA_ID (e.g. G-XXXXXXXXXX) and/or VITE_META_PIXEL_ID in the
  Vercel environment and rebuild; with neither set, every call here is a silent no-op.
*/
const GA_ID = import.meta.env.VITE_GA_ID;
const PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID;
let started = false;

// Cookie consent: analytics and ad pixels only load after the visitor accepts.
const CONSENT_KEY = "og_cookie_consent";
export const trackingConfigured = Boolean(GA_ID || PIXEL_ID);
export function getConsent() {
  try { const v = localStorage.getItem(CONSENT_KEY); return v === "granted" || v === "denied" ? v : null; } catch { return null; }
}
export function setConsent(value) {
  try { localStorage.setItem(CONSENT_KEY, value === "granted" ? "granted" : "denied"); } catch { /* private mode: choice lasts for this visit only */ }
  if (value === "granted") { initTracking(); pageView(window.location.pathname + window.location.search); }
}

export function initTracking() {
  if (started || typeof window === "undefined") return;
  if (getConsent() !== "granted") return;
  started = true;
  try {
    if (GA_ID) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", GA_ID, { send_page_view: false });
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
      document.head.appendChild(s);
    }
    if (PIXEL_ID) {
      /* eslint-disable */
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
      /* eslint-enable */
      window.fbq("init", PIXEL_ID);
    }
  } catch { /* analytics must never break the store */ }
}

const money = (v) => Number(v || 0);
const itemOf = (p, qty) => ({ item_id: String(p?.id ?? ""), item_name: p?.name, item_category: p?.category, price: money(p?.price), quantity: qty || 1 });

export function pageView(path) {
  try {
    window.gtag?.("event", "page_view", { page_path: path, page_location: window.location.href });
    window.fbq?.("track", "PageView");
  } catch { /* ignore */ }
}

export function trackViewItem(p) {
  try {
    window.gtag?.("event", "view_item", { currency: "INR", value: money(p?.price), items: [itemOf(p)] });
    window.fbq?.("track", "ViewContent", { content_ids: [String(p?.id)], content_name: p?.name, content_type: "product", value: money(p?.price), currency: "INR" });
  } catch { /* ignore */ }
}

export function trackAddToCart(p, qty = 1) {
  try {
    window.gtag?.("event", "add_to_cart", { currency: "INR", value: money(p?.price) * qty, items: [itemOf(p, qty)] });
    window.fbq?.("track", "AddToCart", { content_ids: [String(p?.id)], content_name: p?.name, content_type: "product", value: money(p?.price) * qty, currency: "INR" });
  } catch { /* ignore */ }
}

export function trackBeginCheckout(cart = [], value = 0) {
  try {
    window.gtag?.("event", "begin_checkout", { currency: "INR", value: money(value), items: cart.map((c) => itemOf(c, c.qty || c.quantity)) });
    window.fbq?.("track", "InitiateCheckout", { value: money(value), currency: "INR", num_items: cart.length });
  } catch { /* ignore */ }
}

// Fires once per order id (guards against a refresh of the success page).
export function trackPurchase(order) {
  try {
    if (!order?.id) return;
    const key = `og_purchase_${order.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    const value = money(order.total);
    const items = Array.isArray(order.items) ? order.items.map((i) => itemOf({ id: i.product_id ?? i.id, name: i.name, price: i.price }, i.quantity)) : undefined;
    window.gtag?.("event", "purchase", { transaction_id: String(order.id), currency: "INR", value, ...(items ? { items } : {}) });
    window.fbq?.("track", "Purchase", { value, currency: "INR" });
  } catch { /* ignore */ }
}

export function trackAddToWishlist(id) {
  try {
    window.gtag?.("event", "add_to_wishlist", { currency: "INR", items: [{ item_id: String(id) }] });
    window.fbq?.("track", "AddToWishlist", { content_ids: [String(id)], content_type: "product" });
  } catch { /* ignore */ }
}

export function trackSearch(term) {
  try {
    const q = String(term || "").trim().slice(0, 100);
    if (!q) return;
    window.gtag?.("event", "search", { search_term: q });
    window.fbq?.("track", "Search", { search_string: q });
  } catch { /* ignore */ }
}

export function trackSignUp(method = "email") {
  try {
    window.gtag?.("event", "sign_up", { method });
    window.fbq?.("track", "CompleteRegistration", { status: true });
  } catch { /* ignore */ }
}
