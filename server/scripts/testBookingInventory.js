import "dotenv/config";
import assert from "node:assert/strict";
import http from "node:http";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import app from "../app.js";
import User from "../models/User.js";
import Hotel from "../models/Hotel.js";
import TransportOption from "../models/TransportOption.js";
import Booking from "../models/Booking.js";
import { generateToken } from "../utils/jwt.js";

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
  let ownerUser = null;
  let otherUser = null;
  let tempHotel = null;
  let tempTransport = null;
  const createdBookingIds = [];

  await connectDB();
  const { server, baseUrl } = await startTestServer();

  try {
    // Create isolated temporary users and catalog items (never touch seeded records)
    ownerUser = await User.create({
      name: "Inventory Owner",
      username: `inv_owner_${suffix}`,
      email: `inv_owner_${suffix}@example.com`,
      password: "Password123!",
      role: "user",
    });
    otherUser = await User.create({
      name: "Other User",
      username: `inv_other_${suffix}`,
      email: `inv_other_${suffix}@example.com`,
      password: "Password123!",
      role: "user",
    });

    tempHotel = await Hotel.create({
      name: `Temp Test Hotel ${suffix}`,
      slug: `temp-test-hotel-${suffix}`,
      city: "TestCity",
      neighborhood: "Center",
      description: "Temporary hotel for inventory tests",
      pricePerNight: 5000,
      rating: 4.5,
      image: "/images/hotel.webp",
      availableRooms: 6,
      maxGuests: 2,
    });

    tempTransport = await TransportOption.create({
      type: "flight",
      provider: "TempAir",
      title: `Temp Flight ${suffix}`,
      from: "TempOrigin",
      to: "TempDest",
      departureTime: "10:00 AM",
      price: 4000,
      seatsAvailable: 3,
      image: "/images/flight.jpg",
    });

    const ownerHeaders = { Authorization: `Bearer ${generateToken(ownerUser)}` };
    const otherHeaders = { Authorization: `Bearer ${generateToken(otherUser)}` };

    const checkIn = new Date(Date.now() + 86400000 * 5).toISOString().split("T")[0];
    const checkOut = new Date(Date.now() + 86400000 * 7).toISOString().split("T")[0];
    const travelDate = new Date(Date.now() + 86400000 * 10).toISOString().split("T")[0];

    // 1. Successful hotel booking (> 3 rooms, e.g. 4 of 6) decreases availableRooms (6 -> 2)
    const hotelBookRes = await req(baseUrl, "/api/bookings", {
      method: "POST",
      headers: ownerHeaders,
      body: JSON.stringify({
        bookingType: "hotel",
        hotel: tempHotel._id,
        guestName: ownerUser.name,
        guestEmail: ownerUser.email,
        checkIn,
        checkOut,
        guests: 6,
        rooms: 4,
      }),
    });
    assert.equal(hotelBookRes.status, 201);
    const hotelBookingId = hotelBookRes.body.data._id;
    createdBookingIds.push(hotelBookingId);

    const hotelAfterBook = await Hotel.findById(tempHotel._id);
    assert.equal(hotelAfterBook.availableRooms, 2);
    console.log("PASS 1: Successful 4-room hotel booking decreases availableRooms (6 -> 2)");

    // 2. Successful transport booking decreases seatsAvailable (3 -> 1)
    const transBookRes = await req(baseUrl, "/api/bookings", {
      method: "POST",
      headers: ownerHeaders,
      body: JSON.stringify({
        bookingType: "transport",
        transport: tempTransport._id,
        guestName: ownerUser.name,
        guestEmail: ownerUser.email,
        travelDate,
        guests: 2,
      }),
    });
    assert.equal(transBookRes.status, 201);
    const transBookingId = transBookRes.body.data._id;
    createdBookingIds.push(transBookingId);

    const transAfterBook = await TransportOption.findById(tempTransport._id);
    assert.equal(transAfterBook.seatsAvailable, 1);
    console.log("PASS 2: Successful transport booking decreases seatsAvailable (3 -> 1)");

    // 3. Insufficient inventory rejects booking with 409 and leaves inventory unchanged
    const overHotelRes = await req(baseUrl, "/api/bookings", {
      method: "POST",
      headers: ownerHeaders,
      body: JSON.stringify({
        bookingType: "hotel",
        hotel: tempHotel._id,
        guestName: ownerUser.name,
        guestEmail: ownerUser.email,
        checkIn,
        checkOut,
        guests: 2,
        rooms: 3, // only 2 rooms left
      }),
    });
    assert.equal(overHotelRes.status, 409);

    const overTransRes = await req(baseUrl, "/api/bookings", {
      method: "POST",
      headers: ownerHeaders,
      body: JSON.stringify({
        bookingType: "transport",
        transport: tempTransport._id,
        guestName: ownerUser.name,
        guestEmail: ownerUser.email,
        travelDate,
        guests: 2, // only 1 seat left
      }),
    });
    assert.equal(overTransRes.status, 409);
    assert.equal((await Hotel.findById(tempHotel._id)).availableRooms, 2);
    assert.equal((await TransportOption.findById(tempTransport._id)).seatsAvailable, 1);
    console.log("PASS 3: Insufficient inventory rejected with 409");

    // 4. Invalid booking (exceeds maxGuests, non-integer rooms, or checkOut <= checkIn) does not change inventory
    const badMaxGuests = await req(baseUrl, "/api/bookings", {
      method: "POST",
      headers: ownerHeaders,
      body: JSON.stringify({
        bookingType: "hotel",
        hotel: tempHotel._id,
        guestName: ownerUser.name,
        guestEmail: ownerUser.email,
        checkIn,
        checkOut,
        guests: 5, // maxGuests is 2 * 1 room = 2
        rooms: 1,
      }),
    });
    assert.equal(badMaxGuests.status, 400);

    const badFloatRooms = await req(baseUrl, "/api/bookings", {
      method: "POST",
      headers: ownerHeaders,
      body: JSON.stringify({
        bookingType: "hotel",
        hotel: tempHotel._id,
        guestName: ownerUser.name,
        guestEmail: ownerUser.email,
        checkIn,
        checkOut,
        guests: 1,
        rooms: 1.5,
      }),
    });
    assert.equal(badFloatRooms.status, 400);

    const badDates = await req(baseUrl, "/api/bookings", {
      method: "POST",
      headers: ownerHeaders,
      body: JSON.stringify({
        bookingType: "hotel",
        hotel: tempHotel._id,
        guestName: ownerUser.name,
        guestEmail: ownerUser.email,
        checkIn: checkOut,
        checkOut: checkIn,
        guests: 1,
        rooms: 1,
      }),
    });
    assert.equal(badDates.status, 400);
    assert.equal((await Hotel.findById(tempHotel._id)).availableRooms, 2);
    console.log("PASS 4: Invalid bookings rejected (400) and transaction rolled back inventory");

    // 5. Unauthorized cancellation does not change inventory
    const unauthCancel = await req(baseUrl, `/api/bookings/${hotelBookingId}/cancel`, {
      method: "PATCH",
      headers: otherHeaders,
    });
    assert.equal(unauthCancel.status, 403);
    assert.equal((await Hotel.findById(tempHotel._id)).availableRooms, 2);
    assert.equal((await Booking.findById(hotelBookingId)).status, "confirmed");
    console.log("PASS 5: Unauthorized cancellation blocked (403) without modifying inventory");

    // 6. Cancellation restores inventory (hotel 2 -> 6, transport 1 -> 3)
    const cancelHotelRes = await req(baseUrl, `/api/bookings/${hotelBookingId}/cancel`, {
      method: "PATCH",
      headers: ownerHeaders,
    });
    assert.equal(cancelHotelRes.status, 200);
    assert.equal(cancelHotelRes.body.data.status, "cancelled");
    assert.equal((await Hotel.findById(tempHotel._id)).availableRooms, 6);

    const cancelTransRes = await req(baseUrl, `/api/bookings/${transBookingId}/cancel`, {
      method: "PATCH",
      headers: ownerHeaders,
    });
    assert.equal(cancelTransRes.status, 200);
    assert.equal((await TransportOption.findById(tempTransport._id)).seatsAvailable, 3);
    console.log("PASS 6: Cancellation restores hotel rooms and transport seats");

    // 7. Repeated cancellation does not restore inventory twice
    const repeatCancelRes = await req(baseUrl, `/api/bookings/${hotelBookingId}/cancel`, {
      method: "PATCH",
      headers: ownerHeaders,
    });
    assert.equal(repeatCancelRes.status, 400);
    assert.equal((await Hotel.findById(tempHotel._id)).availableRooms, 6);
    console.log("PASS 7: Repeated cancellation rejected (400) and does not double-restore inventory");

    // 8. Concurrent booking attempts cannot overbook inventory (6 rooms -> 3x 2-room succeeds, 2 fail with 409)
    const concurrentRequests = Array.from({ length: 5 }, () =>
      req(baseUrl, "/api/bookings", {
        method: "POST",
        headers: ownerHeaders,
        body: JSON.stringify({
          bookingType: "hotel",
          hotel: tempHotel._id,
          guestName: ownerUser.name,
          guestEmail: ownerUser.email,
          checkIn,
          checkOut,
          guests: 2,
          rooms: 2,
        }),
      })
    );
    const concurrentResults = await Promise.all(concurrentRequests);
    for (const r of concurrentResults) {
      if (r.status === 201 && r.body.data?._id) {
        createdBookingIds.push(r.body.data._id);
      }
    }

    const successes = concurrentResults.filter((r) => r.status === 201);
    const conflicts = concurrentResults.filter((r) => r.status === 409);
    assert.equal(successes.length, 3, `Expected 3 successes, got ${successes.length}`);
    assert.equal(conflicts.length, 2, `Expected 2 conflicts (409), got ${conflicts.length}`);
    assert.equal((await Hotel.findById(tempHotel._id)).availableRooms, 0);
    console.log("PASS 8: Concurrent bookings serialized safely (3 succeeded, 2 rejected with 409, 0 rooms left)");

    console.log("\nALL BOOKING INVENTORY & CONCURRENCY TESTS PASSED!");
  } finally {
    if (createdBookingIds.length > 0) {
      await Booking.deleteMany({ _id: { $in: createdBookingIds } });
    }
    if (tempHotel) await Hotel.deleteOne({ _id: tempHotel._id });
    if (tempTransport) await TransportOption.deleteOne({ _id: tempTransport._id });
    if (ownerUser || otherUser) {
      await User.deleteMany({
        _id: { $in: [ownerUser?._id, otherUser?._id].filter(Boolean) },
      });
    }
    server.close();
    await mongoose.connection.close();
  }
}

runTests().catch((err) => {
  console.error("Booking inventory test failed:", err);
  process.exit(1);
});
