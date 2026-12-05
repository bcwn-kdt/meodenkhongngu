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
