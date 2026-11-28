import "dotenv/config";
import assert from "node:assert/strict";
import http from "node:http";
import mongoose from "mongoose";
import { OAuth2Client } from "google-auth-library";
import connectDB from "../config/db.js";
import app from "../app.js";
import User from "../models/User.js";

async function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function req(baseUrl, path, options = {}) {
  const { headers: customHeaders, ...rest } = options;
  const res = await fetch(`${baseUrl}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(customHeaders || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function runTests() {
  const suffix = Date.now();
  const googleSub = `google_sub_${suffix}`;
  const googleEmail = `google_user_${suffix}@example.com`;
  const localUnverifiedEmail = `local_unverified_${suffix}@example.com`;
  const localVerifiedEmail = `local_verified_${suffix}@example.com`;

  const origClientId = process.env.GOOGLE_CLIENT_ID;
  const origVerify = OAuth2Client.prototype.verifyIdToken;

  await connectDB();
  const { server, baseUrl } = await startTestServer();

  try {
    // 1. Missing credential -> 400
    const missingRes = await req(baseUrl, "/api/auth/google", {
      method: "POST",
      body: JSON.stringify({}),
    });
    assert.equal(missingRes.status, 400);
    console.log("PASS 1: Missing Google credential rejected with 400");

    // 2. Missing GOOGLE_CLIENT_ID -> 503
    delete process.env.GOOGLE_CLIENT_ID;
    const noConfigRes = await req(baseUrl, "/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential: "some.fake.token" }),
    });
    assert.equal(noConfigRes.status, 503);
    console.log("PASS 2: Unconfigured GOOGLE_CLIENT_ID returns 503");

    // 3. Real OAuth2Client rejects invalid/forged token -> 401
    process.env.GOOGLE_CLIENT_ID = "test-client-id.apps.googleusercontent.com";
    const badTokenRes = await req(baseUrl, "/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential: "invalid.jwt.token" }),
    });
    assert.equal(badTokenRes.status, 401);
    console.log("PASS 3: Invalid Google ID token rejected with 401 by OAuth2Client");

    // Stub OAuth2Client.prototype.verifyIdToken for deterministic payload tests
    let nextPayload = null;
    OAuth2Client.prototype.verifyIdToken = async function () {
      return { getPayload: () => nextPayload };
    };

    // 4. Unverified Google email -> 401
    nextPayload = {
      sub: `unverified_${suffix}`,
      email: `unverified_${suffix}@example.com`,
      email_verified: false,
      name: "Unverified Google User",
    };
    const unverifiedRes = await req(baseUrl, "/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential: "mock-token" }),
    });
    assert.equal(unverifiedRes.status, 401);
    console.log("PASS 4: Unverified Google email rejected with 401");

    // 5. Valid Google token creates user & issues valid app JWT
    nextPayload = {
      sub: googleSub,
      email: googleEmail,
      email_verified: true,
      name: "Google Traveler",
      picture: "https://example.com/avatar.png",
    };
    const okRes = await req(baseUrl, "/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential: "mock-valid-token" }),
    });
    assert.equal(okRes.status, 200);
    assert.ok(okRes.body.token, "Should return app JWT");
    assert.equal(okRes.body.user.email, googleEmail);
    assert.equal(okRes.body.user.authProvider, "google");
    assert.equal(okRes.body.user.role, "user");

    // Verify app JWT works on protected /api/auth/me
    const meRes = await req(baseUrl, "/api/auth/me", {
      headers: { Authorization: `Bearer ${okRes.body.token}` },
    });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, googleEmail);
    console.log("PASS 5: Valid Google token creates user, returns app JWT, and /api/auth/me succeeds");

    // 6. Repeat Google sign-in finds same user (no duplicate)
    const repeatRes = await req(baseUrl, "/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential: "mock-valid-token" }),
    });
    assert.equal(repeatRes.status, 200);
    assert.equal(repeatRes.body.user.id, okRes.body.user.id);
    console.log("PASS 6: Repeat Google sign-in reuses existing account by googleId");

    // 7. Duplicate email with unverified local account -> 409 (never silently link)
    await User.create({
      name: "Local Unverified",
      username: `local_unv_${suffix}`,
      email: localUnverifiedEmail,
      password: "Password123!",
      isEmailVerified: false,
    });
    nextPayload = {
      sub: `sub_unv_${suffix}`,
      email: localUnverifiedEmail,
      email_verified: true,
      name: "Attacker",
    };
    const conflictRes = await req(baseUrl, "/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential: "mock-token" }),
    });
    assert.equal(conflictRes.status, 409);
    const unlinkedUser = await User.findOne({ email: localUnverifiedEmail });
    assert.equal(unlinkedUser.googleId, undefined, "Unverified local account must not be linked");
    console.log("PASS 7: Unverified local account with matching email is NOT silently linked (409)");

    // 8. Verified local account with matching email -> safely links googleId
    await User.create({
      name: "Local Verified",
      username: `local_ver_${suffix}`,
      email: localVerifiedEmail,
      password: "Password123!",
      isEmailVerified: true,
    });
    nextPayload = {
      sub: `sub_ver_${suffix}`,
      email: localVerifiedEmail,
      email_verified: true,
      name: "Local Verified",
    };
    const linkedRes = await req(baseUrl, "/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential: "mock-token" }),
    });
    assert.equal(linkedRes.status, 200);
    const linkedUser = await User.findOne({ email: localVerifiedEmail });
    assert.equal(linkedUser.googleId, `sub_ver_${suffix}`);
    console.log("PASS 8: Verified local account safely links googleId on Google sign-in");

    console.log("\nALL GOOGLE AUTH BACKEND TESTS PASSED (using mocked OAuth2Client for valid payloads)!");
  } finally {
    OAuth2Client.prototype.verifyIdToken = origVerify;
    if (origClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = origClientId;

    await User.deleteMany({
      email: {
        $in: [
          googleEmail,
          localUnverifiedEmail,
          localVerifiedEmail,
          `unverified_${suffix}@example.com`,
        ],
      },
    });
    server.close();
    await mongoose.connection.close();
  }
}

runTests().catch((err) => {
  console.error("Google auth test failed:", err);
  process.exit(1);
});
