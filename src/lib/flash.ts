const FLASH_KEY = "seatnest:flash";
const DEMO_ADMIN_KEY = "seatnest:demo-admin";

/** One-shot message handed to the next page (e.g. "Email verified. Sign in to continue."). */
export function setFlash(message: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(FLASH_KEY, message);
  } catch {
    // Storage can be blocked (private mode); the message simply won't show.
  }
}

export function consumeFlash(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const message = window.sessionStorage.getItem(FLASH_KEY);
    if (message) window.sessionStorage.removeItem(FLASH_KEY);
    return message;
  } catch {
    return null;
  }
}

export function setDemoAdminFlag(on: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (on) window.sessionStorage.setItem(DEMO_ADMIN_KEY, "1");
    else window.sessionStorage.removeItem(DEMO_ADMIN_KEY);
  } catch {
    // ignore
  }
}

export function readDemoAdminFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(DEMO_ADMIN_KEY) === "1";
  } catch {
    return false;
  }
}
