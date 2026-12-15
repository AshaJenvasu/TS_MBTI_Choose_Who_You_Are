/** `window.localStorage` can throw on access (blocked cookies, some private modes). */
export function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
