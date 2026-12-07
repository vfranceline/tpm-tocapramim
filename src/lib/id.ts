/**
 * Generates a unique id for demo records.
 *
 * `crypto.randomUUID` is only available in secure contexts and in relatively
 * recent browsers. The demo must keep working when the app is opened through
 * an insecure preview URL, an older WebView, or a browser that does not expose
 * the API, so fall back to a timestamp + random suffix.
 */
export function createId(): string {
  const cryptoApi = globalThis.crypto as Crypto | undefined;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") {
    try {
      return cryptoApi.randomUUID();
    } catch {
      // fall through to the non-crypto fallback
    }
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
