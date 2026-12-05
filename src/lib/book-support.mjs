export const supportPath = "/tap-tho/va-vao-lan-yeu-cuoi/#gui-chut-thuong";

export function getSupportConfig(env) {
  const preview = env.MODE === "support-preview" || env.DEV === true;
  const localQr = (env.BOOK_SUPPORT_QR_PATH ?? "").trim();
  const qr = /^\/[-a-z0-9/_]+\.(?:jpg|jpeg|png|webp)$/i.test(localQr) ? localQr : "";
  const number = (env.BOOK_SUPPORT_ACCOUNT_NUMBER ?? "").trim();
  const bank = (env.BOOK_SUPPORT_BANK ?? "").trim();
  const recipient = (env.BOOK_SUPPORT_RECIPIENT ?? "").trim();
  const account = /^[0-9]{6,32}$/.test(number) && bank && recipient ? { number, bank, recipient } : null;
  const enabled = preview || (env.BOOK_SUPPORT_ENABLED === "true" && Boolean(qr || account));
  return { enabled, preview, qr, account };
}

// Astro resolves each server-side setting at build time. The preview is a
// local build mode; it is never reachable through a query parameter.
export function getSiteSupport() {
  return getSupportConfig({
    MODE: import.meta.env.MODE,
    DEV: import.meta.env.DEV,
    BOOK_SUPPORT_ENABLED: import.meta.env.BOOK_SUPPORT_ENABLED ?? "true",
    BOOK_SUPPORT_QR_PATH: import.meta.env.BOOK_SUPPORT_QR_PATH ?? "/ma-qr-gui-chut-thuong.jpeg",
    BOOK_SUPPORT_ACCOUNT_NUMBER: import.meta.env.BOOK_SUPPORT_ACCOUNT_NUMBER,
    BOOK_SUPPORT_BANK: import.meta.env.BOOK_SUPPORT_BANK,
    BOOK_SUPPORT_RECIPIENT: import.meta.env.BOOK_SUPPORT_RECIPIENT,
  });
}
