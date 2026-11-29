import crypto from "node:crypto";
import User from "../models/User.js";
import { generateToken } from "../utils/jwt.js";
import { verifyGoogleIdToken } from "../utils/googleAuth.js";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const PASSWORD_POLICY_MESSAGE =
  "Password must be at least 8 characters and include uppercase, lowercase, number, and special character.";

function buildCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function formatUserResponse(user) {
  return {
    id: user._id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    authProvider: user.authProvider || "local",
    avatar: user.avatar,
    createdAt: user.createdAt,
  };
}

export async function generateUniqueUsername(email = "", name = "") {
  const emailLocal = typeof email === "string" ? email.split("@")[0] : "";
  const safeName = typeof name === "string" ? name : "";
  const rawBase = (emailLocal || safeName || "traveler")
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, "")
    .slice(0, 20);
  const base = rawBase.length >= 3 ? rawBase : `user_${rawBase}`.slice(0, 20);

  if (!(await User.exists({ username: base }))) {
    return base;
  }

  const maxAttempts = 10;
  for (let i = 0; i < maxAttempts; i += 1) {
    const suffix = crypto.randomBytes(3).toString("hex");
    const candidate = `${base.slice(0, 23)}_${suffix}`;
    if (!(await User.exists({ username: candidate }))) {
      return candidate;
    }
  }

  const error = new Error("Unable to generate a unique username. Please try again.");
  error.statusCode = 503;
  throw error;
}

/**
 * POST /api/auth/register
 * Registers a normal user (role is always forced to "user").
 */
export const register = async (req, res, next) => {
  try {
    const { name, username, email, password } = req.body;

    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
      const error = new Error("Name, email, and password are required and must be strings.");
      error.statusCode = 400;
      throw error;
    }

    if (username !== undefined && typeof username !== "string") {
      const error = new Error("Username must be a string.");
      error.statusCode = 400;
      throw error;
    }

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!trimmedName || !normalizedEmail || !password) {
      const error = new Error("Name, email, and password are required.");
      error.statusCode = 400;
      throw error;
    }

    if (!emailRegex.test(normalizedEmail)) {
      const error = new Error("Please provide a valid email address.");
      error.statusCode = 400;
      throw error;
    }

    if (!strongPasswordRegex.test(password)) {
      const error = new Error(PASSWORD_POLICY_MESSAGE);
      error.statusCode = 400;
      throw error;
    }

    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      const error = new Error("An account with this email already exists.");
      error.statusCode = 409;
      throw error;
    }

    let finalUsername = username ? username.trim().toLowerCase() : "";
    const hasCustomUsername = Boolean(finalUsername);

    if (hasCustomUsername) {
      const existingUsername = await User.findOne({ username: finalUsername });
      if (existingUsername) {
        const error = new Error("This username is already taken.");
        error.statusCode = 409;
        throw error;
      }
    } else {
      finalUsername = await generateUniqueUsername(normalizedEmail, trimmedName);
    }

    let user = null;
    const maxCreateAttempts = hasCustomUsername ? 1 : 3;

    for (let attempt = 1; attempt <= maxCreateAttempts; attempt += 1) {
      try {
        user = await User.create({
          name: trimmedName,
          username: finalUsername,
          email: normalizedEmail,
          password,
          role: "user",
        });
        break;
      } catch (err) {
        if (err?.code !== 11000) throw err;

        const dupFields = Object.keys(err.keyPattern || err.keyValue || {});
        if (dupFields.includes("email")) {
          const error = new Error("An account with this email already exists.");
          error.statusCode = 409;
          throw error;
        }

        if (dupFields.includes("username")) {
          if (hasCustomUsername) {
            const error = new Error("This username is already taken.");
            error.statusCode = 409;
            throw error;
          }
          if (attempt < maxCreateAttempts) {
            finalUsername = await generateUniqueUsername(normalizedEmail, trimmedName);
            continue;
          }
          const error = new Error("Unable to allocate a unique username. Please try again.");
          error.statusCode = 409;
          throw error;
        }

        throw err;
      }
    }

    const token = generateToken(user);
    res.cookie("token", token, buildCookieOptions());

    res.status(201).json({
      message: "Registration successful",
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 * Authenticates by email or username + password.
 */
export const login = async (req, res, next) => {
  try {
    const { email, username, identifier, password } = req.body;
    const rawIdentifier =
      identifier !== undefined ? identifier : email !== undefined ? email : username;

    if (typeof rawIdentifier !== "string" || typeof password !== "string") {
      const error = new Error("Email/username and password are required.");
      error.statusCode = 400;
      throw error;
    }

    const loginKey = rawIdentifier.trim().toLowerCase();

    if (!loginKey || !password) {
      const error = new Error("Email/username and password are required.");
      error.statusCode = 400;
      throw error;
    }

    const user = await User.findOne({
      $or: [{ email: loginKey }, { username: loginKey }],
    }).select("+password");

    if (!user) {
      const error = new Error("Invalid credentials.");
      error.statusCode = 401;
      throw error;
    }

    if (!user.password) {
      const error = new Error("This account uses Google Sign-In. Please continue with Google.");
      error.statusCode = 401;
      throw error;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      const error = new Error("Invalid credentials.");
      error.statusCode = 401;
      throw error;
    }

    const token = generateToken(user);
    res.cookie("token", token, buildCookieOptions());

    res.status(200).json({
      message: "Login successful",
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/google
 * Verifies a Google Identity Services ID token, finds or creates the user, and issues app JWT.
 */
export const googleSignIn = async (req, res, next) => {
  try {
    const idToken = req.body.credential || req.body.idToken;
    if (!idToken || typeof idToken !== "string" || !idToken.trim()) {
      const error = new Error("Google ID token (credential) is required.");
      error.statusCode = 400;
      throw error;
    }

    let payload;
    try {
      payload = await verifyGoogleIdToken(idToken.trim());
    } catch (err) {
      if (!err.statusCode) {
        err.statusCode = 401;
        err.message = "Invalid or expired Google ID token.";
      }
      throw err;
    }

    const { sub: googleId, email, email_verified: emailVerified, name, picture } = payload;

    if (!googleId || !email || emailVerified !== true) {
      const error = new Error("Google account email must be verified.");
      error.statusCode = 401;
      throw error;
    }

    const normalizedEmail = email.trim().toLowerCase();
    let user = await User.findOne({ googleId });

    if (!user) {
      const existingByEmail = await User.findOne({ email: normalizedEmail });

      if (existingByEmail) {
        if (existingByEmail.googleId && existingByEmail.googleId !== googleId) {
          const error = new Error("This email is already linked to another Google account.");
          error.statusCode = 409;
          throw error;
        }

        // Never silently link an unverified local password account
        if (!existingByEmail.isEmailVerified) {
          const error = new Error(
            "An account with this email already exists. Please sign in with your password."
          );
          error.statusCode = 409;
          throw error;
        }

        existingByEmail.googleId = googleId;
        if (!existingByEmail.avatar && picture) {
          existingByEmail.avatar = picture;
        }
        user = await existingByEmail.save();
      } else {
        const username = await generateUniqueUsername(normalizedEmail, name);
        user = await User.create({
          name: (name || normalizedEmail.split("@")[0]).trim(),
          username,
          email: normalizedEmail,
          googleId,
          authProvider: "google",
          isEmailVerified: true,
          avatar: picture || "",
          role: "user",
        });
      }
    }

    const token = generateToken(user);
    res.cookie("token", token, buildCookieOptions());

    res.status(200).json({
      message: "Google sign-in successful",
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/logout
 * Clears authentication cookie.
 */
export const logout = (_req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  });

  res.status(200).json({
    message: "Logged out successfully",
  });
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated user profile.
 */
export const getCurrentUser = (req, res) => {
  res.status(200).json({
    user: formatUserResponse(req.user),
  });
};

/**
 * GET /api/auth/users (Admin only)
 * Lists registered users without password hashes.
 */
export const listUsers = async (_req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.status(200).json({
      count: users.length,
      data: users.map(formatUserResponse),
    });
  } catch (error) {
    next(error);
  }
};
