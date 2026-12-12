"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Sends one anonymous "page viewed" signal per page to /api/view. No cookies or storage are used;
 * visitors who ask not to be tracked (Do Not Track / Global Privacy Control) are not counted.
 */
export default function PageViewBeacon() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.doNotTrack === "1" || nav.globalPrivacyControl) return;
    const entry = first.current;
    first.current = false;
    const body = JSON.stringify({ p: pathname, e: entry, r: entry ? document.referrer : "" });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/view", blob)) {
      fetch("/api/view", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
    }
  }, [pathname]);
  return null;
}
