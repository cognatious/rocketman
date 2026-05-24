"use client";

import { useEffect, useState } from "react";
import { isElectronRuntime, isMacDesktop } from "@/lib/platform";

export function usePlatform() {
  const [isElectron] = useState(() => isElectronRuntime());
  const [isMac] = useState(() => isMacDesktop());

  useEffect(() => {
    document.documentElement.classList.toggle("electron-desktop", isElectronRuntime());
  }, [isElectron]);

  return { isElectron, isMac };
}
