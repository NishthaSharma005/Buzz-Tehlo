import { useEffect, useState } from "react";
import { getMyBookings, cancelBooking } from "../api/apiClient.js";
import { useToast } from "../context/ToastContext.jsx";
import LoadingSpinner from "../components/common/LoadingSpinner.jsx";

const STATUS_COLORS = {
  confirmed: { bg: "#d4f4dd", color: "#155724" },
  pending: { bg: "#fff3cd", color: "#856404" },
  cancelled: { bg: "#f8d7da", color: "#721c24" },
};

function BookingCard({ booking, onCancel }) {
  const st = STATUS_COLORS[booking.status] || STATUS_COLORS.pending;

  const title =
    booking.bookingType === "hotel"
      ? booking.hotel?.name || "Hotel Booking"
      : booking.bookingType === "transport"
      ? `${booking.transport?.type?.toUpperCase() || "Transport"}: ${booking.transport?.from || ""} → ${booking.transport?.to || ""}`
      : booking.deal?.title || "Deal Booking";

  const dateStr =
    booking.checkIn
      ? `${new Date(booking.checkIn).toLocaleDateString("en-IN")} – ${new Date(booking.checkOut).toLocaleDateString("en-IN")}`
      : booking.travelDate
      ? new Date(booking.travelDate).toLocaleDateString("en-IN")
      : "";

  return (
    <div className="booking-history-card">
      <div className="booking-history-card__header">
        <div>
          <h4>{title}</h4>
          <p style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>{dateStr}</p>
        </div>
        <span
          className="status-pill"
          style={{ background: st.bg, color: st.color }}
        >
          {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
        </span>
      </div>
      <div className="booking-history-card__body">
        <p><strong>Ref:</strong> {booking.bookingReference}</p>
        <p><strong>Guest:</strong> {booking.guestName}</p>
        {booking.guests > 0 && <p><strong>Guests:</strong> {booking.guests}{booking.rooms > 0 ? ` · ${booking.rooms} room(s)` : ""}</p>}
        {booking.totalPrice > 0 && <p><strong>Total:</strong> ₹{booking.totalPrice?.toLocaleString()}</p>}
      </div>
      {booking.status === "confirmed" && (
        <div className="booking-history-card__actions">
          <button
            className="btn btn--coral"
            style={{ fontSize: "0.85rem", padding: "6px 14px" }}
            onClick={() => onCancel(booking._id)}
          >
            Cancel Booking
          </button>
        </div>
      )}
    </div>
  );
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const { success, error } = useToast();

  useEffect(() => {
    getMyBookings()
      // API returns { count, data: [...] } — extract the array
      .then((res) => setBookings(res.data || []))
      .catch((e) => error(e.message))
      .finally(() => setLoading(false));
  }, []);// eslint-disable-line

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this booking? This cannot be undone.")) return;
    try {
      await cancelBooking(id);
      setBookings((prev) =>
        prev.map((b) => (b._id === id ? { ...b, status: "cancelled" } : b))
      );
      success("Booking cancelled.");
    } catch (err) {
      error(err.message || "Failed to cancel booking.");
    }
  };

  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const others = bookings.filter((b) => b.status !== "confirmed");

  return (
    <>
      <header className="page-header">
        <h1>My Bookings</h1>
        <p>Manage all your hotel, transport, and deal bookings in one place.</p>
      </header>

      <section style={{ maxWidth: "860px", margin: "0 auto 50px", padding: "0 20px" }}>
        {loading ? (
          <LoadingSpinner />
        ) : bookings.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px", background: "#fff", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-sm)" }}>
            <p style={{ fontSize: "2rem" }}>🧳</p>
            <h3 style={{ color: "var(--brand-navy)", margin: "12px 0 8px" }}>No bookings yet</h3>
            <p style={{ color: "var(--text-muted)" }}>Start exploring hotels, transport, and special deals!</p>
          </div>
        ) : (
          <>
            {confirmed.length > 0 && (
              <>
                <h3 style={{ color: "var(--brand-navy)", margin: "0 0 16px" }}>Active Bookings ({confirmed.length})</h3>
                {confirmed.map((b) => <BookingCard key={b._id} booking={b} onCancel={handleCancel} />)}
              </>
            )}
            {others.length > 0 && (
              <>
                <h3 style={{ color: "var(--text-muted)", margin: "30px 0 16px" }}>Past / Cancelled ({others.length})</h3>
                {others.map((b) => <BookingCard key={b._id} booking={b} onCancel={handleCancel} />)}
              </>
            )}
          </>
        )}
      </section>
    </>
  );
}
