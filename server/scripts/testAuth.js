import "dotenv/config";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import { generateUniqueUsername, register } from "../controllers/authController.js";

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
  const noUsernameEmail = `nousername_${suffix}@example.com`;
  const collidingBase = `u${String(suffix).slice(-8)}`;
  const collidingSeedEmail = `${collidingBase}@seed.example.com`;
  const collidingUsernameEmail = `${collidingBase}@other.example.com`;
  const concurrentEmail1 = `${collidingBase}@c1.example.com`;
  const concurrentEmail2 = `${collidingBase}@c2.example.com`;
  const legacyEmail = `legacy_${suffix}@example.com`;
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

    // 2. Duplicate email & duplicate username error handling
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

    const dupUsernameRes = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Duplicate Username User",
        username: userUsername,
        email: `other_${suffix}@example.com`,
        password: plainPassword,
      }),
    });
    assert.equal(dupUsernameRes.status, 409);
    console.log("PASS 2: Duplicate email and duplicate username rejected with 409");

    // 2b. Registration without username auto-generates a unique username
    const noUsernameRes = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Auto Username Traveler",
        email: noUsernameEmail,
        password: plainPassword,
      }),
    });
    assert.equal(noUsernameRes.status, 201);
    assert.ok(noUsernameRes.body.user?.username, "Username should be auto-generated");
    console.log("PASS 2b: Registration without username auto-generates unique username");

    // 2c. Base username collision + concurrent auto-generated registrations
    const seedCollisionRes = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Seed Base User",
        username: collidingBase,
        email: collidingSeedEmail,
        password: plainPassword,
      }),
    });
    assert.equal(seedCollisionRes.status, 201);

    const collidingRes = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Colliding Base User",
        email: collidingUsernameEmail,
        password: plainPassword,
      }),
    });
    assert.equal(collidingRes.status, 201);
    assert.notEqual(collidingRes.body.user?.username, collidingBase, "Must avoid colliding base username");
    assert.match(
      collidingRes.body.user?.username || "",
      new RegExp(`^${collidingBase}_[a-f0-9]{6}$`),
      "Suffixed username should preserve base format"
    );

    const [conc1, conc2] = await Promise.all([
      request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "Concurrent One",
          email: concurrentEmail1,
          password: plainPassword,
        }),
      }),
      request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "Concurrent Two",
          email: concurrentEmail2,
          password: plainPassword,
        }),
      }),
    ]);
    assert.equal(conc1.status, 201);
    assert.equal(conc2.status, 201);
    assert.notEqual(conc1.body.user.username, conc2.body.user.username);

    // 2d. Unit check: generateUniqueUsername checks every candidate & rejects on exhaustion (no Date.now fallback)
    const origExists = User.exists.bind(User);
    const origFindOne = User.findOne.bind(User);
    const origCreate = User.create.bind(User);
    try {
      let existsChecks = 0;
      User.exists = async () => {
        existsChecks += 1;
        return { _id: "taken" };
      };
      await assert.rejects(
        () => generateUniqueUsername(`exhaust_${suffix}@example.com`, "Exhaust"),
        (err) => err.statusCode === 503
      );
      assert.equal(existsChecks, 11, "Must check base + all 10 candidate suffixes");

      // Simulate E11000 username collision on first User.create, then succeed on retry
      User.exists = async () => null;
      User.findOne = async () => null;
      let createAttempts = 0;
      User.create = async (doc) => {
        createAttempts += 1;
        if (createAttempts === 1) {
          const dupErr = new Error("E11000 duplicate key error");
          dupErr.code = 11000;
          dupErr.keyPattern = { username: 1 };
          throw dupErr;
        }
        return { _id: new mongoose.Types.ObjectId(), ...doc, createdAt: new Date() };
      };
      const mockRes = {
        statusCode: 0,
        body: null,
        cookie() {},
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(payload) {
          this.body = payload;
          return this;
        },
      };
      let nextErr = null;
      await register(
        { body: { name: "Retry User", email: `retry_${suffix}@example.com`, password: plainPassword } },
        mockRes,
        (e) => {
          nextErr = e;
        }
      );
      assert.equal(nextErr, null, "E11000 username collision should be retried, not forwarded as error");
      assert.equal(mockRes.statusCode, 201);
      assert.equal(createAttempts, 2);
    } finally {
      User.exists = origExists;
      User.findOne = origFindOne;
      User.create = origCreate;
    }
    console.log("PASS 2c-2d: Generated username collision checks and E11000 retry handling verified");

    // 3. Invalid input & weak password validation
    const invalidReg = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Bad",
        username: `bad_${suffix}`,
        email: "not-an-email",
        password: plainPassword,
      }),
    });
    assert.equal(invalidReg.status, 400);

    const numericEmailRes = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Numeric Email",
        email: 12345,
        password: plainPassword,
      }),
    });
    assert.equal(numericEmailRes.status, 400, "Numeric email should be rejected with 400");

    const objectNameRes = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: { first: "Obj" },
        email: `objname_${suffix}@example.com`,
        password: plainPassword,
      }),
    });
    assert.equal(objectNameRes.status, 400, "Object-valued name should be rejected with 400");

    const whitespaceNameRes = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "   ",
        email: `wsname_${suffix}@example.com`,
        password: plainPassword,
      }),
    });
    assert.equal(whitespaceNameRes.status, 400, "Whitespace-only name should be rejected with 400");

    const objectPasswordRes = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Obj Password",
        email: `objpw_${suffix}@example.com`,
        password: {},
      }),
    });
    assert.equal(objectPasswordRes.status, 400, "Object-valued password should be rejected with 400");

    const objectUsernameRes = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Obj Username",
        username: { bad: true },
        email: `objuser_${suffix}@example.com`,
        password: plainPassword,
      }),
    });
    assert.equal(objectUsernameRes.status, 400, "Object-valued username should be rejected with 400");

    const numericUsernameRes = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Numeric Username",
        username: 12345,
        email: `numuser_${suffix}@example.com`,
        password: plainPassword,
      }),
    });
    assert.equal(numericUsernameRes.status, 400, "Numeric username should be rejected with 400");

    for (const weakPw of ["123456", "password", "Password1", "Password!", "Pass1!"]) {
      const weakRes = await request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "Weak Pw User",
          email: `weak_${suffix}@example.com`,
          password: weakPw,
        }),
      });
      assert.equal(weakRes.status, 400, `Weak password "${weakPw}" should be rejected with 400`);
    }
    console.log("PASS 3: Invalid email and weak passwords rejected with 400");

    // 3b. Existing user with legacy 6-char password can still log in
    await User.create({
      name: "Legacy User",
      username: `legacy_${suffix}`,
      email: legacyEmail,
      password: "legacy",
      role: "user",
    });
    const legacyLoginRes = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: legacyEmail, password: "legacy" }),
    });
    assert.equal(legacyLoginRes.status, 200);
    console.log("PASS 3b: Existing user with legacy password can still log in (200)");

    // 4. Invalid login credentials & malformed login input
    const badLogin = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: userEmail,
        password: "WrongPassword!",
      }),
    });
    assert.equal(badLogin.status, 401);

    for (const badPayload of [
      { identifier: { $ne: "" }, password: plainPassword },
      { email: 12345, password: plainPassword },
      { username: "   ", password: plainPassword },
      { email: userEmail, password: {} },
    ]) {
      const malformedRes = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(badPayload),
      });
      assert.equal(
        malformedRes.status,
        400,
        `Malformed login payload ${JSON.stringify(badPayload)} should be rejected with 400`
      );
    }
    console.log("PASS 4: Invalid credentials (401) and malformed login inputs (400) rejected");

    // 5. Valid login (email and username)
    const loginRes = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: userEmail,
        password: plainPassword,
      }),
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token, "Login should return JWT");
    const usernameLoginRes = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        username: userUsername,
        password: plainPassword,
      }),
    });
    assert.equal(usernameLoginRes.status, 200);
    assert.ok(usernameLoginRes.body.token, "Username login should return JWT");
    const userToken = loginRes.body.token;
    console.log("PASS 5: Valid email and username login succeeded with JWT");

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
    await User.deleteMany({
      email: {
        $in: [
          userEmail,
          noUsernameEmail,
          collidingSeedEmail,
          collidingUsernameEmail,
          concurrentEmail1,
          concurrentEmail2,
          legacyEmail,
          adminEmail,
        ],
      },
    });
    await mongoose.connection.close();
  }
}

runTests().catch((err) => {
  console.error("Auth verification failed:", err);
  process.exit(1);
});
