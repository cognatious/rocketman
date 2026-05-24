export function isElectronRuntime(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(
    (window as Window & { rocketDesktop?: { isDesktopApp?: boolean } }).rocketDesktop
      ?.isDesktopApp,
  );
}

export function isMacDesktop(): boolean {
  if (typeof window === "undefined") return false;
  const desktop = (window as Window & { rocketDesktop?: { platform?: string } }).rocketDesktop;
  return isElectronRuntime() && desktop?.platform === "darwin";
}
