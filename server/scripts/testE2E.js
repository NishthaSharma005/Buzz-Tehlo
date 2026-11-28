import "dotenv/config";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import Story from "../models/Story.js";
import ContactMessage from "../models/ContactMessage.js";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:5000";

async function req(path, options = {}) {
  const { headers: customHeaders, ...rest } = options;
  const res = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(customHeaders || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, body };
}

async function runE2E() {
  const suffix = Date.now();
  const userEmail = `e2e_${suffix}@example.com`;
  const userUsername = `e2e_${suffix}`;
  const password = "TestPassword123!";
  let userId = null;
  let hotelBookingId = null;
  let transportBookingId = null;
  let storyId = null;
  let contactId = null;

  try {
    await connectDB();

    // FLOW 1: Register, Login, Session Persistence (/auth/me), Logout
    const reg = await req("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "E2E Traveler",
        username: userUsername,
        email: userEmail,
        password,
      }),
    });
    assert.equal(reg.status, 201, "Register should return 201");
    assert.ok(reg.body.token, "Register should return token");
    assert.ok(reg.body.user?.id, "Register should return user object");
    userId = reg.body.user.id;

    const login = await req("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: userEmail, password }),
    });
    assert.equal(login.status, 200, "Login should return 200");
    assert.ok(login.body.token, "Login should return token");
    assert.equal(login.body.user.email, userEmail);
    const token = login.body.token;
    const authHeaders = { Authorization: `Bearer ${token}` };

    const me = await req("/api/auth/me", { headers: authHeaders });
    assert.equal(me.status, 200, "Session persistence (/auth/me) should return 200");
    assert.equal(me.body.user.email, userEmail);

    const unauthMe = await req("/api/auth/me");
    assert.equal(unauthMe.status, 401, "Unauthenticated /auth/me should return 401");

    const logout = await req("/api/auth/logout", { method: "POST", headers: authHeaders });
    assert.equal(logout.status, 200, "Logout should return 200");
    console.log("PASS Flow 1: Register, login, session persistence (/auth/me), protected route check, and logout");

    // FLOW 2: Browse destinations loaded from MongoDB
    const dests = await req("/api/destinations");
    assert.equal(dests.status, 200);
    assert.ok(Array.isArray(dests.body.data) && dests.body.data.length >= 1, "Destinations array must be non-empty");
    const firstDest = dests.body.data[0];
    assert.ok(firstDest.name && firstDest.image, "Destination must have name and image");
    console.log(`PASS Flow 2: Browse destinations (${dests.body.data.length} loaded from MongoDB)`);

    // FLOW 3: Search and filter hotels and view hotel details
    const hotelsAll = await req("/api/hotels");
    assert.equal(hotelsAll.status, 200);
    assert.ok(hotelsAll.body.data.length >= 1, "Hotels must be seeded");

    const hotelsFiltered = await req("/api/hotels?q=Bali&minRating=4&amenities=Pool&sort=price_asc");
    assert.equal(hotelsFiltered.status, 200);
    assert.ok(hotelsFiltered.body.data.length >= 1, "Filtered hotel search for Bali + Pool + 4.0+ should return match");
    const targetHotel = hotelsFiltered.body.data[0];

    const hotelDetail = await req(`/api/hotels/${targetHotel._id}`);
    assert.equal(hotelDetail.status, 200);
    assert.equal(hotelDetail.body.data._id, targetHotel._id);
    console.log(`PASS Flow 3: Search, filter, and view hotel details (${targetHotel.name})`);

    // FLOW 4: Search available transport options
    const flights = await req("/api/transport?type=flight");
    assert.equal(flights.status, 200);
    assert.ok(flights.body.data.length >= 1, "Flights must be returned");
    const targetTransport = flights.body.data[0];
    assert.ok(targetTransport.departureTime && targetTransport.duration, "Transport must have departureTime & duration");

    const trains = await req("/api/transport?type=train&from=Tokyo");
    assert.equal(trains.status, 200);
    assert.ok(trains.body.data.length >= 1, "Filtered train search should return match");
    console.log(`PASS Flow 4: Search available transport options (${flights.body.data.length} flights, ${trains.body.data.length} Tokyo train)`);

    // FLOW 5: Create a hotel booking and view it in My Bookings
    const checkIn = new Date(Date.now() + 86400000 * 5).toISOString().split("T")[0];
    const checkOut = new Date(Date.now() + 86400000 * 7).toISOString().split("T")[0];
    const hotelBook = await req("/api/bookings", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        bookingType: "hotel",
        hotel: targetHotel._id,
        guestName: "E2E Traveler",
        guestEmail: userEmail,
        checkIn,
        checkOut,
        guests: 2,
        rooms: 1,
        specialRequests: "High floor please",
      }),
    });
    assert.equal(hotelBook.status, 201, `Hotel booking should return 201 (got ${hotelBook.status}: ${JSON.stringify(hotelBook.body)})`);
    assert.ok(hotelBook.body.data?.bookingReference, "Hotel booking must have bookingReference");
    assert.equal(hotelBook.body.data.totalPrice, targetHotel.pricePerNight * 2);
    hotelBookingId = hotelBook.body.data._id;

    const myBookings1 = await req("/api/bookings/my", { headers: authHeaders });
    assert.equal(myBookings1.status, 200);
    assert.ok(myBookings1.body.data.some((b) => b._id === hotelBookingId), "Hotel booking must appear in My Bookings");
    console.log(`PASS Flow 5: Create hotel booking (${hotelBook.body.data.bookingReference}) and view in My Bookings`);

    // FLOW 6: Create a transport booking and view it in My Bookings
    const travelDate = new Date(Date.now() + 86400000 * 10).toISOString().split("T")[0];
    const transportBook = await req("/api/bookings", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        bookingType: "transport",
        transport: targetTransport._id,
        guestName: "E2E Traveler",
        guestEmail: userEmail,
        travelDate,
        guests: 2,
      }),
    });
    assert.equal(transportBook.status, 201, "Transport booking should return 201");
    assert.ok(transportBook.body.data?.bookingReference, "Transport booking must have bookingReference");
    assert.equal(transportBook.body.data.totalPrice, targetTransport.price * 2);
    transportBookingId = transportBook.body.data._id;

    const myBookings2 = await req("/api/bookings/my", { headers: authHeaders });
    assert.equal(myBookings2.status, 200);
    assert.ok(myBookings2.body.data.some((b) => b._id === transportBookingId), "Transport booking must appear in My Bookings");
    console.log(`PASS Flow 6: Create transport booking (${transportBook.body.data.bookingReference}) and view in My Bookings`);

    // FLOW 7: Cancel a booking
    const cancelRes = await req(`/api/bookings/${hotelBookingId}/cancel`, {
      method: "PATCH",
      headers: authHeaders,
    });
    assert.equal(cancelRes.status, 200, "Cancel booking should return 200");
    assert.equal(cancelRes.body.data.status, "cancelled");

    const myBookings3 = await req("/api/bookings/my", { headers: authHeaders });
    const cancelledItem = myBookings3.body.data.find((b) => b._id === hotelBookingId);
    assert.equal(cancelledItem.status, "cancelled");
    console.log("PASS Flow 7: Cancel booking verified in My Bookings");

    // FLOW 8: Submit the Contact Us form
    const contactRes = await req("/api/contact", {
      method: "POST",
      body: JSON.stringify({
        name: "E2E Traveler",
        email: userEmail,
        subject: "E2E Integration Check",
        message: "Testing the Contact Us submission flow end to end.",
      }),
    });
    assert.equal(contactRes.status, 201, "Contact Us submission should return 201");
    contactId = contactRes.body.data?._id;
    assert.ok(contactId, "Saved contact message must have _id");
    console.log("PASS Flow 8: Submit Contact Us form");

    // FLOW 9: Load and submit a Community story
    const storiesBefore = await req("/api/stories");
    assert.equal(storiesBefore.status, 200);
    assert.ok(storiesBefore.body.data.length >= 1, "Seeded stories must load");

    const storyRes = await req("/api/stories", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        authorName: "E2E Traveler",
        location: "Kyoto, Japan",
        content: "Walking through Arashiyama bamboo grove at sunrise was unforgettable.",
      }),
    });
    assert.equal(storyRes.status, 201, "Submit story should return 201");
    storyId = storyRes.body.data?._id;

    const storiesAfter = await req("/api/stories");
    assert.ok(storiesAfter.body.data.some((s) => s._id === storyId), "Submitted story must appear in GET /api/stories");
    console.log("PASS Flow 9: Load and submit Community story");

    console.log("\nALL 9 E2E FLOWS PASSED!");
  } finally {
    if (hotelBookingId || transportBookingId) {
      await Booking.deleteMany({ _id: { $in: [hotelBookingId, transportBookingId].filter(Boolean) } });
    }
    if (storyId) await Story.deleteOne({ _id: storyId });
    if (contactId) await ContactMessage.deleteOne({ _id: contactId });
    if (userId) await User.deleteOne({ _id: userId });
    await mongoose.connection.close();
  }
}

runE2E().catch((err) => {
  console.error("E2E verification failed:", err);
  process.exit(1);
});
