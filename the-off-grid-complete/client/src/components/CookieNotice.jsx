import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getConsent, setConsent, trackingConfigured } from "../lib/tracking";

// Asks once before analytics and ad pixels load. Not shown when no tracking is configured.
export default function CookieNotice() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  useEffect(() => { if (trackingConfigured && getConsent() === null) setOpen(true); }, []);
  if (!open) return null;
  const choose = (v) => { setConsent(v); setOpen(false); };
  return (
    <div className="cookie-notice" role="dialog" aria-label="Cookie choices">
      <p>We use cookies to understand how the store is used and to show you relevant ads. Essential cookies (your bag and sign-in) are always on. <button type="button" className="cookie-link" onClick={() => navigate("/cookie-policy")}>Cookie policy</button></p>
      <div className="cookie-actions">
        <button type="button" className="cookie-btn ghost" onClick={() => choose("denied")}>ONLY ESSENTIAL</button>
        <button type="button" className="cookie-btn" onClick={() => choose("granted")}>ACCEPT ALL</button>
      </div>
    </div>
  );
}
