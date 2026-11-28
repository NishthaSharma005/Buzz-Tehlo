import crypto from "node:crypto";
import User from "../models/User.js";
import { generateToken } from "../utils/jwt.js";
import { verifyGoogleIdToken } from "../utils/googleAuth.js";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

async function generateUniqueUsername(email, name) {
  const rawBase = (email.split("@")[0] || name || "traveler")
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, "")
    .slice(0, 20);
  const base = rawBase.length >= 3 ? rawBase : `user_${rawBase}`.slice(0, 20);

  const existing = await User.findOne({ username: base });
  if (!existing) return base;

  for (let i = 0; i < 5; i += 1) {
    const suffix = crypto.randomBytes(3).toString("hex");
    const candidate = `${base.slice(0, 23)}_${suffix}`;
    const taken = await User.findOne({ username: candidate });
    if (!taken) return candidate;
  }

  return `user_${Date.now()}`;
}

/**
 * POST /api/auth/register
 * Registers a normal user (role is always forced to "user").
 */
export const register = async (req, res, next) => {
  try {
    const { name, username, email, password } = req.body;

    if (!name || !username || !email || !password) {
      const error = new Error("Name, username, email, and password are required.");
      error.statusCode = 400;
      throw error;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    if (!emailRegex.test(normalizedEmail)) {
      const error = new Error("Please provide a valid email address.");
      error.statusCode = 400;
      throw error;
    }

    if (String(password).length < 6) {
      const error = new Error("Password must be at least 6 characters long.");
      error.statusCode = 400;
      throw error;
    }

    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      const error = new Error("An account with this email already exists.");
      error.statusCode = 409;
      throw error;
    }

    const existingUsername = await User.findOne({ username: normalizedUsername });
    if (existingUsername) {
      const error = new Error("This username is already taken.");
      error.statusCode = 409;
      throw error;
    }

    const user = await User.create({
      name: name.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      password: String(password),
      role: "user",
    });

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
    const loginKey = (identifier || email || username || "").trim().toLowerCase();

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

    const isMatch = await user.comparePassword(String(password));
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
