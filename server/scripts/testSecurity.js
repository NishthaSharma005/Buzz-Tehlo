import "dotenv/config";
import assert from "node:assert/strict";
import http from "node:http";
import express from "express";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import app from "../app.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { createRateLimiter } from "../middleware/rateLimitMiddleware.js";

async function startServer(expressApp) {
  return new Promise((resolve) => {
    const server = http.createServer(expressApp);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function runTests() {
  // 1. Unit tests for escapeRegex
  assert.equal(escapeRegex("  Bali  "), "Bali");
  assert.equal(escapeRegex("(Bali)+.*$^[a-z]\\"), "\\(Bali\\)\\+\\.\\*\\$\\^\\[a-z\\]\\\\");
  assert.equal(escapeRegex(""), "");
  assert.equal(escapeRegex(null), "");
  assert.equal(escapeRegex("a".repeat(150)).length, 100);
  console.log("PASS 1: escapeRegex escapes metacharacters and caps length");

  // 2. Integration tests for regex-safe search against Atlas-backed app
  await connectDB();
  const { server: appServer, baseUrl: appUrl } = await startServer(app);

  // 3. Isolated rate-limiter test server (no DB writes)
  const rlApp = express();
  const testAuthLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 2,
    message: "Too many authentication attempts. Please try again in 15 minutes.",
  });
  const testContactLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 2,
    message: "Too many contact requests. Please try again in 15 minutes.",
  });
  rlApp.post("/auth/login", testAuthLimiter, (_req, res) => res.status(200).json({ ok: true }));
  rlApp.post("/contact", testContactLimiter, (_req, res) => res.status(201).json({ ok: true }));
  const { server: rlServer, baseUrl: rlUrl } = await startServer(rlApp);

  try {
    // Malformed / ReDoS-style regex queries must return 200 without crashing
    const unsafeHotelRes = await fetch(
      `${appUrl}/api/hotels?q=${encodeURIComponent("[unclosed(regex+.*")}`
    );
    assert.equal(unsafeHotelRes.status, 200);
    const unsafeHotelBody = await unsafeHotelRes.json();
    assert.equal(unsafeHotelBody.count, 0);
    console.log("PASS 2: Hotel search handles unsafe regex input safely (200)");

    // Normal hotel search still works
    const safeHotelRes = await fetch(`${appUrl}/api/hotels?q=Bali`);
    assert.equal(safeHotelRes.status, 200);
    const safeHotelBody = await safeHotelRes.json();
    assert.ok(safeHotelBody.count >= 1);
    console.log("PASS 3: Normal hotel search still returns expected matches");

    // Malformed regex in transport from/to must return 200 without crashing
    const unsafeTransportRes = await fetch(
      `${appUrl}/api/transport?from=${encodeURIComponent("(Tokyo[*")}&to=${encodeURIComponent("Kyoto)+")}`
    );
    assert.equal(unsafeTransportRes.status, 200);
    const unsafeTransportBody = await unsafeTransportRes.json();
    assert.equal(unsafeTransportBody.count, 0);
    console.log("PASS 4: Transport search handles unsafe regex input safely (200)");

    // Normal transport search still works
    const safeTransportRes = await fetch(`${appUrl}/api/transport?type=train&from=Tokyo`);
    assert.equal(safeTransportRes.status, 200);
    const safeTransportBody = await safeTransportRes.json();
    assert.ok(safeTransportBody.count >= 1);
    console.log("PASS 5: Normal transport search still returns expected matches");

    // Rate limiting: 2 allowed, 3rd returns 429 with standardized JSON error
    for (let i = 0; i < 2; i += 1) {
      const okAuth = await fetch(`${rlUrl}/auth/login`, { method: "POST" });
      assert.equal(okAuth.status, 200);
    }
    const blockedAuth = await fetch(`${rlUrl}/auth/login`, { method: "POST" });
    assert.equal(blockedAuth.status, 429);
    const blockedAuthBody = await blockedAuth.json();
    assert.equal(blockedAuthBody.status, "error");
    assert.match(blockedAuthBody.message, /Too many authentication attempts/);
    console.log("PASS 6: Auth rate limiter enforces limit and returns 429 JSON error");

    for (let i = 0; i < 2; i += 1) {
      const okContact = await fetch(`${rlUrl}/contact`, { method: "POST" });
      assert.equal(okContact.status, 201);
    }
    const blockedContact = await fetch(`${rlUrl}/contact`, { method: "POST" });
    assert.equal(blockedContact.status, 429);
    const blockedContactBody = await blockedContact.json();
    assert.equal(blockedContactBody.status, "error");
    assert.match(blockedContactBody.message, /Too many contact requests/);
    console.log("PASS 7: Contact rate limiter enforces limit and returns 429 JSON error");

    console.log("\nALL SECURITY TESTS PASSED!");
  } finally {
    appServer.close();
    rlServer.close();
    await mongoose.connection.close();
  }
}

runTests().catch((err) => {
  console.error("Security verification failed:", err);
  process.exit(1);
});
