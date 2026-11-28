import User from "../models/User.js";
import { verifyToken } from "../utils/jwt.js";

/**
 * Extracts JWT from Authorization Bearer header or httpOnly cookie.
 */
function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies.token) {
    return req.cookies.token;
  }
  return null;
}

/**
 * Requires a valid JWT and attaches the active user to req.user.
 */
export const protect = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (!token) {
      const error = new Error("Authentication required. Please log in.");
      error.statusCode = 401;
      throw error;
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id);

    if (!user) {
      const error = new Error("User belonging to this token no longer exists.");
      error.statusCode = 401;
      throw error;
    }

    req.user = user;
    next();
  } catch (error) {
    if (!error.statusCode) {
      error.statusCode = 401;
      error.message = "Invalid or expired authentication token.";
    }
    next(error);
  }
};

/**
 * Attaches req.user when a valid token is present without blocking guests.
 */
export const optionalAuth = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (token) {
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id);
      if (user) {
        req.user = user;
      }
    }
  } catch {
    // Guest request continues if optional token is invalid/expired
  }
  next();
};

/**
 * Restricts route access to users with one of the allowed roles.
 */
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      const error = new Error("Authentication required.");
      error.statusCode = 401;
      return next(error);
    }

    if (!allowedRoles.includes(req.user.role)) {
      const error = new Error("Forbidden: insufficient permissions for this action.");
      error.statusCode = 403;
      return next(error);
    }

    next();
  };
};
