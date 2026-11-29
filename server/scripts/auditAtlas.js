/**
 * auditAtlas.js — READ-ONLY MongoDB Atlas audit script.
 *
 * Displays a summary of Users and Bookings for review purposes.
 *
 * SAFETY GUARANTEES:
 *   - No insert, update, or delete operations are performed.
 *   - Passwords, password hashes, JWT secrets, and the MongoDB URI
 *     are never printed.
 *
 * Usage:
 *   node server/scripts/auditAtlas.js          (from project root)
 *   node scripts/auditAtlas.js                 (from server/)
 */

import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Booking from "../models/Booking.js";

/* ─────────────────────────── helpers ─────────────────────────── */

function separator(title) {
  const line = "─".repeat(60);
  console.log(`\n${line}`);
  if (title) console.log(`  ${title}`);
  console.log(line);
}

function formatDate(d) {
  return d ? new Date(d).toISOString() : "—";
}

/* ─────────────────────────── main audit ──────────────────────── */

async function runAudit() {
  /* 1. Connect (URI is read from MONGO_URI in server/.env; never printed) */
  await connectDB();

  separator("USERS  (fields: _id · name · email · role · createdAt)");

  const users = await User.find({})
    .select("_id name email role createdAt")   // only safe fields
    .lean()
    .sort({ createdAt: 1 });

  if (users.length === 0) {
    console.log("  (no users found)");
  } else {
    users.forEach((u, i) => {
      console.log(
        `  [${String(i + 1).padStart(3, "0")}]` +
          `  id=${u._id}` +
          `  role=${String(u.role ?? "user").padEnd(5)}` +
          `  name="${u.name}"` +
          `  email=${u.email}` +
          `  created=${formatDate(u.createdAt)}`
      );
    });
  }

  separator("BOOKINGS  (fields: _id · user · bookingType · status · createdAt)");

  const bookings = await Booking.find({})
    .select("_id user bookingType status createdAt")  // only safe fields
    .lean()
    .sort({ createdAt: 1 });

  if (bookings.length === 0) {
    console.log("  (no bookings found)");
  } else {
    bookings.forEach((b, i) => {
      console.log(
        `  [${String(i + 1).padStart(3, "0")}]` +
          `  id=${b._id}` +
          `  type=${String(b.bookingType ?? "?").padEnd(9)}` +
          `  status=${String(b.status ?? "?").padEnd(9)}` +
          `  user=${b.user}` +
          `  created=${formatDate(b.createdAt)}`
      );
    });
  }

  /* 2. Totals */
  separator("SUMMARY");
  console.log(`  Total users   : ${users.length}`);
  console.log(`  Total bookings: ${bookings.length}`);
  separator();
}

/* ─────────────────────────── entry point ─────────────────────── */

runAudit()
  .catch((err) => {
    // Print the error message only — never the full URI or credentials
    console.error("\n[auditAtlas] Error:", err.message ?? err);
    process.exitCode = 1;
  })
  .finally(async () => {
    // Always close the connection cleanly
    await mongoose.disconnect();
    console.log("\n[auditAtlas] MongoDB connection closed. Audit complete.");
  });
