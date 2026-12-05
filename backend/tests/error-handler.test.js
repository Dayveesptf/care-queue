import test from "node:test";
import assert from "node:assert/strict";
import { errorHandler, notFound } from "../src/middleware/error.middleware.js";

function responseMock() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

test("maps duplicate key errors to conflict without leaking internals", () => {
  const res = responseMock();
  errorHandler({ code: 11000, keyValue: { email: "secret@example.com" } }, {}, res, () => {});
  assert.equal(res.statusCode, 409);
  assert.deepEqual(res.body, { message: "A record with this information already exists" });
  assert.equal(JSON.stringify(res.body).includes("secret@example.com"), false);
});

test("does not expose stack traces for server errors", () => {
  const res = responseMock();
  errorHandler({ message: "database password details", stack: "private stack", statusCode: 500 }, {}, res, () => {});
  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, { message: "Internal server error" });
});

test("returns a concise not-found response", () => {
  const res = responseMock();
  notFound({ method: "GET", path: "/api/missing" }, res, () => {});
  assert.equal(res.statusCode, 404);
  assert.deepEqual(res.body, { message: "Route not found: GET /api/missing" });
});
