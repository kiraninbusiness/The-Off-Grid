import OrderNotes from "../components/OrderNotes";
import AdminToday from "../components/AdminToday";
import StaffDesk from "../components/StaffDesk";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Package,
  ShoppingBag,
  IndianRupee,
  Clock3,
  Pencil,
  Trash2,
  Truck,
  CheckCircle2,
  XCircle,
  UserRound,
  MapPin,
  RefreshCw,
  Plus,
  Search,
  AlertTriangle,
  Boxes,
  TrendingUp,
  Eye,
  RotateCcw,
  X
} from "lucide-react";
import { api, apiUpload } from "../api";
import AdminExtras from "../components/AdminExtras";
import { openSlipWindow, fillSlip } from "../lib/packingSlip";
import { downloadCsv } from "../lib/csv";
import AdminCreators from "../components/AdminCreators";

const empty = {
  name: "",
  description: "",
  category: "Essentials",
  gender: "Unisex",
  size: "M",
  condition: "New Arrival",
  price: "",
  old_price: "",
  image: "",
  extraImages: "",
  stock: 1,
  color: "",
  fit: "",
  video: "",
  material: "",
  care_instructions: "",
  model_details: "",
  model_height_cm: "",
  model_wears_size: "",
  fabric_gsm: "",
  fabric_composition: "",
  meta_title: "",
  meta_description: "",
  size_chart: []
};

const money = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN")}`;

const categories = [
  "Essentials",
  "Streetwear",
  "Casual",
  "Jackets"
];

const genders = [
  "Unisex",
  "Men",
  "Women"
];

const conditions = [
  "New Arrival",
  "Bestseller",
  "Limited Edition",
  "Restocked"
];

/* ================================
   STATUS BADGE
================================ */

function StatusBadge({ status }) {
  const icons = {
    pending: Clock3,
    processing: Package,
    shipped: Truck,
    delivered: CheckCircle2,
    cancelled: XCircle
  };

  const Icon = icons[status] || Clock3;

  return (
    <span className={`admin-status status-${status}`}>
      <Icon size={14} />
      {status}
    </span>
  );
}

/* ================================
   ORDER PROGRESS
================================ */

function OrderProgress({ status }) {
  if (status === "cancelled") {
    return (
      <div className="admin-cancelled">
        <XCircle size={18} />
        Order cancelled
      </div>
    );
  }

  const steps = [
    ["pending", "Placed"],
    ["processing", "Processing"],
    ["shipped", "Shipped"],
    ["out_for_delivery", "Out for delivery"],
    ["delivered", "Delivered"]
  ];

  const current = steps.findIndex(
    ([key]) => key === status
  );

  return (
    <div className="admin-progress">
      {steps.map(([key, label], index) => (
        <React.Fragment key={key}>
          <div
            className={
              index <= current
                ? "progress-item active"
                : "progress-item"
            }
          >
            <div className="progress-dot">
              {index < current ? (
                <CheckCircle2 size={14} />
              ) : (
                index + 1
              )}
            </div>

            <span>{label}</span>
          </div>

          {index < steps.length - 1 && (
            <div
              className={
                index < current
                  ? "progress-line active"
                  : "progress-line"
              }
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

/* ================================
   ADMIN
================================ */

export default function Admin({ user }) {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [moreBusy, setMoreBusy] = useState(false);
  const [coupons, setCoupons] = useState([]);

  const [picked, setPicked] = useState([]);
  const [orderRange, setOrderRange] = useState("all");
  const [productSearch, setProductSearch] =
    useState("");

  const [productCategory, setProductCategory] =
    useState("All");

  const [stockFilter, setStockFilter] =
    useState("All");

  const [orderSearch, setOrderSearch] =
    useState("");

  const [orderFilter, setOrderFilter] =
    useState("All");

  const [f, setF] = useState(empty);

  const [editing, setEditing] =
    useState(null);

  const [err, setErr] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [busy, setBusy] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [uploadingImage, setUploadingImage] = useState(false);
  const imageFileRef = useRef(null);
  const extraImageFileRef = useRef(null);
  const videoFileRef = useRef(null);

  async function handleFileUpload(e, targetField) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingImage(true);
    setErr("");
    try {
      const { url } = await apiUpload(file);
      if (targetField === "extraImages") {
        setF((cur) => ({ ...cur, extraImages: cur.extraImages ? `${cur.extraImages}\n${url}` : url }));
      } else {
        setF((cur) => ({ ...cur, [targetField]: url }));
      }
    } catch (e) {
      setErr(e.message || "Upload failed.");
    } finally {
      setUploadingImage(false);
    }
  }

  /* ================================
     COUPON FORM STATE
  ================================ */

  const emptyCoupon = {
    code: "",
    type: "percent",
    value: "",
    min_order: "0",
    max_discount: "",
    usage_limit: "",
    starts_at: "",
    expires_at: "",
    is_public: false,
    app_only: false,
    min_tier: ""
  };

  const [couponForm, setCouponForm] =
    useState(emptyCoupon);

  const [couponBusy, setCouponBusy] =
    useState(false);

  const [couponErr, setCouponErr] =
    useState("");

  /* ================================
     LOAD DATA
  ================================ */

  const ORDER_PAGE = 50;
  function orderQuery(offset, limit = ORDER_PAGE) {
    const p = new URLSearchParams({ limit: String(limit), offset: String(offset) });
    if (orderSearch.trim()) p.set("q", orderSearch.trim());
    if (orderFilter !== "All") p.set("status", orderFilter);
    if (orderRange !== "all") p.set("range", orderRange);
    return `?${p.toString()}`;
  }
  async function loadMoreOrders() {
    setMoreBusy(true);
    try {
      const more = await api(`/orders${orderQuery(orders.length)}`);
      const list = Array.isArray(more) ? more : [];
      setOrders((cur) => [...cur, ...list.filter((o) => !cur.some((x) => x.id === o.id))]);
      setHasMore(list.length === ORDER_PAGE);
    } catch (e) {
      setErr(e?.message || "Could not load more orders.");
    }
    setMoreBusy(false);
  }

  async function load() {
    try {
      setLoading(true);
      setErr("");

      const [
        productData,
        orderData,
        couponData
      ] = await Promise.all([
        api("/products"),
        api(`/orders${orderQuery(0)}`),
        api("/coupons")
      ]);
      api("/orders/summary").then(setSummary).catch(() => setSummary(null));

      setProducts(
        Array.isArray(productData)
          ? productData
          : []
      );

      setOrders(
        Array.isArray(orderData)
          ? orderData
          : []
      );
      setHasMore(Array.isArray(orderData) && orderData.length === ORDER_PAGE);

      setCoupons(
        Array.isArray(couponData)
          ? couponData
          : []
      );
    } catch (e) {
      setErr(
        e?.message ||
          "Unable to load admin data."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user?.role === "admin") {
      load();
    }
  }, [user]);

  // Search, status and date filters run on the server; reload the first page when they change.
  const firstFilterRun = useRef(true);
  useEffect(() => {
    if (firstFilterRun.current) { firstFilterRun.current = false; return undefined; }
    if (user?.role !== "admin") return undefined;
    const t = setTimeout(async () => {
      try {
        const rows = await api(`/orders${orderQuery(0)}`);
        const list = Array.isArray(rows) ? rows : [];
        setOrders(list);
        setHasMore(list.length === ORDER_PAGE);
        setPicked([]);
      } catch (e) {
        setErr(e?.message || "Could not search orders.");
      }
    }, 300);
    return () => clearTimeout(t);
  }, [orderSearch, orderFilter, orderRange]);

  /* ================================
     ACCESS CONTROL
  ================================ */

  if (user?.role === "support" || user?.role === "warehouse") return <StaffDesk user={user} />;

  if (user?.role !== "admin") {
    return (
      <main className="page">
        <p className="eyebrow">
          THE OFF GRID
        </p>

        <h1>
          Admin access required.
        </h1>

        <p className="muted">
          Sign in with the administrator
          account to manage the store.
        </p>
      </main>
    );
  }

  /* ================================
     FORM CHANGE
  ================================ */

  const change = (key, value) => {
    setF((current) => ({
      ...current,
      [key]: value
    }));
  };

  /* ================================
     SAVE PRODUCT
  ================================ */

  async function save(e) {
    e.preventDefault();

    setBusy(true);
    setErr("");
    setSuccess("");

    const price = Number(f.price);
    const oldPrice =
      f.old_price === ""
        ? null
        : Number(f.old_price);

    const stock = Number(f.stock);

    if (!f.name.trim()) {
      setErr("Product name is required.");
      setBusy(false);
      return;
    }

    if (!f.image.trim()) {
      setErr("Product image URL is required.");
      setBusy(false);
      return;
    }

    if (price < 0 || Number.isNaN(price)) {
      setErr("Please enter a valid price.");
      setBusy(false);
      return;
    }

    if (
      oldPrice !== null &&
      (oldPrice < 0 ||
        Number.isNaN(oldPrice))
    ) {
      setErr(
        "Please enter a valid original price."
      );
      setBusy(false);
      return;
    }

    if (
      oldPrice !== null &&
      oldPrice <= price
    ) {
      setErr(
        "Original price should be higher than selling price."
      );
      setBusy(false);
      return;
    }

    if (
      stock < 0 ||
      Number.isNaN(stock)
    ) {
      setErr(
        "Stock cannot be negative."
      );
      setBusy(false);
      return;
    }

    try {
      const images = f.extraImages
        .split("\n")
        .map((url) => url.trim())
        .filter(Boolean);

      const { extraImages, ...rest } = f;

      const body = {
        ...rest,
        name: f.name.trim(),
        description:
          f.description.trim(),
        image: f.image.trim(),
        images,
        price,
        old_price: oldPrice,
        stock,
        size_chart: (f.size_chart || []).filter((row) => row.size && String(row.size).trim())
      };

      if (editing) {
        await api(
          `/products/${editing}`,
          {
            method: "PATCH",
            body: JSON.stringify(body)
          }
        );

        setSuccess(
          "Product updated successfully."
        );
      } else {
        await api(
          "/products",
          {
            method: "POST",
            body: JSON.stringify(body)
          }
        );

        setSuccess(
          "Product added successfully."
        );
      }

      setF(empty);
      setEditing(null);

      await load();

      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    } catch (e) {
      setErr(
        e?.message ||
          "Unable to save product."
      );
    } finally {
      setBusy(false);
    }
  }

  /* ================================
     DELETE PRODUCT
  ================================ */

  async function remove(id) {
    const product = products.find(
      (p) => p.id === id
    );

    const confirmed = window.confirm(
      `Delete "${product?.name || "this product"}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setErr("");
      setSuccess("");

      await api(
        `/products/${id}`,
        {
          method: "DELETE"
        }
      );

      if (editing === id) {
        setEditing(null);
        setF(empty);
      }

      setSuccess(
        "Product deleted successfully."
      );

      await load();
    } catch (e) {
      setErr(
        e?.message ||
          "Unable to delete product."
      );
    }
  }

  /* ================================
     COUPONS — CREATE
  ================================ */

  async function saveCoupon(e) {
    e.preventDefault();

    if (!couponForm.code.trim() || !couponForm.value) {
      setCouponErr("Code and value are required.");
      return;
    }

    try {
      setCouponBusy(true);
      setCouponErr("");

      await api("/coupons", {
        method: "POST",
        body: JSON.stringify({
          code: couponForm.code.trim(),
          type: couponForm.type,
          value: Number(couponForm.value),
          min_order: Number(couponForm.min_order) || 0,
          max_discount:
            couponForm.max_discount === ""
              ? null
              : Number(couponForm.max_discount),
          usage_limit:
            couponForm.usage_limit === ""
              ? null
              : Number(couponForm.usage_limit),
          starts_at: couponForm.starts_at || null,
          expires_at: couponForm.expires_at || null,
          is_public: !!couponForm.is_public,
          app_only: !!couponForm.app_only,
          min_tier: couponForm.min_tier || null
        })
      });

      setCouponForm(emptyCoupon);
      await load();
    } catch (e) {
      setCouponErr(
        e?.message || "Unable to create coupon."
      );
    } finally {
      setCouponBusy(false);
    }
  }

  /* ================================
     COUPONS — TOGGLE ACTIVE
  ================================ */

  async function toggleCoupon(coupon) {
    try {
      await api(`/coupons/${coupon.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          active: !coupon.active
        })
      });
      await load();
    } catch (e) {
      setCouponErr(
        e?.message || "Unable to update coupon."
      );
    }
  }

  async function setCouponTier(coupon) {
    const answer = window.prompt("Who can use this coupon? Type silver, gold or black (members at that level and above). Leave empty for everyone.", coupon.min_tier || "");
    if (answer === null) return;
    const tier = answer.trim().toLowerCase();
    if (tier && !["silver", "gold", "black"].includes(tier)) { setCouponErr("Tier must be silver, gold or black."); return; }
    try {
      await api(`/coupons/${coupon.id}`, { method: "PATCH", body: JSON.stringify({ min_tier: tier || null }) });
      await load();
    } catch (e) {
      setCouponErr(e?.message || "Unable to update coupon.");
    }
  }

  async function setLaunchTime(product) {
    const current = product.launch_at ? new Date(product.launch_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "not scheduled";
    const answer = window.prompt(`Launch time in Indian time, as YYYY-MM-DD HH:MM (24-hour), e.g. 2026-12-20 18:00.\nCurrently: ${current}.\nLeave empty to launch now / remove the schedule.`, "");
    if (answer === null) return;
    const text = answer.trim();
    let launch_at = null;
    if (text) {
      const m = text.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}):(\d{2})$/);
      const d = m ? new Date(`${m[1]}T${m[2].padStart(2, "0")}:${m[3]}:00+05:30`) : null;
      if (!d || !Number.isFinite(d.getTime())) { window.alert("Use the format YYYY-MM-DD HH:MM, for example 2026-12-20 18:00."); return; }
      if (d.getTime() < Date.now()) { window.alert("That time is in the past."); return; }
      launch_at = d.toISOString();
    }
    try {
      await api(`/products/${product.id}`, { method: "PATCH", body: JSON.stringify({ launch_at }) });
      await load();
    } catch (e) {
      window.alert(e?.message || "Could not update the launch time.");
    }
  }

  async function setEarlyAccess(product) {
    const tierAnswer = window.prompt("Early access for which members? Type silver, gold or black (that level and above). Leave empty to remove early access.", product.early_access_tier || "gold");
    if (tierAnswer === null) return;
    const tier = tierAnswer.trim().toLowerCase();
    try {
      if (!tier) {
        await api(`/products/${product.id}`, { method: "PATCH", body: JSON.stringify({ early_access_until: null, early_access_tier: null }) });
      } else {
        if (!["silver", "gold", "black"].includes(tier)) { window.alert("Tier must be silver, gold or black."); return; }
        const days = Number(window.prompt("How many days before it opens to everyone?", "2"));
        if (!Number.isFinite(days) || days <= 0 || days > 60) { window.alert("Enter a number of days between 1 and 60."); return; }
        const until = new Date(Date.now() + days * 86400000).toISOString();
        await api(`/products/${product.id}`, { method: "PATCH", body: JSON.stringify({ early_access_until: until, early_access_tier: tier }) });
      }
      await load();
    } catch (e) {
      window.alert(e?.message || "Could not update early access.");
    }
  }

  async function toggleCouponVisibility(coupon) {
    try {
      await api(`/coupons/${coupon.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_public: !coupon.is_public })
      });
      await load();
    } catch (e) {
      setCouponErr(e?.message || "Unable to update coupon.");
    }
  }

  async function toggleCouponAppOnly(coupon) {
    try {
      await api(`/coupons/${coupon.id}`, {
        method: "PATCH",
        body: JSON.stringify({ app_only: !coupon.app_only })
      });
      await load();
    } catch (e) {
      setCouponErr(e?.message || "Unable to update coupon.");
    }
  }

  /* ================================
     COUPONS — DELETE
  ================================ */

  async function removeCoupon(coupon) {
    const confirmed = window.confirm(
      `Delete coupon "${coupon.code}"?`
    );
    if (!confirmed) return;

    try {
      await api(`/coupons/${coupon.id}`, {
        method: "DELETE"
      });
      await load();
    } catch (e) {
      setCouponErr(
        e?.message || "Unable to delete coupon."
      );
    }
  }

  /* ================================
     EDIT PRODUCT
  ================================ */

  function edit(product) {
    setEditing(product.id);

    setF({
      name: product.name || "",
      description:
        product.description || "",
      category:
        product.category || "Essentials",
      gender:
        product.gender || "Unisex",
      size:
        product.size || "M",
      condition:
        product.condition || "New Arrival",
      price:
        product.price ?? "",
      old_price:
        product.old_price ?? "",
      image:
        product.image || "",
      extraImages: Array.isArray(product.images)
        ? product.images.join("\n")
        : "",
      stock:
        product.stock ?? 0,
      color:
        product.color || "",
      fit:
        product.fit || "",
      video: product.video || "",
      material: product.material || "",
      care_instructions: product.care_instructions || "",
      model_details: product.model_details || "",
      model_height_cm: product.model_height_cm ?? "",
      model_wears_size: product.model_wears_size || "",
      fabric_gsm: product.fabric_gsm ?? "",
      fabric_composition: product.fabric_composition || "",
      meta_title: product.meta_title || "",
      meta_description: product.meta_description || "",
      size_chart: Array.isArray(product.size_chart) ? product.size_chart : []
    });

    setErr("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  function duplicate(product) {
    edit(product);
    setEditing(null);
    setF((cur) => ({ ...cur, name: `Copy of ${product.name || ""}`.slice(0, 120) }));
    setSuccess("Duplicated. Change the name, photos or sizes, then save it as a new product.");
  }

  /* ================================
     CANCEL EDIT
  ================================ */

  function cancelEdit() {
    setEditing(null);
    setF(empty);
    setErr("");
    setSuccess("");
  }

  /* ================================
     ORDER STATUS
  ================================ */

  async function status(
    id,
    newStatus
  ) {
    try {
      setErr("");
      setSuccess("");

      const body = { status: newStatus };
      if (newStatus === "shipped") {
        // Optional courier details: shown to the customer in the app and in the shipped email.
        // Press Cancel on any prompt to skip it.
        const courier = window.prompt("Courier name (e.g. Delhivery) — optional:", "");
        const awb = window.prompt("Tracking / AWB number — optional:", "");
        const trackingUrl = window.prompt("Tracking link (https://…) — optional:", "");
        if (courier && courier.trim()) body.courier = courier.trim();
        if (awb && awb.trim()) body.awb = awb.trim();
        if (trackingUrl && trackingUrl.trim()) body.tracking_url = trackingUrl.trim();
      }

      await api(
        `/orders/${id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify(body)
        }
      );

      setSuccess(
        `Order #${id} updated to ${newStatus}.`
      );

      await load();
    } catch (e) {
      setErr(
        e?.message ||
          "Unable to update order."
      );
    }
  }

  // Whole catalogue (or only items at 5 or fewer in stock, lowest first) as a spreadsheet, e.g. to send to a supplier.
  const exportProductsCsv = (lowOnly) => {
    const list = (lowOnly ? products.filter((p) => Number(p.stock) <= 5).sort((x, y) => Number(x.stock) - Number(y.stock)) : products);
    if (!list.length) { setErr(lowOnly ? "Nothing is low on stock right now." : "No products to export."); return; }
    downloadCsv(
      `${lowOnly ? "low-stock" : "products"}-${new Date().toISOString().slice(0, 10)}.csv`,
      ["ID", "Name", "Category", "Price", "Old price", "Stock", "Sizes"],
      list.map((p) => [p.id, p.name, p.category, p.price, p.old_price, p.stock, Array.isArray(p.sizes) ? p.sizes.join(" / ") : p.size]),
    );
  };

  // Mark many orders at once. Each one uses the normal status route, so the usual rules and customer updates apply.
  async function bulkStatus(newStatus) {
    const ids = picked.filter((id) => filteredOrders.some((o) => o.id === id));
    if (!ids.length) return;
    if (!window.confirm(`Mark ${ids.length} order${ids.length === 1 ? "" : "s"} as ${newStatus.replace(/_/g, " ")}? Customers get their usual updates.`)) return;
    let courier = "";
    if (newStatus === "shipped") courier = (window.prompt("Courier name for all selected orders (optional):", "") || "").trim();
    setErr(""); setSuccess("");
    let ok = 0;
    const failed = [];
    for (const id of ids) {
      try {
        const body = { status: newStatus };
        if (courier) body.courier = courier;
        await api(`/orders/${id}/status`, { method: "PATCH", body: JSON.stringify(body) });
        ok += 1;
      } catch { failed.push(id); }
    }
    setPicked(failed);
    if (ok) setSuccess(`${ok} order${ok === 1 ? "" : "s"} marked as ${newStatus.replace(/_/g, " ")}.`);
    if (failed.length) setErr(`Could not update: ${failed.map((i) => "#" + i).join(", ")}. They stay selected so you can check them.`);
    await load();
  }

  async function printSlip(id) {
    const w = openSlipWindow();
    try {
      const o = await api(`/orders/${id}/packing`);
      if (!fillSlip(w, o)) setErr("Your browser blocked the packing slip window. Allow pop-ups for this site and try again.");
    } catch (e) {
      if (w) w.close();
      setErr(e?.message || "Could not open the packing slip.");
    }
  }

  /* ================================
     RESET FILTERS
  ================================ */

  function resetProductFilters() {
    setProductSearch("");
    setProductCategory("All");
    setStockFilter("All");
  }

  function resetOrderFilters() {
    setOrderSearch("");
    setOrderFilter("All");
  }

  /* ================================
     PRODUCT FILTER
  ================================ */

  const filteredProducts =
    useMemo(() => {
      const search =
        productSearch
          .toLowerCase()
          .trim();

      return products.filter((p) => {
        const searchable = `
          ${p.name || ""}
          ${p.category || ""}
          ${p.gender || ""}
          ${p.size || ""}
          ${p.condition || ""}
        `.toLowerCase();

        const matchesSearch =
          !search ||
          searchable.includes(search);

        const matchesCategory =
          productCategory === "All" ||
          p.category === productCategory;

        const stock =
          Number(p.stock || 0);

        const matchesStock =
          stockFilter === "All" ||
          (stockFilter ===
            "In Stock" &&
            stock > 2) ||
          (stockFilter ===
            "Low Stock" &&
            stock > 0 &&
            stock <= 2) ||
          (stockFilter ===
            "Sold Out" &&
            stock === 0);

        return (
          matchesSearch &&
          matchesCategory &&
          matchesStock
        );
      });
    }, [
      products,
      productSearch,
      productCategory,
      stockFilter
    ]);

  /* ================================
     ORDER FILTER
  ================================ */

  // The server already applied search, status and date filters.
  const filteredOrders = orders;

  // Downloads the orders currently shown (after search and status filter) as a spreadsheet file.
  const exportOrdersCsv = async () => {
    let source = filteredOrders;
    try {
      const all = await api(`/orders${orderQuery(0, 5000)}`);
      if (Array.isArray(all)) source = all;
    } catch { /* fall back to what is loaded */ }
    const cell = (v) => {
      let t = String(v ?? "").replace(/\r?\n/g, " ").trim();
      if (/^[=+\-@\t]/.test(t)) t = "'" + t; // stops spreadsheet formulas in customer-typed text
      return `"${t.replace(/"/g, '""')}"`;
    };
    const head = ["Order", "Date", "Status", "Customer", "Email", "Address", "Total", "Payment method", "Payment status"];
    const rows = source.map((o) => [
      o.id, o.created_at ? new Date(o.created_at).toLocaleString("en-IN") : "", o.status, o.name, o.email,
      o.shipping_address, o.total, o.payment_method, o.payment_status,
    ]);
    const csv = "\ufeff" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  /* ================================
     DASHBOARD STATS
  ================================ */

  // Order totals come from the server (all orders), not from the page loaded in the browser.
  const by = summary?.by_status || null;
  const countOf = (st) => (by ? Number(by[st] || 0) : orders.filter((o) => o.status === st).length);
  const revenue = summary ? Number(summary.revenue || 0) : orders.filter((o) => o.status !== "cancelled").reduce((sum, o) => sum + Number(o.total || 0), 0);
  const pending = countOf("pending");
  const processing = countOf("processing");
  const shipped = countOf("shipped");
  const delivered = countOf("delivered");
  const cancelled = countOf("cancelled");
  const totalOrders = summary ? Number(summary.total || 0) : orders.length;

  const totalStock = products.reduce(
    (sum, p) =>
      sum + Number(p.stock || 0),
    0
  );

  const lowStockProducts =
    products.filter(
      (p) =>
        Number(p.stock || 0) > 0 &&
        Number(p.stock || 0) <= 2
    ).length;

  const soldOutProducts =
    products.filter(
      (p) =>
        Number(p.stock || 0) === 0
    ).length;

  const discountedProducts =
    products.filter(
      (p) =>
        Number(p.old_price || 0) >
        Number(p.price || 0)
    ).length;

  /* ================================
     RENDER
  ================================ */

  return (
    <main className="admin-page">

      {/* =================================
          HEADER
      ================================= */}

      <section className="admin-header">

        <div>
          <p className="eyebrow">
            THE OFF GRID · CONTROL CENTER
          </p>

          <h1>
            Admin Dashboard
          </h1>

          <p className="admin-subtitle">
            Manage products, inventory and
            customer orders from one place.
          </p>

          <button
            type="button"
            className="orange-btn"
            style={{ marginTop: 16 }}
            onClick={() => {
              document.getElementById("admin-app-management")?.scrollIntoView({ behavior: "smooth", block: "start" });
              window.dispatchEvent(new CustomEvent("offgrid-admin-open-app"));
            }}
          >
            <Package size={16} /> MOBILE APP MANAGEMENT
          </button>
        </div>

        <div className="admin-header-actions">

          <div className="admin-user">

            <div className="admin-user-icon">
              <UserRound size={20} />
            </div>

            <div>
              <strong>
                {user.name}
              </strong>

              <span>
                Administrator
              </span>
            </div>

          </div>

          <button
            type="button"
            className="admin-refresh"
            onClick={() => {
              document.getElementById("admin-extras")?.scrollIntoView({ behavior: "smooth", block: "start" });
              window.dispatchEvent(new CustomEvent("offgrid-admin-open-app"));
            }}
          >
            <Package size={16} />
            MOBILE APP
          </button>

          <button
            type="button"
            className="admin-refresh"
            onClick={load}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={
                loading
                  ? "spin"
                  : ""
              }
            />

            {loading
              ? "REFRESHING"
              : "REFRESH"}
          </button>

        </div>

      </section>


      {/* =================================
          MESSAGES
      ================================= */}

      {err && (
        <div className="admin-error">
          <XCircle size={18} />
          <span>{err}</span>

          <button
            type="button"
            onClick={() =>
              setErr("")
            }
          >
            <X size={15} />
          </button>
        </div>
      )}

      {success && (
        <div className="admin-success">
          <CheckCircle2 size={18} />
          <span>{success}</span>

          <button
            type="button"
            onClick={() =>
              setSuccess("")
            }
          >
            <X size={15} />
          </button>
        </div>
      )}


      {/* =================================
          MAIN STATS
      ================================= */}

      <AdminToday summary={summary} orders={orders} products={products} />

      <section className="admin-stats">

        <div className="admin-stat-card">

          <div className="admin-stat-icon">
            <ShoppingBag size={20} />
          </div>

          <div>
            <span>ORDERS</span>
            <strong>
              {totalOrders}
            </strong>
            <small>
              Total orders
            </small>
          </div>

        </div>


        <div className="admin-stat-card">

          <div className="admin-stat-icon">
            <Clock3 size={20} />
          </div>

          <div>
            <span>PENDING</span>
            <strong>
              {pending}
            </strong>
            <small>
              Need attention
            </small>
          </div>

        </div>


        <div className="admin-stat-card">

          <div className="admin-stat-icon">
            <Package size={20} />
          </div>

          <div>
            <span>PRODUCTS</span>
            <strong>
              {products.length}
            </strong>
            <small>
              Listed products
            </small>
          </div>

        </div>


        <div className="admin-stat-card">

          <div className="admin-stat-icon">
            <IndianRupee size={20} />
          </div>

          <div>
            <span>REVENUE</span>
            <strong>
              {money(revenue)}
            </strong>
            <small>
              Non-cancelled orders
            </small>
          </div>

        </div>

      </section>


      {/* =================================
          INVENTORY SUMMARY
      ================================= */}

      <section className="admin-mini-stats">

        <div>
          <Boxes size={18} />

          <span>
            TOTAL STOCK
          </span>

          <strong>
            {totalStock}
          </strong>
        </div>


        <div>
          <AlertTriangle size={18} />

          <span>
            LOW STOCK
          </span>

          <strong>
            {lowStockProducts}
          </strong>
        </div>


        <div>
          <XCircle size={18} />

          <span>
            SOLD OUT
          </span>

          <strong>
            {soldOutProducts}
          </strong>
        </div>


        <div>
          <TrendingUp size={18} />

          <span>
            DISCOUNTED
          </span>

          <strong>
            {discountedProducts}
          </strong>
        </div>

      </section>


      {/* =================================
          PRODUCT AREA
      ================================= */}

      <section className="admin-content">

        {/* =================================
            ADD / EDIT PRODUCT
        ================================= */}

        <div className="admin-form-panel">

          <div className="admin-panel-header">

            <div>
              <p className="eyebrow">
                INVENTORY
              </p>

              <h2>
                {editing
                  ? "Edit Product"
                  : "Add Product"}
              </h2>
            </div>

            {editing && (
              <button
                type="button"
                className="admin-text-button"
                onClick={cancelEdit}
              >
                <RotateCcw size={14} />
                Cancel
              </button>
            )}

          </div>


          <form
            className="admin-product-form"
            onSubmit={save}
          >

            <label>
              PRODUCT NAME

              <input
                required
                placeholder="e.g. Oversized Cargo Jacket"
                value={f.name}
                onChange={(e) =>
                  change(
                    "name",
                    e.target.value
                  )
                }
              />
            </label>


            <label>
              IMAGE URL

              <div className="admin-upload-row">
                <input
                  required
                  type="url"
                  placeholder="https://..."
                  value={f.image}
                  onChange={(e) =>
                    change(
                      "image",
                      e.target.value
                    )
                  }
                />
                <button type="button" className="admin-upload-btn" disabled={uploadingImage} onClick={() => imageFileRef.current?.click()}>
                  {uploadingImage ? "..." : "UPLOAD"}
                </button>
                <input ref={imageFileRef} type="file" accept="image/*" hidden onChange={(e) => handleFileUpload(e, "image")} />
              </div>

              {f.image && (
                <div className="admin-image-preview">
                  <img
                    src={f.image}
                    alt="Product preview"
                    onError={(e) => {
                      e.currentTarget.style.display =
                        "none";
                    }}
                  />
                </div>
              )}
            </label>


            <label>
              ADDITIONAL PHOTOS (OPTIONAL)

              <div className="admin-upload-row">
                <textarea
                  placeholder={"One image URL per line\ne.g. back view, close-up of fabric"}
                  rows={3}
                value={f.extraImages}
                onChange={(e) =>
                  change(
                    "extraImages",
                    e.target.value
                  )
                }
              />
                <button type="button" className="admin-upload-btn" disabled={uploadingImage} onClick={() => extraImageFileRef.current?.click()}>
                  {uploadingImage ? "..." : "UPLOAD"}
                </button>
                <input ref={extraImageFileRef} type="file" accept="image/*" hidden onChange={(e) => handleFileUpload(e, "extraImages")} />
              </div>
            </label>


            <label>
              VIDEO URL (OPTIONAL)

              <div className="admin-upload-row">
                <input
                  type="url"
                  placeholder="https://... (mp4/webm)"
                  value={f.video}
                  onChange={(e) => change("video", e.target.value)}
                />
                <button type="button" className="admin-upload-btn" disabled={uploadingImage} onClick={() => videoFileRef.current?.click()}>
                  {uploadingImage ? "..." : "UPLOAD"}
                </button>
                <input ref={videoFileRef} type="file" accept="video/*" hidden onChange={(e) => handleFileUpload(e, "video")} />
              </div>
            </label>

            <div className="admin-two">
              <label>
                MODEL HEIGHT IN CM (OPTIONAL)
                <input type="number" min="100" max="250" placeholder="e.g. 183" value={f.model_height_cm} onChange={(e) => change("model_height_cm", e.target.value)} />
              </label>
              <label>
                SIZE THE MODEL WEARS (OPTIONAL)
                <input placeholder="e.g. M" value={f.model_wears_size} onChange={(e) => change("model_wears_size", e.target.value)} />
              </label>
            </div>

            <div className="admin-two">
              <label>
                FABRIC WEIGHT IN GSM (OPTIONAL)
                <input type="number" min="50" max="1000" placeholder="e.g. 240" value={f.fabric_gsm} onChange={(e) => change("fabric_gsm", e.target.value)} />
              </label>
              <label>
                FABRIC COMPOSITION (OPTIONAL)
                <input placeholder="e.g. 100% combed cotton" value={f.fabric_composition} onChange={(e) => change("fabric_composition", e.target.value)} />
              </label>
            </div>

            <div className="admin-two">
              <label>
                MATERIAL (OPTIONAL)
                <input placeholder="e.g. 240 GSM Cotton" value={f.material} onChange={(e) => change("material", e.target.value)} />
              </label>
              <label>
                MODEL DETAILS (OPTIONAL)
                <input placeholder="e.g. Model is 6'0, wearing size M" value={f.model_details} onChange={(e) => change("model_details", e.target.value)} />
              </label>
            </div>

            <label>
              CARE INSTRUCTIONS (OPTIONAL)
              <textarea rows={2} placeholder="e.g. Machine wash cold, do not bleach, tumble dry low" value={f.care_instructions} onChange={(e) => change("care_instructions", e.target.value)} />
            </label>

            <div className="admin-seo-block">
              <span className="admin-seo-label">SEO (OPTIONAL — falls back to product name/description if left blank)</span>
              <label>
                SEO TITLE
                <input maxLength={70} placeholder={f.name ? `${f.name} | THE OFF GRID` : "SEO title"} value={f.meta_title} onChange={(e) => change("meta_title", e.target.value)} />
              </label>
              <label>
                META DESCRIPTION
                <textarea rows={2} maxLength={160} placeholder="Shown in Google search results — keep it under 160 characters" value={f.meta_description} onChange={(e) => change("meta_description", e.target.value)} />
              </label>
            </div>

            <div className="admin-seo-block">
              <span className="admin-seo-label">SIZE CHART (OPTIONAL — leave empty to use the generic size guide. Measurements in CM; customers can toggle to inches automatically.)</span>
              {f.size_chart.map((row, i) => (
                <div className="admin-size-chart-row" key={i}>
                  <input placeholder="SIZE (e.g. M)" value={row.size || ""} onChange={(e) => {
                    const next = [...f.size_chart]; next[i] = { ...next[i], size: e.target.value }; change("size_chart", next);
                  }} />
                  <input type="number" placeholder="CHEST (CM)" value={row.chest_cm ?? ""} onChange={(e) => {
                    const next = [...f.size_chart]; next[i] = { ...next[i], chest_cm: e.target.value === "" ? null : Number(e.target.value) }; change("size_chart", next);
                  }} />
                  <input type="number" placeholder="LENGTH (CM)" value={row.length_cm ?? ""} onChange={(e) => {
                    const next = [...f.size_chart]; next[i] = { ...next[i], length_cm: e.target.value === "" ? null : Number(e.target.value) }; change("size_chart", next);
                  }} />
                  <input type="number" placeholder="SHOULDER (CM)" value={row.shoulder_cm ?? ""} onChange={(e) => {
                    const next = [...f.size_chart]; next[i] = { ...next[i], shoulder_cm: e.target.value === "" ? null : Number(e.target.value) }; change("size_chart", next);
                  }} />
                  <button type="button" className="admin-size-chart-remove" onClick={() => change("size_chart", f.size_chart.filter((_, idx) => idx !== i))}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <button type="button" className="text-button" onClick={() => change("size_chart", [...f.size_chart, { size: "", chest_cm: null, length_cm: null, shoulder_cm: null }])}>
                <Plus size={13} /> ADD SIZE ROW
              </button>
            </div>


            <div className="admin-two">

              <label>
                SELLING PRICE

                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={f.price}
                  onChange={(e) =>
                    change(
                      "price",
                      e.target.value
                    )
                  }
                />
              </label>


              <label>
                ORIGINAL PRICE

                <input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Optional"
                  value={f.old_price}
                  onChange={(e) =>
                    change(
                      "old_price",
                      e.target.value
                    )
                  }
                />
              </label>

            </div>


            <div className="admin-two">

              <label>
                SIZE

                <input
                  required
                  placeholder="S / M / L / XL"
                  value={f.size}
                  onChange={(e) =>
                    change(
                      "size",
                      e.target.value
                    )
                  }
                />
              </label>


              <label>
                STOCK

                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={f.stock}
                  onChange={(e) =>
                    change(
                      "stock",
                      e.target.value
                    )
                  }
                />
              </label>

            </div>


            <div className="admin-two">

              <label>
                CATEGORY

                <select
                  value={f.category}
                  onChange={(e) =>
                    change(
                      "category",
                      e.target.value
                    )
                  }
                >
                  {categories.map(
                    (category) => (
                      <option
                        key={category}
                        value={category}
                      >
                        {category}
                      </option>
                    )
                  )}
                </select>
              </label>


              <label>
                GENDER

                <select
                  value={f.gender}
                  onChange={(e) =>
                    change(
                      "gender",
                      e.target.value
                    )
                  }
                >
                  {genders.map(
                    (gender) => (
                      <option
                        key={gender}
                        value={gender}
                      >
                        {gender}
                      </option>
                    )
                  )}
                </select>
              </label>

            </div>


            <div className="admin-two">

              <label>
                COLOR

                <input
                  placeholder="e.g. Olive, Black, Rust"
                  value={f.color}
                  onChange={(e) =>
                    change(
                      "color",
                      e.target.value
                    )
                  }
                />
              </label>


              <label>
                FIT

                <select
                  value={f.fit}
                  onChange={(e) =>
                    change(
                      "fit",
                      e.target.value
                    )
                  }
                >
                  <option value="">Not specified</option>
                  <option value="Slim">Slim</option>
                  <option value="Regular">Regular</option>
                  <option value="Relaxed">Relaxed</option>
                  <option value="Oversized">Oversized</option>
                </select>
              </label>

            </div>


            <label>
              PRODUCT TAG

              <select
                value={f.condition}
                onChange={(e) =>
                  change(
                    "condition",
                    e.target.value
                  )
                }
              >
                {conditions.map(
                  (condition) => (
                    <option
                      key={condition}
                      value={condition}
                    >
                      {condition}
                    </option>
                  )
                )}
              </select>
            </label>


            <label>
              DESCRIPTION

              <textarea
                rows="5"
                placeholder="Describe the product, fit, material, details..."
                value={f.description}
                onChange={(e) =>
                  change(
                    "description",
                    e.target.value
                  )
                }
              />
            </label>


            <button
              type="submit"
              disabled={busy}
              className="admin-save-button"
            >
              {busy ? (
                <>
                  <RefreshCw
                    size={16}
                    className="spin"
                  />
                  SAVING...
                </>
              ) : editing ? (
                <>
                  <CheckCircle2 size={16} />
                  SAVE CHANGES
                </>
              ) : (
                <>
                  <Plus size={17} />
                  ADD PRODUCT
                </>
              )}
            </button>

          </form>

        </div>


        {/* =================================
            PRODUCT LIST
        ================================= */}

        <div className="admin-products-panel">

          <div className="admin-panel-header">

            <div>
              <p className="eyebrow">
                YOUR COLLECTION
              </p>

              <h2>
                Products
                <span>
                  {products.length}
                </span>
              </h2>
            </div>

          </div>


          {/* PRODUCT FILTERS */}

          <div className="admin-product-controls">

            <button type="button" className="admin-refresh" onClick={() => exportProductsCsv(false)}>EXPORT PRODUCTS CSV</button>
            <button type="button" className="admin-refresh" onClick={() => exportProductsCsv(true)}>LOW STOCK LIST</button>


            <div className="admin-search-control">

              <Search size={16} />

              <input
                type="search"
                placeholder="Search products..."
                value={productSearch}
                onChange={(e) =>
                  setProductSearch(
                    e.target.value
                  )
                }
              />

            </div>


            <select
              value={productCategory}
              onChange={(e) =>
                setProductCategory(
                  e.target.value
                )
              }
            >
              <option value="All">
                All Categories
              </option>

              {categories.map(
                (category) => (
                  <option
                    key={category}
                    value={category}
                  >
                    {category}
                  </option>
                )
              )}
            </select>


            <select
              value={stockFilter}
              onChange={(e) =>
                setStockFilter(
                  e.target.value
                )
              }
            >
              <option value="All">
                All Stock
              </option>

              <option value="In Stock">
                In Stock
              </option>

              <option value="Low Stock">
                Low Stock
              </option>

              <option value="Sold Out">
                Sold Out
              </option>
            </select>

          </div>


          <div className="admin-product-results">

            <span>
              Showing{" "}
              <strong>
                {filteredProducts.length}
              </strong>{" "}
              of{" "}
              <strong>
                {products.length}
              </strong>{" "}
              products
            </span>

            {(productSearch ||
              productCategory !== "All" ||
              stockFilter !== "All") && (
              <button
                type="button"
                onClick={
                  resetProductFilters
                }
              >
                CLEAR FILTERS
              </button>
            )}

          </div>


          {/* PRODUCT LIST */}

          <div className="admin-product-list">

            {filteredProducts.length === 0 ? (

              <div className="admin-empty">

                <ShoppingBag size={28} />

                <h3>
                  No products found
                </h3>

                <p>
                  Try changing your
                  search or filters.
                </p>

                <button
                  type="button"
                  onClick={
                    resetProductFilters
                  }
                >
                  RESET FILTERS
                </button>

              </div>

            ) : (

              filteredProducts.map(
                (p) => {

                  const stock =
                    Number(
                      p.stock || 0
                    );

                  const price =
                    Number(
                      p.price || 0
                    );

                  const oldPrice =
                    Number(
                      p.old_price || 0
                    );

                  const discount =
                    oldPrice > price
                      ? Math.round(
                          ((oldPrice -
                            price) /
                            oldPrice) *
                            100
                        )
                      : 0;

                  return (
                    <article
                      className={`admin-product-card ${
                        stock === 0
                          ? "admin-product-sold"
                          : ""
                      }`}
                      key={p.id}
                    >

                      <div className="admin-product-image-wrap">

                        <img
                          src={p.image}
                          alt={p.name}
                        />

                        {discount > 0 && (
                          <span className="admin-discount">
                            -{discount}%
                          </span>
                        )}

                      </div>


                      <div className="admin-product-details">

                        <div className="admin-product-title">

                          <h3>
                            {p.name}
                          </h3>

                          <span>
                            {p.category}
                            {" · "}
                            {p.gender}
                            {" · "}
                            {p.size}
                          </span>

                        </div>


                        <strong className="admin-product-price">
                          {money(price)}

                          {oldPrice >
                            price && (
                            <del>
                              {money(
                                oldPrice
                              )}
                            </del>
                          )}
                        </strong>


                        <small
                          className={
                            stock === 0
                              ? "stock sold"
                              : stock <= 2
                              ? "stock low"
                              : "stock good"
                          }
                        >
                          {stock === 0
                            ? "SOLD OUT"
                            : stock <= 2
                            ? `ONLY ${stock} LEFT`
                            : `${stock} IN STOCK`}
                        </small>


                        <div className="admin-product-actions">

                          <button
                            type="button"
                            onClick={() =>
                              edit(p)
                            }
                          >
                            <Pencil
                              size={15}
                            />
                            Edit
                          </button>

                          <button type="button" onClick={() => duplicate(p)}>
                            Duplicate
                          </button>

                          <button type="button" onClick={() => setLaunchTime(p)}>
                            {p.launch_at && new Date(p.launch_at).getTime() > Date.now() ? `Drops ${new Date(p.launch_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : "Schedule drop…"}
                          </button>

                          <button type="button" onClick={() => setEarlyAccess(p)}>
                            {p.early_access ? `Early access: ${p.early_access_tier}` : "Early access…"}
                          </button>


                          <button
                            type="button"
                            className="delete"
                            onClick={() =>
                              remove(p.id)
                            }
                          >
                            <Trash2
                              size={15}
                            />
                            Delete
                          </button>

                        </div>

                      </div>

                    </article>
                  );
                }
              )

            )}

          </div>

        </div>

      </section>


      {/* =================================
          ORDER MANAGEMENT
      ================================= */}

      <section className="admin-orders">

        <div className="admin-orders-header">

          <div>
            <p className="eyebrow">
              ORDER MANAGEMENT
            </p>

            <h2>
              Customer Orders
            </h2>

            <p className="admin-orders-description">
              Track customer purchases and
              update delivery status.
            </p>
          </div>

          <div className="orders-summary">
            <strong>
              {delivered}
            </strong>{" "}
            delivered
          </div>

        </div>


        {/* ORDER CONTROLS */}

        <div className="admin-order-controls">

          <div className="admin-search-control">

            <Search size={16} />

            <input
              type="search"
              placeholder="Search order, customer or email..."
              value={orderSearch}
              onChange={(e) =>
                setOrderSearch(
                  e.target.value
                )
              }
            />

          </div>


          <select
            value={orderFilter}
            onChange={(e) =>
              setOrderFilter(
                e.target.value
              )
            }
          >
            <option value="All">
              All Orders
            </option>

            <option value="pending">
              Pending
            </option>

            <option value="processing">
              Processing
            </option>

            <option value="shipped">
              Shipped
            </option>


            <option value="out_for_delivery">

              Out for delivery

            </option>

            <option value="delivered">
              Delivered
            </option>

            <option value="cancelled">
              Cancelled
            </option>
          </select>

          <select value={orderRange} onChange={(e) => setOrderRange(e.target.value)} aria-label="Order date range">
            <option value="all">All dates</option>
            <option value="today">Today</option>
            <option value="week">Last 7 days</option>
            <option value="month">Last 30 days</option>
          </select>

          <button type="button" className="admin-refresh" onClick={exportOrdersCsv} disabled={!filteredOrders.length}>EXPORT CSV (ALL MATCHING)</button>

          <button type="button" className="admin-refresh" onClick={() => setPicked(picked.length ? [] : filteredOrders.map((o) => o.id))}>{picked.length ? "CLEAR SELECTION" : "SELECT ALL SHOWN"}</button>

          {picked.length > 0 && (
            <div className="admin-bulk-bar" role="group" aria-label="Bulk order actions">
              <b>{picked.length} selected</b>
              <button type="button" onClick={() => bulkStatus("processing")}>PROCESSING</button>
              <button type="button" onClick={() => bulkStatus("shipped")}>SHIPPED</button>
              <button type="button" onClick={() => bulkStatus("out_for_delivery")}>OUT FOR DELIVERY</button>
              <button type="button" onClick={() => bulkStatus("delivered")}>DELIVERED</button>
            </div>
          )}

          {(orderSearch ||
            orderFilter !== "All") && (
            <button
              type="button"
              className="admin-clear-orders"
              onClick={
                resetOrderFilters
              }
            >
              CLEAR
            </button>
          )}

        </div>


        {/* ORDER SUMMARY */}

        <div className="admin-order-summary">

          <span>
            Pending{" "}
            <strong>
              {pending}
            </strong>
          </span>

          <span>
            Processing{" "}
            <strong>
              {processing}
            </strong>
          </span>

          <span>
            Shipped{" "}
            <strong>
              {shipped}
            </strong>
          </span>

          <span>
            Delivered{" "}
            <strong>
              {delivered}
            </strong>
          </span>

          <span>
            Cancelled{" "}
            <strong>
              {cancelled}
            </strong>
          </span>

        </div>


        <div className="admin-order-list">

          {!filteredOrders.length ? (

            <div className="admin-empty">

              <ShoppingBag size={32} />

              <h3>
                No orders found
              </h3>

              <p>
                Customer orders matching
                your filters will appear
                here.
              </p>

            </div>

          ) : (

            filteredOrders.map(
              (o) => (

                <article
                  className="admin-order-card"
                  key={o.id}
                >

                  {/* ORDER HEADER */}

                  <div className="order-card-top">

                    <div className="admin-order-tools">
                      <label className="admin-pick">
                        <input type="checkbox" checked={picked.includes(o.id)} onChange={() => setPicked((cur) => (cur.includes(o.id) ? cur.filter((x) => x !== o.id) : [...cur, o.id]))} aria-label={`Select order ${o.id}`} />
                      </label>
                      <button type="button" className="admin-slip-btn" onClick={() => printSlip(o.id)}>PACKING SLIP</button>
                      <OrderNotes orderId={o.id} />
                    </div>


                    <div className="admin-order-number">

                      <div className="admin-order-icon">
                        <Package
                          size={19}
                        />
                      </div>

                      <div>

                        <span>
                          ORDER
                        </span>

                        <strong>
                          #{o.id}
                        </strong>

                        <small>
                          {o.created_at
                            ? new Date(
                                o.created_at
                              ).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric"
                                }
                              )
                            : "Date unavailable"}
                        </small>

                      </div>

                    </div>


                    <StatusBadge
                      status={
                        o.status
                      }
                    />

                  </div>


                  {/* ORDER INFORMATION */}

                  <div className="admin-order-info">

                    <div>
                      <UserRound
                        size={16}
                      />

                      <span>
                        <small>
                          CUSTOMER
                        </small>

                        <strong>
                          {o.name ||
                            "Customer"}
                        </strong>

                        <em>
                          {o.email ||
                            "Email unavailable"}
                        </em>
                      </span>
                    </div>


                    <div>
                      <MapPin
                        size={16}
                      />

                      <span>
                        <small>
                          DELIVERY ADDRESS
                        </small>

                        <strong>
                          {o.shipping_address ||
                            "Address not available"}
                        </strong>
                      </span>
                    </div>

                    {o.gift_wrap && (
                      <div>
                        <span>
                          <small>PREMIUM PACKAGING (GIFT BOX + CARD)</small>
                          <strong>{o.gift_message ? `Card message: ${o.gift_message}` : "No card message"}</strong>
                        </span>
                      </div>
                    )}


                    <div>
                      <IndianRupee
                        size={16}
                      />

                      <span>
                        <small>
                          ORDER TOTAL
                        </small>

                        <strong>
                          {money(o.total)}
                        </strong>
                      </span>
                    </div>

                  </div>


                  {/* PROGRESS */}

                  <OrderProgress
                    status={
                      o.status
                    }
                  />


                  {/* ORDER FOOTER */}

                  <div className="admin-order-footer">

                    <span>
                      UPDATE ORDER
                    </span>

                    <select
                      value={
                        o.status
                      }
                      onChange={(e) =>
                        status(
                          o.id,
                          e.target.value
                        )
                      }
                    >
                      <option value="pending">
                        Pending
                      </option>

                      <option value="processing">
                        Processing
                      </option>

                      <option value="shipped">
                        Shipped
                      </option>


                      <option value="out_for_delivery">

                        Out for delivery

                      </option>

                      <option value="delivered">
                        Delivered
                      </option>

                      <option value="cancelled">
                        Cancelled
                      </option>
                    </select>

                  </div>

                </article>

              )
            )

          )}

        </div>

      {hasMore && (
          <div style={{ textAlign: "center", margin: "18px 0" }}>
            <button type="button" className="admin-refresh" onClick={loadMoreOrders} disabled={moreBusy}>{moreBusy ? "LOADING…" : `LOAD MORE ORDERS (${orders.length} SHOWN)`}</button>
          </div>
        )}
      </section>


      {/* =================================
          COUPON MANAGEMENT
      ================================= */}

      <section className="admin-content">

        <div className="admin-form-panel">

          <div className="admin-panel-header">
            <div>
              <p className="eyebrow">
                PROMOTIONS
              </p>

              <h2>
                Add Coupon
              </h2>
            </div>
          </div>

          <form
            className="admin-product-form"
            onSubmit={saveCoupon}
          >

            <label>
              COUPON CODE
              <input
                type="text"
                placeholder="e.g. OFFGRID20"
                value={couponForm.code}
                onChange={(e) =>
                  setCouponForm((c) => ({
                    ...c,
                    code: e.target.value.toUpperCase()
                  }))
                }
              />
            </label>

            <div className="admin-two">

              <label>
                DISCOUNT TYPE
                <select
                  value={couponForm.type}
                  onChange={(e) =>
                    setCouponForm((c) => ({
                      ...c,
                      type: e.target.value
                    }))
                  }
                >
                  <option value="percent">Percent off</option>
                  <option value="flat">Flat amount off</option>
                </select>
              </label>

              <label>
                {couponForm.type === "percent"
                  ? "VALUE (%)"
                  : "VALUE (₹)"}
                <input
                  type="number"
                  min="1"
                  value={couponForm.value}
                  onChange={(e) =>
                    setCouponForm((c) => ({
                      ...c,
                      value: e.target.value
                    }))
                  }
                />
              </label>

            </div>

            <div className="admin-two">

              <label>
                MIN. ORDER VALUE (₹)
                <input
                  type="number"
                  min="0"
                  value={couponForm.min_order}
                  onChange={(e) =>
                    setCouponForm((c) => ({
                      ...c,
                      min_order: e.target.value
                    }))
                  }
                />
              </label>

              <label>
                MAX DISCOUNT (₹, optional)
                <input
                  type="number"
                  min="0"
                  placeholder="No cap"
                  value={couponForm.max_discount}
                  onChange={(e) =>
                    setCouponForm((c) => ({
                      ...c,
                      max_discount: e.target.value
                    }))
                  }
                />
              </label>

            </div>

            <div className="admin-two">

              <label>
                USAGE LIMIT (optional)
                <input
                  type="number"
                  min="1"
                  placeholder="Unlimited"
                  value={couponForm.usage_limit}
                  onChange={(e) =>
                    setCouponForm((c) => ({
                      ...c,
                      usage_limit: e.target.value
                    }))
                  }
                />
              </label>

              <label>
                STARTS ON (optional)
                <input
                  type="date"
                  value={couponForm.starts_at}
                  onChange={(e) =>
                    setCouponForm((c) => ({
                      ...c,
                      starts_at: e.target.value
                    }))
                  }
                />
              </label>

              <label>
                EXPIRES ON (optional)
                <input
                  type="date"
                  value={couponForm.expires_at}
                  onChange={(e) =>
                    setCouponForm((c) => ({
                      ...c,
                      expires_at: e.target.value
                    }))
                  }
                />
              </label>

              <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={!!couponForm.is_public}
                  onChange={(e) =>
                    setCouponForm((c) => ({ ...c, is_public: e.target.checked }))
                  }
                />
                SHOW TO CUSTOMERS IN THE APP
              </label>

              <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={!!couponForm.app_only}
                  onChange={(e) =>
                    setCouponForm((c) => ({ ...c, app_only: e.target.checked }))
                  }
                />
                APP ONLY (CANNOT BE USED ON THE WEBSITE)
              </label>

              <label style={{ display: "grid", gap: 4 }}>
                MEMBERS ONLY (OPTIONAL)
                <select
                  value={couponForm.min_tier || ""}
                  onChange={(e) => setCouponForm((c) => ({ ...c, min_tier: e.target.value }))}
                >
                  <option value="">Everyone</option>
                  <option value="silver">Silver and above</option>
                  <option value="gold">Gold and above</option>
                  <option value="black">Black only</option>
                </select>
              </label>

            </div>

            {couponErr && (
              <p className="admin-form-error">
                {couponErr}
              </p>
            )}

            <button
              type="submit"
              className="admin-save-button"
              disabled={couponBusy}
            >
              <Plus size={15} />
              {couponBusy ? "Creating…" : "Create Coupon"}
            </button>

          </form>

        </div>


        <div className="admin-products-panel">

          <div className="admin-panel-header">
            <div>
              <p className="eyebrow">
                {coupons.length} COUPON
                {coupons.length === 1 ? "" : "S"}
              </p>

              <h2>
                All Coupons
              </h2>
            </div>
          </div>

          <div className="admin-product-list">

          {!coupons.length && (
            <div className="admin-empty">
              <p>
                No coupons yet. Create your first one on the left.
              </p>
            </div>
          )}

          {coupons.map((c) => (

            <article
              key={c.id}
              className={`admin-product-card ${!c.active ? "admin-product-sold" : ""}`}
            >

              <div className="admin-product-details">
                <div className="admin-product-title">
                  <strong>{c.code}</strong>
                </div>
                <p className="muted">
                  {c.type === "percent"
                    ? `${c.value}% off`
                    : `₹${c.value} off`}
                  {c.min_order > 0 &&
                    ` · min ₹${c.min_order}`}
                  {c.max_discount &&
                    ` · capped ₹${c.max_discount}`}
                  {c.usage_limit &&
                    ` · ${c.used_count}/${c.usage_limit} used`}
                  {!c.usage_limit &&
                    ` · used ${c.used_count}×`}
                  {c.starts_at && new Date(c.starts_at) > new Date() &&
                    ` · starts ${new Date(c.starts_at).toLocaleDateString("en-IN")}`}
                  {c.expires_at &&
                    ` · expires ${new Date(c.expires_at).toLocaleDateString("en-IN")}`}
                </p>

                <div className="admin-product-actions">

                  <button
                    type="button"
                    onClick={() => toggleCoupon(c)}
                  >
                    {c.active ? "Deactivate" : "Activate"}
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleCouponVisibility(c)}
                  >
                    {c.is_public ? "Hide from app" : "Show in app"}
                  </button>

                  <button type="button" onClick={() => toggleCouponAppOnly(c)}>
                    {c.app_only ? "App only: ON" : "App only: off"}
                  </button>

                  <button type="button" onClick={() => setCouponTier(c)}>
                    {c.min_tier ? `Members: ${c.min_tier}` : "Members only…"}
                  </button>

                  <button
                    type="button"
                    className="delete"
                    onClick={() => removeCoupon(c)}
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>

                </div>
              </div>

            </article>

          ))}

          </div>

        </div>

      </section>

      <AdminCreators />
      <AdminExtras user={user} />
    </main>
  );
}
