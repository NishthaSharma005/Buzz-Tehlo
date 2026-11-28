import "dotenv/config";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:5000";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, body };
}

async function runTests() {
  const suffix = Date.now();
  const userEmail = `traveler_${suffix}@example.com`;
  const userUsername = `traveler_${suffix}`;
  const adminEmail = `admin_${suffix}@example.com`;
  const adminUsername = `admin_${suffix}`;
  const plainPassword = "Password123!";

  try {
    await connectDB();

    // 1. Register normal user (also attempts role escalation to admin -> must stay "user")
    const regRes = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Test Traveler",
        username: userUsername,
        email: userEmail,
        password: plainPassword,
        role: "admin",
      }),
    });
    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.token, "Register should return JWT");
    assert.equal(regRes.body.user.role, "user", "Role must default to user");
    assert.equal(regRes.body.user.password, undefined, "Password must never be returned");

    // Verify password is bcrypt-hashed in MongoDB
    const dbUser = await User.findOne({ email: userEmail }).select("+password");
    assert.ok(dbUser, "User should exist in MongoDB");
    assert.notEqual(dbUser.password, plainPassword, "Password must not be stored in plain text");
    assert.match(dbUser.password, /^\$2[aby]\$/, "Password must be bcrypt-hashed");
    console.log("PASS 1: User registration + bcrypt hashing + role protection");

    // 2. Duplicate email error handling
    const dupRes = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Duplicate User",
        username: `dup_${suffix}`,
        email: userEmail,
        password: plainPassword,
      }),
    });
    assert.equal(dupRes.status, 409);
    console.log("PASS 2: Duplicate email rejected with 409");

    // 3. Invalid input validation
    const invalidReg = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Bad",
        username: `bad_${suffix}`,
        email: "not-an-email",
        password: "123",
      }),
    });
    assert.equal(invalidReg.status, 400);
    console.log("PASS 3: Invalid registration input rejected with 400");

    // 4. Invalid login credentials
    const badLogin = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: userEmail,
        password: "WrongPassword!",
      }),
    });
    assert.equal(badLogin.status, 401);
    console.log("PASS 4: Invalid login credentials rejected with 401");

    // 5. Valid login
    const loginRes = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: userEmail,
        password: plainPassword,
      }),
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token, "Login should return JWT");
    const userToken = loginRes.body.token;
    console.log("PASS 5: Valid login succeeded with JWT");

    // 6. Protected route /api/auth/me without token & with invalid token
    const meNoAuth = await request("/api/auth/me");
    assert.equal(meNoAuth.status, 401);
    const meBadAuth = await request("/api/auth/me", {
      headers: { Authorization: "Bearer invalid.jwt.token" },
    });
    assert.equal(meBadAuth.status, 401);
    console.log("PASS 6: Unauthenticated/invalid-token requests blocked (401)");

    // 7. Protected route /api/auth/me & /api/bookings/my with valid token
    const meOk = await request("/api/auth/me", {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(meOk.status, 200);
    assert.equal(meOk.body.user.email, userEmail);

    const myBookings = await request("/api/bookings/my", {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(myBookings.status, 200);
    console.log("PASS 7: Protected /api/auth/me and /api/bookings/my allowed for authenticated user");

    // 8. Role-based authorization: normal user blocked from admin endpoints (403)
    const userAdminCheck = await request("/api/contact", {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(userAdminCheck.status, 403);
    const userListCheck = await request("/api/auth/users", {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(userListCheck.status, 403);
    console.log("PASS 8: Normal user blocked from admin routes with 403 Forbidden");

    // 9. Create an admin user in DB and verify admin route access (200)
    await User.create({
      name: "Admin User",
      username: adminUsername,
      email: adminEmail,
      password: plainPassword,
      role: "admin",
    });
    const adminLogin = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: adminEmail,
        password: plainPassword,
      }),
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.body.token;

    const adminContactRes = await request("/api/contact", {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminContactRes.status, 200);

    const adminUsersRes = await request("/api/auth/users", {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminUsersRes.status, 200);
    console.log("PASS 9: Admin role authorized for /api/contact and /api/auth/users (200)");

    // 10. Logout clears cookie
    const logoutRes = await request("/api/auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(logoutRes.status, 200);
    console.log("PASS 10: Logout endpoint succeeded (200)");

    // 11. Existing public APIs still work
    const [health, dests, hotels, transport, deals, stories] = await Promise.all([
      request("/api/health"),
      request("/api/destinations"),
      request("/api/hotels"),
      request("/api/transport"),
      request("/api/deals"),
      request("/api/stories"),
    ]);
    assert.equal(health.status, 200);
    assert.equal(dests.status, 200);
    assert.equal(hotels.status, 200);
    assert.equal(transport.status, 200);
    assert.equal(deals.status, 200);
    assert.equal(stories.status, 200);
    console.log("PASS 11: Existing public catalog APIs verified (200)");
  } finally {
    await User.deleteMany({ email: { $in: [userEmail, adminEmail] } });
    await mongoose.connection.close();
  }
}

runTests().catch((err) => {
  console.error("Auth verification failed:", err);
  process.exit(1);
});
