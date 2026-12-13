"use client";

import { useEffect } from "react";
import { hydrateFromSupabase } from "@/lib/storage";

export function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    void hydrateFromSupabase();
  }, []);

  return null;
}
