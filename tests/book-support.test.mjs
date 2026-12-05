import assert from "node:assert/strict";
import test from "node:test";
import { getSupportConfig } from "../src/lib/book-support.mjs";

test("production is off unless explicitly enabled with a real destination", () => {
  assert.equal(getSupportConfig({}).enabled, false);
  assert.equal(getSupportConfig({ BOOK_SUPPORT_ENABLED: "true" }).enabled, false);
  assert.equal(getSupportConfig({ BOOK_SUPPORT_QR_PATH: "/moi-ca-phe.jpg" }).enabled, false);
  assert.equal(getSupportConfig({ BOOK_SUPPORT_ENABLED: "true", BOOK_SUPPORT_QR_PATH: "/moi-ca-phe.jpg" }).enabled, true);
  assert.equal(getSupportConfig({ BOOK_SUPPORT_ENABLED: "true", BOOK_SUPPORT_QR_PATH: "//other.com/qr.png" }).enabled, false);
});
test("the local preview can be used before production is enabled", () => {
  assert.equal(getSupportConfig({ MODE:"support-preview" }).enabled, true);
  assert.equal(getSupportConfig({ MODE:"production" }).enabled, false);
});
test("only complete, explicitly provided numeric accounts enable copying", () => {
  const config = { BOOK_SUPPORT_BANK:"Bank", BOOK_SUPPORT_RECIPIENT:"Holder", BOOK_SUPPORT_ACCOUNT_NUMBER:"00123456" };
  assert.equal(getSupportConfig(config).account.number, "00123456");
  assert.equal(getSupportConfig({ ...config, BOOK_SUPPORT_ACCOUNT_NUMBER:"ALIAS1234" }).account, null);
  assert.equal(getSupportConfig({ ...config, BOOK_SUPPORT_RECIPIENT:"" }).account, null);
});
