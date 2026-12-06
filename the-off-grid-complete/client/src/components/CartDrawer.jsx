import React from "react";
import { useNavigate } from "react-router-dom";
import { X, Minus, Plus, Trash2, ArrowRight } from "lucide-react";
import { api } from "../api";
import { CountUp } from "./Effects";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const FREE_SHIPPING_THRESHOLD = 1499;

/*
  Slide-out mini-cart — previously the bag icon jumped straight to the
  full /checkout page with no way to glance at your bag and keep
  browsing. This mirrors the "add to bag without losing your place"
  pattern used across most fashion D2C sites (and matches the
  reference design supplied): a right-side drawer with a free-shipping
  progress bar, per-item quantity controls, and a subtotal that
  defers exact shipping/discount math to the real checkout page.
*/
export default function CartDrawer({ open, onClose, cart, setCart, user }) {
  const navigate = useNavigate();

  const subtotal = cart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1), 0);
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const unavailableItems = cart.filter((item) => Number(item.stock ?? 99) < Number(item.qty || 1) || Number(item.stock ?? 99) <= 0);
  const [syncError, setSyncError] = React.useState("");

  React.useEffect(() => {
    const onSyncError = () => setSyncError("Your bag could not sync with your account. Please retry.");
    const onSyncSuccess = () => setSyncError("");
    window.addEventListener("offgrid-cart-sync-error", onSyncError);
    window.addEventListener("offgrid-cart-sync-success", onSyncSuccess);
    return () => {
      window.removeEventListener("offgrid-cart-sync-error", onSyncError);
      window.removeEventListener("offgrid-cart-sync-success", onSyncSuccess);
    };
  }, []);

  const change = (index, delta) => {
    const item = cart[index];
    if (!item) return;
    setSyncError("");
    const max = Math.max(1, Number(item.stock ?? 99));
    const nextQty = Math.max(1, Math.min(max, Number(item.qty || 1) + delta));
    setCart(cart.map((entry, i) => i === index ? { ...entry, qty: nextQty } : entry));
    if (user?.id) {
      api("/cart/item", {
        method: "PUT",
        body: JSON.stringify({
          product_id: item.id,
          quantity: nextQty,
          selected_size: item.selectedSize || null,
          selected_color: item.selectedColor || null,
        }),
      }).then(() => window.dispatchEvent(new CustomEvent("offgrid-cart-sync-success")))
        .catch(() => {
          setSyncError("Could not sync quantity to your account. Please retry.");
          window.dispatchEvent(new CustomEvent("offgrid-cart-sync-error"));
        });
    }
  };

  const removeItem = (index) => {
    const item = cart[index];
    if (!item) return;
    setCart(cart.filter((_, i) => i !== index));
    if (user?.id && item.cartItemId) {
      api(`/cart/item/${item.cartItemId}`, { method: "DELETE" })
        .then(() => window.dispatchEvent(new CustomEvent("offgrid-cart-sync-success")))
        .catch(() => {
          setSyncError("Could not sync item removal to your account. Please retry.");
          window.dispatchEvent(new CustomEvent("offgrid-cart-sync-error"));
        });
    }
  };

  if (!open) return null;

  return (
    <div className="cart-drawer-overlay" onClick={onClose}>
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Your shopping bag" onClick={(e) => e.stopPropagation()}>
        <div className="cart-drawer-head">
          <div>
            <span>THE OFF GRID</span>
            <h2>YOUR BAG</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close bag"><X size={20} /></button>
        </div>

        <div className="cart-drawer-shipping">
          <span>{remaining > 0 ? `ADD ${money(remaining)} MORE FOR FREE SHIPPING` : "FREE SHIPPING UNLOCKED"}</span>
          <div className="cart-drawer-progress" role="progressbar" aria-label="Free shipping progress" aria-valuemin={0} aria-valuemax={FREE_SHIPPING_THRESHOLD} aria-valuenow={Math.min(subtotal, FREE_SHIPPING_THRESHOLD)}><div style={{ width: `${progress}%` }} /></div>
        </div>

        {syncError && <p className="cart-drawer-note" role="alert">{syncError}</p>}

        <div className="cart-drawer-items">
          {!cart.length ? (
            <div className="cart-drawer-empty">
              <p>YOUR BAG IS EMPTY.</p>
              <button className="text-button" type="button" onClick={() => { onClose(); navigate("/"); }}>KEEP SHOPPING</button>
            </div>
          ) : (
            cart.map((item, index) => (
              <div className="cart-drawer-item" key={`${item.id}-${item.selectedSize || ""}-${item.selectedColor || ""}`}>
                <img src={item.image} alt={item.name} loading="lazy" decoding="async" />
                <div>
                  <strong>{item.name}</strong>
                  {Number(item.stock ?? 99) <= 0 && <span className="cart-drawer-variant" role="alert">OUT OF STOCK</span>}
                  {Number(item.stock ?? 99) > 0 && Number(item.qty || 1) > Number(item.stock ?? 99) && <span className="cart-drawer-variant" role="alert">ONLY {item.stock} LEFT — UPDATE QUANTITY</span>}
                  {(item.selectedSize || item.selectedColor) && (
                    <span className="cart-drawer-variant">
                      {[item.selectedSize && `SIZE ${item.selectedSize}`, item.selectedColor].filter(Boolean).join(" · ")}
                    </span>
                  )}
                  <div className="quantity-line">
                    <button type="button" onClick={() => change(index, -1)} disabled={Number(item.qty || 1) <= 1} aria-label="Decrease quantity"><Minus size={13} /></button>
                    <span>{item.qty || 1}</span>
                    <button type="button" onClick={() => change(index, 1)} disabled={Number(item.qty || 1) >= Number(item.stock ?? 99)} aria-label="Increase quantity"><Plus size={13} /></button>
                    <button type="button" onClick={() => removeItem(index)}><Trash2 size={13} /></button>
                  </div>
                </div>
                <b>{money(Number(item.price) * Number(item.qty || 1))}</b>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="cart-drawer-footer">
            <div className="cart-drawer-subtotal">
              <span>SUBTOTAL</span>
              <b><CountUp value={subtotal} format={money} /></b>
            </div>
            <p className="cart-drawer-note">Shipping calculated at checkout.</p>
            <button
              className="orange-btn cart-drawer-checkout"
              type="button"
              disabled={unavailableItems.length > 0}
              onClick={() => { if (unavailableItems.length) return; onClose(); navigate("/checkout"); }}
            >
              {unavailableItems.length ? "UPDATE UNAVAILABLE ITEMS" : "PROCEED TO CHECKOUT"} <ArrowRight size={16} />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
