import mongoose from "mongoose";
import { getDbState } from "../config/db.js";

/**
 * Health check controller for verifying API and MongoDB availability.
 */
export const getHealthStatus = async (req, res) => {
  const dbState = getDbState();
  let dbPing = "unavailable";

  if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
    try {
      const result = await mongoose.connection.db.admin().ping();
      dbPing = result.ok === 1 ? "ok" : "error";
    } catch {
      dbPing = "error";
    }
  }

  res.status(200).json({
    status: "ok",
    service: "buzzTehlo-server",
    environment: process.env.NODE_ENV || "development",
    database: {
      state: dbState,
      ping: dbPing,
      name: mongoose.connection.name || null,
    },
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};
