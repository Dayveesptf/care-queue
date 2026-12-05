import test from "node:test";
import assert from "node:assert/strict";
import { normalizeEmail, isValidEmail, validatePassword, cleanText } from "../src/utils/validation.js";

test("normalizes email by trimming and lowercasing", () => {
  assert.equal(normalizeEmail("  DAVID@Example.COM "), "david@example.com");
});

test("validates email shape and maximum length", () => {
  assert.equal(isValidEmail("person@example.com"), true);
  assert.equal(isValidEmail("not-an-email"), false);
  assert.equal(isValidEmail(""), false);
  assert.equal(isValidEmail("a".repeat(250) + "@x.com"), false);
});

test("enforces password length boundaries", () => {
  assert.equal(validatePassword("12345678"), null);
  assert.equal(validatePassword("short"), "Password must contain at least 8 characters");
  assert.equal(validatePassword("x".repeat(129)), "Password must not exceed 128 characters");
  assert.equal(validatePassword(undefined), "Password is required");
});

test("cleans and limits text input", () => {
  assert.equal(cleanText("  Mary   Jane  ", 30), "Mary Jane");
  assert.equal(cleanText("abcdef", 3), "abc");
  assert.equal(cleanText(null), "");
});
