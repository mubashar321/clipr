import assert from "node:assert/strict";
import { test } from "node:test";
import { maskSecret } from "../lib/mask.js";
import { secretType } from "../lib/sensitive.js";

test("passwords show only their first few characters", () => {
  assert.equal(maskSecret("$Tribeawl2026!", "password"), "$Tri••••••");
  assert.equal(maskSecret("ab12", "password"), "a••••••");
});

test("cards show their last four digits", () => {
  assert.equal(maskSecret("4242 4242 4242 4242", "card"), "•••• 4242");
});

test("masks never reveal the length", () => {
  assert.ok(maskSecret("Short1!xx", "password").endsWith("••••••"));
  assert.equal(maskSecret("A-much-longer-Passw0rd!", "password"), "A-mu••••••");
  assert.ok(maskSecret("-----BEGIN RSA PRIVATE KEY-----\nabc", "key").startsWith("Private key"));
});

test("secret types are told apart", () => {
  assert.equal(secretType("4242 4242 4242 4242"), "card");
  assert.equal(secretType("ghp_abcdefghijklmnopqrstuvwxyz0123456789"), "key");
  assert.equal(secretType("Tr0ub4dor&3x"), "password");
  assert.equal(secretType("hello world"), null);
});
