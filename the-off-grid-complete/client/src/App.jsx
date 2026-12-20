import { fuzzyMatches } from "./lib/fuzzy";
import React, { lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Search, Heart, ShoppingBag, Menu, X, ArrowRight, ArrowUpRight, Instagram, Youtube, User, Settings, Bell } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
import ProductDiscovery from "./components/ProductDiscovery";
import { dedupeCart } from "./utils/dedupeCart";
const Checkout = lazy(() => import("./pages/Checkout"));
const Order = lazy(() => import("./pages/Orders"));
const Success = lazy(() => import("./pages/Success"));
const Account = lazy(() => import("./pages/Account"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const TrackOrder = lazy(() => import("./pages/TrackOrder"));
const Admin = lazy(() => import("./pages/Admin"));
const GiftCards = lazy(() => import("./pages/GiftCards"));
const Lookbook = lazy(() => import("./pages/Lookbook"));
const Categories = lazy(() => import("./pages/Categories"));
const Journal = lazy(() => import("./pages/Journal"));
const JournalPost = lazy(() => import("./pages/JournalPost"));
const InfoPage = lazy(() => import("./pages/InfoPage"));
const Faq = lazy(() => import("./pages/Faq"));
const Contact = lazy(() => import("./pages/Contact"));
const Invoice = lazy(() => import("./pages/Invoice"));
import CartDrawer from "./components/CartDrawer";
import { Reveal, SplitHeading, ScrollShowcase, useRevealOnScroll, useSectionProgress } from "./components/Motion";
import { HeroParticles, RepelText, useClickPhysics } from "./components/Effects";
import { api } from "./api";
import PRODUCTS from "./data/products.js";
import "./styles.css";
import "./search-autocomplete.css";
import "./vexo.css";
import { initTracking, pageView, trackAddToCart, trackAddToWishlist, trackSearch } from "./lib/tracking";
import { productUrl } from "./utils/productUrl";

// Layered hero: copy, photo and side cards drift at different depths as the mouse moves (desktop only).
function heroParallax(e) {
  if (e.pointerType !== "mouse") return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--px", (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
  e.currentTarget.style.setProperty("--py", (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
  // Cursor reveal: the colour spotlight on the hero photo follows the pointer.
  const m = e.currentTarget.querySelector(".vx-hero-model");
  if (m) {
    const mr = m.getBoundingClientRect();
    m.style.setProperty("--mx", `${(((e.clientX - mr.left) / mr.width) * 100).toFixed(1)}%`);
    m.style.setProperty("--my", `${(((e.clientY - mr.top) / mr.height) * 100).toFixed(1)}%`);
    m.classList.add("cursor-live");
  }
}
function heroParallaxReset(e) {
  e.currentTarget.querySelector(".vx-hero-model")?.classList.remove("cursor-live");
  e.currentTarget.style.setProperty("--px", "0");
  e.currentTarget.style.setProperty("--py", "0");
}

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  // React Router does NOT reset scroll position on navigation by
  // default — this is the root cause behind two separate-looking
  // reports: the admin page appearing "blank" (you land on it still
  // scrolled to wherever you were on the previous, often longer,
  // page — if Admin's content doesn't reach that far down, you're
  // just looking at empty space past the end of it) and product pages
  // opening "scrolled to the bottom" (identical mechanism). Every
  // route change now starts at the top, matching normal site
  // behavior.
  //
  // Three layers, because a single scrollTo() call is not actually
  // reliable against two separate browser behaviors:
  //  1. The browser's OWN scroll restoration (history.scrollRestoration,
  //     default "auto") tries to restore the old scroll position on
  //     its own — set to "manual" once, so it stops fighting React.
  //  2. Chrome's scroll anchoring feature re-adjusts scroll position
  //     to "compensate" as images load in and shift layout height —
  //     disabled globally via CSS (see styles.css) rather than only
  //     scrolling once before those images have even loaded.
  //  3. useLayoutEffect (not useEffect) so the reset happens before
  //     the browser paints the new route at all, instead of after —
  //     useEffect can let one frame render at the old scroll position
  //     first, which is visible as a flash/jump on a slow connection.
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);
  useLayoutEffect(() => {
    // Explicit "instant" — html has scroll-behavior:smooth set
    // globally (styles.css), which would otherwise turn this into an
    // animated scroll that a layout shift (images loading in) can
    // interrupt partway, landing short of the top.
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.pathname]);
  useEffect(() => { initTracking(); }, []);
  useEffect(() => { pageView(location.pathname + location.search); }, [location.pathname]);

  const [menu, setMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchText, setSearchText] = useState("");
  const [recentSearches, setRecentSearches] = useState(() => { try { const v = JSON.parse(localStorage.getItem("offgrid_recent_searches") || "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 6) : []; } catch { return []; } });
  const rememberSearch = (q) => { trackSearch(q); setRecentSearches((cur) => { const next = [q, ...cur.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 6); try { localStorage.setItem("offgrid_recent_searches", JSON.stringify(next)); } catch {} return next; }); };
  const clearRecentSearches = () => { setRecentSearches([]); try { localStorage.removeItem("offgrid_recent_searches"); } catch {} };
  const [cart, setCart] = useState(() => { try { return dedupeCart(JSON.parse(localStorage.getItem("offgrid_cart")) || []); } catch { return []; } });
  const [wishlist, setWishlist] = useState(() => { try { return JSON.parse(localStorage.getItem("offgrid_wishlist")) || []; } catch { return []; } });
  const [products, setProducts] = useState(PRODUCTS);
  const [recentlyViewed, setRecentlyViewed] = useState(() => { try { return JSON.parse(localStorage.getItem("offgrid_recently_viewed_home")) || []; } catch { return []; } });
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("offgrid_user")) || null; } catch { return null; } });
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  // New customers (signed out, or no orders yet) see the WELCOME10 offer line.
  const isNewCustomer = !user || (!ordersLoading && orders.length === 0);
  useEffect(() => { window.__offgridFirstOrder = isNewCustomer; window.dispatchEvent(new CustomEvent("offgrid:firstorder", { detail: isNewCustomer })); }, [isNewCustomer]);
  // /categories sends people here as /?category=HOODIES#shop
  useEffect(() => { if (location.pathname === "/checkout") setCartOpen(false); }, [location.pathname]);
  useEffect(() => { if (location.pathname !== "/") return; const c = new URLSearchParams(location.search).get("category"); if (c) { setActiveCategory(c); setTimeout(() => scroll("shop"), 350); } }, [location.pathname, location.search]);
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterStatus, setNewsletterStatus] = useState("idle");
  const ghostRef = useRef(null);
  useClickPhysics();
  useSectionProgress(ghostRef, { watch: location.pathname });
  useRevealOnScroll([location.pathname, products.length]);


  useEffect(() => { let cancelled = false; if (!user) { setOrders([]); return () => { cancelled = true; }; } setOrdersLoading(true); api("/orders/mine").then((data) => { if (!cancelled && Array.isArray(data)) setOrders(data); }).catch((error) => { console.error("Unable to load orders", error); if (!cancelled) setOrders([]); }).finally(() => { if (!cancelled) setOrdersLoading(false); }); return () => { cancelled = true; }; }, [user]);
  useEffect(() => { try { localStorage.setItem("offgrid_cart", JSON.stringify(cart)); } catch {} }, [cart]);
  useEffect(() => { try { localStorage.setItem("offgrid_wishlist", JSON.stringify(wishlist)); } catch {} }, [wishlist]);
  useEffect(() => { let cancelled = false; api("/products").then((data) => { if (!cancelled && Array.isArray(data) && data.length) setProducts(data); }).catch(() => {}); return () => { cancelled = true; }; }, []);

  // Keep a small, private on-device browsing history for faster return visits.
  useEffect(() => {
    try { localStorage.setItem("offgrid_recently_viewed_home", JSON.stringify(recentlyViewed.slice(0, 8))); } catch {}
  }, [recentlyViewed]);
  useEffect(() => {
    const match = location.pathname.match(/^\/product\/([^/]+)/);
    if (!match) return;
    const viewed = products.find((item) => String(item.id) === String(match[1])) || PRODUCTS.find((item) => String(item.id) === String(match[1]));
    if (!viewed) return;
    setRecentlyViewed((current) => [viewed, ...current.filter((item) => String(item.id) !== String(viewed.id))].slice(0, 8));
  }, [location.pathname, products]);


  /*
    CART/WISHLIST — LOAD vs MERGE, KEPT STRICTLY SEPARATE

    This used to be one effect that ran the *additive* merge endpoint
    every time `user?.id` was truthy — which includes a completely
    normal page reload with an already-persisted session, not just a
    fresh login. Since the merge endpoint adds the incoming quantities
    onto whatever the server already has, every single page reload
    was silently doubling the cart. That's how a cart reaches 1000+
    items with no user action at all: reopen the site ~10 times while
    logged in and 1 × 2^10 gets you right around there.

    Fixed by splitting these into two genuinely different operations:
      - loadCart(): plain GET, replaces local state. Safe to call any
        number of times — reloading twice in a row can't inflate
        anything, because it never adds, only replaces.
      - mergeGuestCartIntoAccount(): the additive merge. Only ever
        called explicitly, once, from Account.jsx right after an
        actual login/register/Google sign-in completes — never from
        an effect watching general auth state.
  */
  const skipNextCartLoadRef = useRef(false);
  useEffect(() => {
    if (!user?.id) return;
    if (skipNextCartLoadRef.current) { skipNextCartLoadRef.current = false; return; }
    let cancelled = false;
    (async () => {
      try {
        const [cartRows, wishlistIds] = await Promise.all([
          api("/cart"),
          api("/cart/wishlist"),
        ]);
        if (cancelled) return;
        if (Array.isArray(cartRows)) {
          setCart(dedupeCart(cartRows.map((row) => ({
            id: row.product_id, cartItemId: row.id, name: row.name, price: row.price, image: row.image,
            category: row.category, stock: row.stock, qty: row.quantity,
            selectedSize: row.selected_size, selectedColor: row.selected_color,
          }))));
        }
        if (Array.isArray(wishlistIds)) setWishlist(wishlistIds);
      } catch (e) { console.error("Cart/wishlist load failed", e); }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  // Called exactly once, explicitly, right after a real login/
  // register/Google sign-in — merges whatever was in the guest
  // (localStorage) cart into the account. Never wired to a generic
  // "user is logged in" effect — see note above for why that broke.
  // Sets skipNextCartLoadRef first so the plain-load effect above
  // (which also fires the moment `user` becomes truthy) doesn't race
  // this and overwrite the merged result with a pre-merge snapshot.
  const mergeGuestCartIntoAccount = async () => {
    skipNextCartLoadRef.current = true;
    try {
      const guestCart = dedupeCart(cart);
      const mergedCart = await api("/cart/merge", { method: "POST", body: JSON.stringify({ items: guestCart }) });
      const mergedWishlist = await api("/cart/wishlist/merge", { method: "POST", body: JSON.stringify({ ids: wishlist }) });
      if (Array.isArray(mergedCart)) {
        setCart(dedupeCart(mergedCart.map((row) => ({
          id: row.product_id, cartItemId: row.id, name: row.name, price: row.price, image: row.image,
          category: row.category, stock: row.stock, qty: row.quantity,
          selectedSize: row.selected_size, selectedColor: row.selected_color,
        }))));
      }
      if (Array.isArray(mergedWishlist)) setWishlist(mergedWishlist);
    } catch (e) { console.error("Cart/wishlist merge failed", e); }
  };

  const addOrder = (order) => setOrders((current) => [order, ...current]);
  const refreshOrders = () => { if (!user) return; api("/orders/mine").then((data) => Array.isArray(data) && setOrders(data)).catch(() => {}); };

  // Notification bell — poll unread count while logged in; fetch the
  // full list only when the panel is actually opened.
  useEffect(() => {
    if (!user?.id) { setUnreadCount(0); setNotifications([]); return; }
    let cancelled = false;
    const poll = () => api("/notifications/unread-count").then((r) => { if (!cancelled) setUnreadCount(r.count || 0); }).catch(() => {});
    poll();
    const interval = setInterval(poll, 60000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [user?.id]);

  const openNotifications = () => {
    setNotifOpen((o) => !o);
    if (!notifOpen) {
      api("/notifications").then((rows) => Array.isArray(rows) && setNotifications(rows)).catch(() => {});
    }
  };
  const readNotification = (n) => {
    if (!n.read_at) {
      api(`/notifications/${n.id}/read`, { method: "PATCH" }).catch(() => {});
      setNotifications((cur) => cur.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setNotifOpen(false);
    if (n.link) navigate(n.link);
  };
  const markAllRead = () => {
    api("/notifications/read-all", { method: "PATCH" }).catch(() => {});
    setNotifications((cur) => cur.map((x) => ({ ...x, read_at: x.read_at || new Date().toISOString() })));
    setUnreadCount(0);
  };
  const cancelOrder = async (id) => { try { const response = await api(`/orders/${id}/cancel`, { method: "PATCH" }); setOrders((current) => current.map((order) => String(order.id) === String(id) ? { ...order, ...response.order, status: "cancelled" } : order)); } catch (error) { window.alert(error.message || "This order cannot be cancelled."); } };
  useEffect(() => { const handler = (event) => { if (event?.detail != null) cancelOrder(event.detail); }; window.addEventListener("offgrid-cancel-order", handler); return () => window.removeEventListener("offgrid-cancel-order", handler); }, []);
  const cartRef = useRef(cart);
  const cartSyncQueueRef = useRef(Promise.resolve());
  cartRef.current = cart;
  const addCart = (product) => {
    trackAddToCart(product, 1);
    const same = (item) => String(item.id) === String(product.id) && String(item.selectedSize || "") === String(product.selectedSize || "") && String(item.selectedColor || "") === String(product.selectedColor || "");
    const current = cartRef.current;
    const existing = current.find(same);
    const maxStock = Math.max(0, Number(product.stock ?? existing?.stock ?? 99));
    const nextQty = Number(existing?.qty || 0) + 1;
    if (maxStock <= 0 || nextQty > maxStock) {
      window.alert(maxStock <= 0 ? "THIS ITEM IS OUT OF STOCK." : "YOU HAVE REACHED THE AVAILABLE STOCK LIMIT.");
      setCartOpen(true);
      return;
    }
    const nextCart = existing
      ? current.map((item) => same(item) ? { ...item, qty: nextQty, stock: maxStock } : item)
      : [...current, { ...product, stock: maxStock, qty: 1 }];
    cartRef.current = nextCart;
    setCart(nextCart);
    if (user?.id) {
      // Serialize exact-quantity writes so rapid taps cannot let an older
      // network response overwrite a newer cart quantity on the server.
      cartSyncQueueRef.current = cartSyncQueueRef.current
        .catch(() => {})
        .then(() => api("/cart/item", {
          method: "PUT",
          body: JSON.stringify({
            product_id: product.id,
            quantity: nextQty,
            selected_size: product.selectedSize || null,
            selected_color: product.selectedColor || null,
          }),
        }))
        .then((row) => {
          if (row?.id) {
            const updated = cartRef.current.map((item) => same(item) ? { ...item, cartItemId: row.id } : item);
            cartRef.current = updated;
            setCart(updated);
          }
          window.dispatchEvent(new CustomEvent("offgrid-cart-sync-success"));
        })
        .catch((error) => {
          console.error("Unable to sync cart item", error);
          window.dispatchEvent(new CustomEvent("offgrid-cart-sync-error"));
        });
    }
    setCartOpen(true);
  };
  const toggleWishlist = (id) => { const liked = wishlist.some((item) => String(item) === String(id)); if (!liked) trackAddToWishlist(id); setWishlist((current) => liked ? current.filter((item) => String(item) !== String(id)) : [...current, id]); if (user?.id) { api(`/cart/wishlist/${id}`, { method: liked ? "DELETE" : "PUT" }).catch(() => {}); } };
  const handleNewsletterSubmit = async (e) => { e.preventDefault(); const email = newsletterEmail.trim(); if (!email) return; setNewsletterStatus("loading"); try { await api("/newsletter", { method: "POST", body: JSON.stringify({ email }) }); setNewsletterStatus("success"); setNewsletterEmail(""); } catch { setNewsletterStatus("error"); } };
  const scroll = (id) => { setMenu(false); setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); };

  const searchSuggestions = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return [];
    const alias = { tee: "t-shirts", tees: "t-shirts", tshirt: "t-shirts", tshirts: "t-shirts", shirt: "shirts", shirts: "shirts", hoodie: "hoodies", hoodies: "hoodies", cargo: "bottoms", pant: "bottoms", pants: "bottoms", jacket: "jackets", jackets: "jackets", tank: "tank tops" };
    const targetCategory = alias[q] || "";
    const tokens = q.split(/\s+/).filter(Boolean);
    return products.map((p) => { const name = String(p.name || "").toLowerCase(); const category = String(p.category || "").toLowerCase(); const color = String(p.color || "").toLowerCase(); const haystack = [name, category, String(p.gender || ""), color, ...(Array.isArray(p.colors) ? p.colors : []), String(p.fit || ""), String(p.material || "")].join(" ").toLowerCase(); let score = 0; if (haystack.includes(q)) score += 1; if (name.startsWith(q)) score += 5; else if (name.includes(q)) score += 3; if (targetCategory && category === targetCategory) score += 6; if (category.startsWith(q)) score += 3; if (tokens.length > 1 && tokens.every((token) => haystack.includes(token))) score += 3; if (!score && fuzzyMatches(haystack, q)) score = 1; return score ? { product: p, score } : null; }).filter(Boolean).sort((a, b) => b.score - a.score || Number(b.product.id || 0) - Number(a.product.id || 0)).slice(0, 5).map((item) => item.product);
  }, [products, searchText]);

  const submitSearch = (value = searchText) => { const q = String(value || "").trim(); if (!q) return; rememberSearch(q); setSearchText(q); setSearchOpen(false); setTimeout(() => scroll("shop"), 50); };

  if (location.pathname === "/checkout") return <Checkout cart={cart} setCart={setCart} user={user} onOrder={addOrder} />;
  if (location.pathname === "/order" || location.pathname === "/orders") return <Order orders={orders} onCancel={cancelOrder} loading={ordersLoading} onRefresh={refreshOrders} />;
  if (location.pathname === "/order-success" || location.pathname === "/success") return <Success />;
  if (location.pathname === "/account") return <Account user={user} setUser={setUser} orders={orders} onAuthenticated={mergeGuestCartIntoAccount} />;
  if (location.pathname === "/reset-password") return <ResetPassword />;
  if (location.pathname === "/wishlist") return <><Wishlist products={products} wishlist={wishlist} toggle={toggleWishlist} add={addCart} /><CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} cart={cart} setCart={setCart} user={user} /></>;
  if (location.pathname.startsWith("/track-order/")) return <TrackOrder orders={orders} />;
  if (location.pathname === "/admin") return <Admin user={user} />;
  if (location.pathname === "/gift-cards") return <GiftCards user={user} />;
  if (location.pathname === "/lookbook") return <Lookbook products={products} />;
  if (location.pathname === "/categories") return <Categories products={products} />;
  if (location.pathname === "/journal") return <Journal />;
  if (location.pathname.startsWith("/journal/")) return <JournalPost />;
  if (location.pathname === "/faq") return <Faq />;
  if (location.pathname.startsWith("/invoice/")) return <Invoice />;
  if (location.pathname === "/contact") return <Contact user={user} />;
  if (["/shipping-policy", "/returns-policy", "/cancellation-policy", "/privacy-policy", "/delete-account", "/cookie-policy", "/terms-of-service"].includes(location.pathname)) {
    return <InfoPage slug={location.pathname.slice(1)} />;
  }
  if (location.pathname.startsWith("/product/")) { const rawId = location.pathname.split("/product/")[1]?.split("/")[0]; const product = products.find((item) => String(item.id) === String(rawId)); const localProduct = PRODUCTS.find((item) => String(item.id) === String(rawId)); const finalProduct = product || localProduct; if (!finalProduct) return <div className="product-not-found-page"><div className="product-not-found-inner"><span>THE OFF GRID</span><h1>PRODUCT NOT<br />FOUND</h1><p>We couldn't find the product you're looking for.</p><button type="button" onClick={() => navigate("/")}>BACK TO SHOP</button></div></div>; return <><ProductDetails product={finalProduct} products={products} add={addCart} wishlist={wishlist} toggle={toggleWishlist} user={user} openCart={() => setCartOpen(true)} /><CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} cart={cart} setCart={setCart} user={user} /></>; }

  return <div className="app">
    <div className="topbar">{isNewCustomer ? <span>NEW HERE? USE <b>WELCOME10</b> FOR 10% OFF YOUR FIRST ORDER</span> : <span>FREE SHIPPING ON ORDERS ABOVE ₹1,499</span>}<span>NEW DROPS WEEKLY</span><span>SHIPPING ACROSS INDIA</span><div className="topbar-ticker" aria-hidden="true"><div className="topbar-track"><i>FREE SHIPPING ON ORDERS ABOVE ₹1,499 · NEW DROPS WEEKLY · SHIPPING ACROSS INDIA ·</i><i>FREE SHIPPING ON ORDERS ABOVE ₹1,499 · NEW DROPS WEEKLY · SHIPPING ACROSS INDIA ·</i></div></div></div><header className="navbar"><button className="mobile-menu-btn" type="button" onClick={() => setMenu(true)} aria-label="Open menu"><Menu size={23} /></button><nav className="nav-left"><button type="button" onClick={() => scroll("shop")}>SHOP</button><button type="button" onClick={() => scroll("categories")}>CATEGORIES</button><button type="button" onClick={() => scroll("story")}>STORY</button></nav><button type="button" className="logo" onClick={() => location.pathname !== "/" ? navigate("/") : scroll("home")}><small>THE</small><strong>OFF<em>GRID</em></strong></button><div className="nav-right"><button type="button" onClick={() => setSearchOpen(true)} aria-label="Search"><Search size={19} /><span>SEARCH</span></button><button type="button" className="vx-signin" onClick={() => navigate("/account")} aria-label="Account"><span>{user ? "ACCOUNT" : "SIGN IN / UP"}</span><User size={17} /></button>{user && <div className="notif-bell-wrap"><button type="button" onClick={openNotifications} aria-label="Notifications"><Bell size={19} />{unreadCount > 0 && <b>{unreadCount}</b>}</button>{notifOpen && <div className="notif-panel"><div className="notif-panel-head"><span>NOTIFICATIONS</span>{notifications.some((n) => !n.read_at) && <button type="button" onClick={markAllRead}>MARK ALL READ</button>}</div>{notifications.length ? notifications.map((n) => <button type="button" key={n.id} className={`notif-item ${n.read_at ? "" : "unread"}`} onClick={() => readNotification(n)}><span>{n.title}</span><small>{new Date(n.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</small></button>) : <p className="notif-empty">No notifications yet.</p>}</div>}</div>}{["admin", "support", "warehouse"].includes(user?.role) && <button type="button" className="admin-nav-icon" onClick={() => navigate("/admin")} aria-label="Admin panel"><Settings size={19} /></button>}<button type="button" onClick={() => navigate("/wishlist")} aria-label="Wishlist"><Heart size={19} />{wishlist.length > 0 && <b>{wishlist.length}</b>}</button><button type="button" onClick={() => cart.length ? setCartOpen(true) : scroll("shop")} aria-label="Shopping bag"><ShoppingBag size={19} />{cart.length > 0 && <b>{cart.reduce((t, i) => t + Number(i.qty || 1), 0)}</b>}</button></div></header>
    {menu && <div className="mobile-menu"><button type="button" className="mobile-close" onClick={() => setMenu(false)} aria-label="Close menu"><X size={28} /></button><div className="mobile-logo"><small>THE</small><strong>OFF<em>GRID</em></strong></div><div className="mobile-links"><button type="button" onClick={() => { setMenu(false); scroll("shop"); }}>SHOP</button><button type="button" onClick={() => { setMenu(false); scroll("categories"); }}>CATEGORIES</button><button type="button" onClick={() => { setMenu(false); scroll("story"); }}>OUR STORY</button><button type="button" onClick={() => { setMenu(false); navigate("/journal"); }}>JOURNAL</button>{["admin", "support", "warehouse"].includes(user?.role) && <button type="button" onClick={() => { setMenu(false); navigate("/admin"); }}>ADMIN</button>}</div><p>NO RULES.<br />JUST STYLE.</p></div>}
    {searchOpen && <div className="search-overlay"><button type="button" className="search-close" onClick={() => { setSearchOpen(false); setSearchText(""); }} aria-label="Close search"><X size={28} /></button><div className="search-inner"><span>SEARCH THE OFF GRID</span><form className="big-search" onSubmit={(e) => { e.preventDefault(); submitSearch(); }}><Search size={25} /><input autoFocus type="text" value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search products..." aria-label="Search products" /><button type="submit" aria-label="Submit search"><ArrowRight size={20} /></button></form>{searchText.trim() ? <div className="search-suggestions">{searchSuggestions.length ? <><div className="search-suggestions-label">PRODUCTS</div>{searchSuggestions.map((p) => <button key={p.id} type="button" className="search-suggestion" onClick={() => { setSearchOpen(false); setSearchText(""); navigate(productUrl(p)); }}><img src={p.image} alt="" /><span><strong>{p.name}</strong><small>{p.category} · ₹{Number(p.price || 0).toLocaleString("en-IN")}</small></span><ArrowRight size={15} /></button>)}</> : <div className="search-no-results">NO PRODUCTS FOUND. TRY A DIFFERENT SEARCH.</div>}<button type="button" className="search-view-all" onClick={() => submitSearch()}>VIEW ALL SEARCH RESULTS<ArrowRight size={15} /></button></div> : <div className="search-trending">{recentSearches.length > 0 && <><span>RECENT</span>{recentSearches.map((r) => <button key={r} type="button" onClick={() => submitSearch(r)}>{r.toUpperCase()}</button>)}<button type="button" className="search-clear-recent" onClick={clearRecentSearches} aria-label="Clear recent searches">CLEAR</button><br /></>}<span>TRY</span><button type="button" onClick={() => setSearchText("tee")}>TEE</button><button type="button" onClick={() => setSearchText("hoodie")}>HOODIE</button><button type="button" onClick={() => setSearchText("cargo")}>CARGO</button><button type="button" onClick={() => setSearchText("jacket")}>JACKET</button></div>}<p>TYPE TO SEE LIVE PRODUCT SUGGESTIONS</p></div></div>}
    <section className="vx-hero" id="home" onPointerMove={heroParallax} onPointerLeave={heroParallaxReset}>
      <HeroParticles />
      <div className="vx-hero-copy">
        <SplitHeading as="h1" className="vx-hero-title" lines={["GEAR UP EVERY", { em: "SINGLE DAY!" }]} />
        <Reveal className="vx-hero-actions" delay={450}>
          <button type="button" className="vx-pill dark" onClick={() => scroll("shop")}>SHOP NOW</button>
          <button type="button" className="vx-pill light" onClick={() => scroll("categories")}>EXPLORE ALL</button>
        </Reveal>
      </div>
      <Reveal className="vx-hero-side left" delay={700}>
        <div className="vx-avatars" aria-hidden="true">{[products[0], products[1], products[2]].map((p, i) => p && <img key={i} src={p.image} alt="" loading="lazy" decoding="async" />)}</div>
        <p>Stay sharp without compromising your range of motion. Streetwear built to move with you — from first light to last call.</p>
      </Reveal>
      <div className="vx-hero-model vx-stripe" data-reveal><img src="https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=900&q=78" alt="The Off Grid streetwear collection" fetchpriority="high" decoding="async" /><img className="vx-reveal-img" loading="lazy" src="https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=900&q=78" alt="" aria-hidden="true" /></div>
      <Reveal className="vx-hero-side right" delay={900}>
        <button type="button" className="vx-video-card" onClick={() => scroll("showcase")} aria-label="See the latest drop">
          <img src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=500&q=80" alt="" />
          <span className="vx-play"><ArrowUpRight size={16} /></span>
          <small>THE LATEST DROP</small>
        </button>
      </Reveal>
    </section>

    <section className="vx-ghost" id="story" ref={ghostRef}>
      <div className="vx-ghost-word" aria-hidden="true"><RepelText text="EVERYDAY" /></div>
      <div className="vx-ghost-stage">
        <figure className="vx-ghost-card small left vx-stripe" data-reveal><img src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=480&q=75" alt="Streetwear detail" loading="lazy" /></figure>
        <figure className="vx-ghost-card big vx-stripe" data-reveal><img src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=700&q=75" alt="Off Grid campaign portrait" loading="lazy" /></figure>
        <figure className="vx-ghost-card small right vx-stripe" data-reveal><img src="https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=480&q=75" alt="Outerwear detail" loading="lazy" /></figure>
        <Reveal as="p" className="vx-ghost-note left" delay={200}>Performance-driven gear for men and women — built for summer heat and winter chill.</Reveal>
        <Reveal as="div" className="vx-ghost-note right" delay={300}><p>Stay warm, stay fit. Our essentials blend comfort with flexibility to keep you going in the toughest conditions.</p><button type="button" className="vx-link" onClick={() => navigate("/lookbook")}>VIEW THE LOOKBOOK <ArrowUpRight size={14} /></button></Reveal>
      </div>
    </section>

    <section className="vx-picks" id="categories">
      <div className="vx-sec-head">
        <div><Reveal as="span" className="vx-eyebrow">OUR TOP PICKS</Reveal><SplitHeading className="vx-h2" lines={["BUILT AROUND", "YOUR ROTATION!"]} /></div>
        <Reveal as="p" className="vx-sec-note" delay={250}>Discover the best of our collection — designed to power your wardrobe all year round.</Reveal><button type="button" className="vx-link" onClick={() => navigate("/categories")}>SEE ALL CATEGORIES <ArrowUpRight size={14} /></button>
      </div>
      <div className="vx-picks-grid">
        {[["TEES", "T-SHIRTS", 0], ["SHIRTS", "SHIRTS", 1], ["BOTTOMS", "BOTTOMS", 2], ["HOODIES", "HOODIES", 3]].map(([title, cat, i]) => (
          <Reveal as="button" type="button" className="vx-pick" delay={i * 90} key={title} onClick={() => { setActiveCategory(cat); scroll("shop"); }}>
            <img src={products[i]?.image || PRODUCTS[i]?.image} alt={title} loading="lazy" decoding="async" />
            <span className="vx-pick-index">0{i + 1} / CATEGORY</span>
            <strong>{title}</strong>
            <span className="vx-pick-btn">SHOP NOW <ArrowUpRight size={14} /></span>
          </Reveal>
        ))}
      </div>
    </section>

    <div id="showcase"><ScrollShowcase items={products.filter((p) => p.image).slice(0, 6)} onOpen={(p) => navigate(productUrl(p))} words="FRESH FITS FOR YOUR NEXT DROP" /></div>
    <section className="vx-shop shop" id="shop">
      <div className="vx-shop-head"><Reveal as="span" className="vx-eyebrow">NEW ARRIVAL</Reveal><SplitHeading className="vx-h2 center" lines={["FRESH FITS FOR YOUR", { em: "NEXT DROP!" }]} /><Reveal as="span" className="vx-eyebrow right">ALL PRODUCTS</Reveal></div>
      <ProductDiscovery products={products} add={addCart} wishlist={wishlist} toggle={toggleWishlist} initialCategory={activeCategory} searchText={searchText} setSearchText={setSearchText} />
    </section>
    {recentlyViewed.length > 0 && <section className="recently-viewed section"><div className="recently-viewed-head"><div><span>YOUR BROWSING HISTORY</span><h2>BACK IN YOUR <em>ROTATION.</em></h2></div><button type="button" onClick={() => setRecentlyViewed([])}>CLEAR HISTORY <X size={14}/></button></div><div className="recently-viewed-grid">{recentlyViewed.slice(0,4).map((p) => <div key={p.id} className="recently-viewed-card"><button type="button" className="recently-viewed-image" onClick={() => navigate(productUrl(p))}><img src={p.image} alt={p.name} loading="lazy"/><span>VIEW AGAIN <ArrowUpRight size={14}/></span></button><div><span>{p.category || "THE OFF GRID"}</span><strong>{p.name}</strong><b>₹{Number(p.price || 0).toLocaleString("en-IN")}</b></div></div>)}</div></section>}
    <section className="vx-duo">
      <div className="vx-sec-head">
        <div><Reveal as="span" className="vx-eyebrow">THE ROTATION, REWORKED</Reveal><SplitHeading className="vx-h2" lines={["GOOD PIECES.", { em: "NO RULES." }]} /></div>
        <Reveal as="p" className="vx-sec-note" delay={250}>Build a wardrobe that feels like you — one considered piece at a time.</Reveal>
      </div>
      <div className="vx-duo-grid">
        <Reveal as="button" type="button" className="vx-duo-card" onClick={() => { setActiveCategory("T-SHIRTS"); scroll("shop"); }}><img src="https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=75" alt="Everyday essentials" loading="lazy" /><span className="vx-duo-tag">EVERYDAY ESSENTIALS</span><strong>THE<br />FOUNDATION</strong><span className="vx-pick-btn">SHOP TEES <ArrowUpRight size={14} /></span></Reveal>
        <Reveal as="button" type="button" className="vx-duo-card" delay={140} onClick={() => { setActiveCategory("BOTTOMS"); scroll("shop"); }}><img src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=75" alt="Streetwear styling" loading="lazy" /><span className="vx-duo-tag">MAKE IT YOURS</span><strong>OWN<br />THE LOOK</strong><span className="vx-pick-btn">SHOP BOTTOMS <ArrowUpRight size={14} /></span></Reveal>
      </div>
    </section>

    <section className="vx-statement">
      <div className="vx-statement-word" aria-hidden="true">OFF THE GRID</div>
      <SplitHeading className="vx-statement-title" lines={["OWN YOUR", { em: "ORDINARY." }]} />
      <Reveal as="p" delay={300}>Good style isn't loud. It just knows what it is.</Reveal>
      <Reveal delay={400}><button type="button" className="vx-pill dark" onClick={() => scroll("shop")}>FIND YOUR NEXT EVERYDAY PIECE <ArrowUpRight size={15} /></button></Reveal>
    </section>

    <section className="vx-journal journal" id="journal">
      <figure className="vx-journal-img vx-stripe" data-reveal><img src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=75" alt="The Off Grid journal" loading="lazy" /></figure>
      <div className="vx-journal-copy">
        <Reveal as="span" className="vx-eyebrow">JOURNAL</Reveal>
        <SplitHeading className="vx-h2" lines={["THE OFF GRID", { em: "STATE OF MIND." }]} />
        <Reveal as="p" delay={250}>Style is not about following a formula. It's about building a uniform that feels like you.</Reveal>
        <Reveal delay={350}><button type="button" className="vx-pill dark" onClick={() => navigate("/journal")}>READ THE JOURNAL <ArrowUpRight size={15} /></button></Reveal>
      </div>
    </section>

    <section className="vx-news newsletter">
      <div className="vx-news-card">
        <div><Reveal as="span" className="vx-eyebrow">STAY IN THE LOOP</Reveal><SplitHeading className="vx-h2" lines={["DON'T MISS", { em: "THE DROP." }]} /></div>
        <form onSubmit={handleNewsletterSubmit}><label htmlFor="vx-news-email">EMAIL ADDRESS</label><div><input id="vx-news-email" type="email" required placeholder="YOUR EMAIL" value={newsletterEmail} onChange={(e) => setNewsletterEmail(e.target.value)} /><button type="submit" disabled={newsletterStatus === "loading"} aria-label="Subscribe"><ArrowRight /></button></div>{newsletterStatus === "success" && <small>YOU'RE ON THE LIST.</small>}{newsletterStatus === "error" && <small>COULD NOT SUBSCRIBE. TRY AGAIN.</small>}</form>
      </div>
    </section>
    <footer><div className="footer-grid"><div className="footer-brand"><small>THE</small><strong>OFF<em>GRID</em></strong><p>Independent clothing for independent minds.</p></div><div><h4>SHOP</h4><button onClick={() => { setActiveCategory("ALL"); scroll("shop"); }}>ALL PRODUCTS</button>{[...new Set(products.map((p) => p.category).filter(Boolean))].map((cat) => <button key={cat} onClick={() => { setActiveCategory(cat); scroll("shop"); }}>{cat}</button>)}</div><div><h4>ACCOUNT</h4><button onClick={() => navigate("/account")}>MY ACCOUNT</button><button onClick={() => navigate("/orders")}>ORDERS</button><button onClick={() => navigate("/wishlist")}>WISHLIST</button><button onClick={() => navigate("/gift-cards")}>GIFT CARDS</button></div><div><h4>SUPPORT</h4><button onClick={() => navigate("/contact")}>CONTACT US</button><button onClick={() => navigate("/faq")}>FAQ</button><button onClick={() => navigate("/shipping-policy")}>SHIPPING POLICY</button><button onClick={() => navigate("/returns-policy")}>RETURN & REFUND POLICY</button><button onClick={() => navigate("/cancellation-policy")}>CANCELLATION POLICY</button></div><div><h4>LEGAL</h4><button onClick={() => navigate("/privacy-policy")}>PRIVACY POLICY</button><button onClick={() => navigate("/delete-account")}>DELETE ACCOUNT</button><button onClick={() => navigate("/cookie-policy")}>COOKIE POLICY</button><button onClick={() => navigate("/terms-of-service")}>TERMS & CONDITIONS</button><button onClick={() => navigate("/lookbook")}>LOOKBOOK</button><button onClick={() => navigate("/journal")}>JOURNAL</button><a href="https://instagram.com/theoffgrid.in" target="_blank" rel="noreferrer"><Instagram size={16}/> INSTAGRAM</a><a href="https://youtube.com" target="_blank" rel="noreferrer"><Youtube size={16}/> YOUTUBE</a></div></div><div className="footer-trust"><span>SECURE PAYMENTS</span><span>UPI · CARDS · NET BANKING · COD</span><span>EASY RETURNS</span><span>SHIPS ACROSS INDIA</span></div><div className="footer-bottom"><span>© 2026 THE OFF GRID</span><span>MADE FOR YOU.</span></div></footer>
    {cart.length > 0 && <button className="floating-bag" type="button" onClick={() => setCartOpen(true)}><ShoppingBag size={17}/> BAG · {cart.reduce((t, i) => t + Number(i.qty || 1), 0)}</button>}
    {String(import.meta.env.VITE_WHATSAPP_NUMBER || "").replace(/\D/g, "") && <a className="floating-whatsapp" href={`https://wa.me/${String(import.meta.env.VITE_WHATSAPP_NUMBER).replace(/\D/g, "")}?text=${encodeURIComponent("Hi, I have a question about my order")}`} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M17.6 6.3A8.86 8.86 0 0 0 12.05 3.8a8.94 8.94 0 0 0-7.7 13.4L3 21l3.9-1.3a8.9 8.9 0 0 0 5.14 1.6h.01a8.94 8.94 0 0 0 8.94-8.94A8.86 8.86 0 0 0 17.6 6.3ZM12.05 19.5a7.4 7.4 0 0 1-3.78-1.03l-.27-.16-2.32.77.78-2.27-.17-.29a7.44 7.44 0 1 1 13.83-3.85 7.45 7.45 0 0 1-7.44 6.83Zm4.08-5.57c-.22-.11-1.32-.65-1.53-.73-.2-.08-.35-.11-.5.11-.15.22-.58.73-.71.87-.13.15-.26.16-.48.05-.22-.11-.94-.35-1.79-1.11-.66-.59-1.11-1.32-1.24-1.54-.13-.22-.01-.34.1-.45.1-.1.22-.26.33-.39.11-.13.15-.22.22-.37.07-.15.04-.28-.02-.39-.06-.11-.5-1.21-.69-1.65-.18-.44-.37-.38-.5-.38-.13 0-.28-.02-.43-.02-.15 0-.39.06-.6.28-.2.22-.79.77-.79 1.87 0 1.1.81 2.17.92 2.32.11.15 1.6 2.44 3.88 3.42.54.23.97.37 1.3.48.55.17 1.04.15 1.44.09.44-.07 1.32-.54 1.5-1.06.19-.52.19-.96.13-1.06-.06-.09-.2-.15-.42-.26Z"/></svg></a>}
    <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} cart={cart} setCart={setCart} user={user} />
  </div>;
}

function Category({ title, number, image, click }) { return <button type="button" className="category" onClick={click}><img src={image} alt={title} loading="lazy" decoding="async" /><div className="category-overlay"></div><div className="category-info"><span>{number} / CATEGORY <ArrowRight size={13}/></span><h3>{title}</h3></div></button>; }
