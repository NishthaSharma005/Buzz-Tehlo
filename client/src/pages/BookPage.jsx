import { useCallback, useEffect, useState } from "react";
import { getTransport, createBooking } from "../api/apiClient.js";
import { useToast } from "../context/ToastContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import Modal from "../components/common/Modal.jsx";
import LoadingSpinner from "../components/common/LoadingSpinner.jsx";

const TABS = [
  { id: "flight", label: "✈️ Flights", icon: "✈️" },
  { id: "car", label: "🚗 Cars", icon: "🚗" },
  { id: "bus", label: "🚌 Buses", icon: "🚌" },
  { id: "train", label: "🚆 Trains", icon: "🚆" },
];

const TRANSPORT_IMAGES = [
  { src: "/images/flight.jpg", label: "Flights" },
  { src: "/images/car.jpg", label: "Car Rentals" },
  { src: "/images/bus.jpg", label: "Buses" },
  { src: "/images/train.jpg", label: "Trains" },
];

const TRAVEL_HACKS = [
  "💡 Roll clothes instead of folding to save space.",
  "🔋 Carry a portable charger at all times.",
  "🌍 Download offline maps before your trip.",
  "🧴 Pack solid toiletries to avoid spills.",
  "💳 Keep a digital copy of your documents.",
  "🍫 Carry snacks for long journeys.",
  "📶 Buy a local SIM for cheap internet.",
  "🎒 Always keep an extra bag for shopping.",
  "🚰 Carry a refillable water bottle.",
  "💤 Use neck pillows for overnight travel.",
];

function TransportCard({ option, onBook }) {
  const seatsLeft = option.seatsAvailable ?? 0;
  const isSoldOut = seatsLeft <= 0;

  return (
    <div className="transport-result-card">
      <img
        src={option.image?.startsWith("/") ? option.image : `/images/${option.image}`}
        alt={option.type}
        onError={(e) => { e.target.src = `/images/${option.type}.jpg`; }}
      />
      <div className="transport-result-card__body">
        <h4>{option.title || option.provider}</h4>
        <p className="muted">{option.from} → {option.to}</p>
        <p className="muted">{option.departureTime} · {option.duration}</p>
        <p className="muted" style={{ fontSize: "0.85rem", marginTop: "4px" }}>
          <strong style={{ color: isSoldOut ? "var(--brand-coral)" : "var(--brand-navy)" }}>
            {isSoldOut ? "Sold Out" : `${seatsLeft} seat${seatsLeft === 1 ? "" : "s"} left`}
          </strong>
        </p>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "8px" }}>
          <strong style={{ color: "var(--brand-navy)" }}>₹{option.price?.toLocaleString()}</strong>
          <button className="btn btn--primary" onClick={() => onBook(option)} disabled={isSoldOut}>
            {isSoldOut ? "Sold Out" : "Book"}
          </button>
        </div>
      </div>
    </div>
  );
}

function TransportBookingModal({ option, onClose, onRefresh }) {
  const { user } = useAuth();
  const { success, error } = useToast();
  const seatsLeft = option.seatsAvailable ?? 0;
  const maxPassengers = Math.max(0, Math.min(5, seatsLeft));

  const [form, setForm] = useState({
    guestName: user?.name || "",
    guestEmail: user?.email || "",
    travelDate: "",
    guests: maxPassengers > 0 ? 1 : 0,
  });
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(null);
  const handle = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (busy || seatsLeft <= 0) return;
    setBusy(true);
    try {
      const res = await createBooking({
        bookingType: "transport",
        transport: option._id,
        ...form,
        guests: Number(form.guests),
      });
      setConfirmed(res.data);
      success("Transport booked! 🚀");
      onRefresh?.();
    } catch (err) {
      error(err.message || "Booking failed.");
      if (err.status === 409 || /not enough seats available/i.test(err.message || "")) {
        onRefresh?.();
      }
    } finally {
      setBusy(false);
    }
  };

  if (confirmed) {
    return (
      <Modal title="Booking Confirmed ✅" onClose={onClose}>
        <div style={{ textAlign: "center", padding: "20px 0" }}>
          <p>Your reference:</p>
          <p style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--brand-navy)", letterSpacing: 2 }}>{confirmed.bookingReference}</p>
          <button className="btn" onClick={onClose} style={{ marginTop: "20px" }}>Close</button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={`Book: ${option.title || option.provider}`} onClose={onClose}>
      <form className="booking" onSubmit={submit}>
        <div className="booking__row"><label>Full Name</label><input name="guestName" type="text" required value={form.guestName} onChange={handle} /></div>
        <div className="booking__row"><label>Email</label><input name="guestEmail" type="email" required value={form.guestEmail} onChange={handle} /></div>
        <div className="booking__row"><label>Travel Date</label><input name="travelDate" type="date" required min={new Date().toISOString().split("T")[0]} value={form.travelDate} onChange={handle} /></div>
        <div className="booking__row">
          <label>Passengers ({seatsLeft} seat{seatsLeft === 1 ? "" : "s"} left)</label>
          <select name="guests" value={form.guests} onChange={handle} disabled={maxPassengers === 0}>
            {Array.from({ length: maxPassengers }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
        <div style={{ padding: "10px 0", color: "var(--text-muted)", fontSize: "0.9rem" }}>
          Total: <strong style={{ color: "var(--brand-navy)" }}>₹{(option.price * form.guests).toLocaleString()}</strong>
        </div>
        <div className="booking__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" type="submit" disabled={busy || maxPassengers === 0}>
            {busy ? "Booking…" : "Confirm Booking"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function BookPage() {
  const [activeTab, setActiveTab] = useState("flight");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasFilter, setHasFilter] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [bookOption, setBookOption] = useState(null);
  const { error } = useToast();

  const activeTabInfo = TABS.find((t) => t.id === activeTab);
  const activeTypeLabel = activeTabInfo?.label.split(" ")[1] || "Options";

  const fetchTransport = useCallback(
    async ({ type, fromQuery = "", toQuery = "" }) => {
      setLoading(true);
      setHasFilter(Boolean(fromQuery.trim() || toQuery.trim()));
      try {
        const { data } = await getTransport({ type, from: fromQuery, to: toQuery });
        setResults(data || []);
      } catch (err) {
        error(err.message || "Failed to load transport options.");
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [error]
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (cancelled) return;
      await fetchTransport({ type: activeTab });
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, fetchTransport]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setFrom("");
    setTo("");
    setHasFilter(false);
  };

  const search = async (e) => {
    e.preventDefault();
    await fetchTransport({ type: activeTab, fromQuery: from, toQuery: to });
  };

  const showAllForCategory = async () => {
    setFrom("");
    setTo("");
    await fetchTransport({ type: activeTab });
  };

  return (
    <section className="booking-section">
      {/* Sidebar */}
      <div className="sidebar">
        <h2>✈ Travel Hacks</h2>
        <p className="travel-intro">
          Traveling smart can make your journeys smoother, cheaper, and a lot more fun.
        </p>
        <ul className="tips">
          {TRAVEL_HACKS.map((tip) => <li key={tip}>{tip}</li>)}
        </ul>
      </div>

      {/* Main */}
      <div className="booking-container">
        <div className="prebook">
          <h3>🚆 Why Pre-Book Transportation?</h3>
          <p>
            Pre-booking your <strong>flights, cars, buses, or trains</strong> helps you save <strong>money</strong> 💸,
            secure better <strong>seats</strong>, and avoid last-minute stress 😌. Smart travelers always book in advance ✅.
          </p>
        </div>

        <h2>Book Your Ride</h2>

        <ul className="booking-tabs">
          {TABS.map((tab) => (
            <li
              key={tab.id}
              className={activeTab === tab.id ? "active" : ""}
              onClick={() => handleTabChange(tab.id)}
            >
              {tab.label}
            </li>
          ))}
        </ul>

        <form className="booking-form" onSubmit={search}>
          <div className="form-group input-icon">
            <span style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#aaa" }}>📍</span>
            <input type="text" placeholder="From" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="form-group input-icon">
            <span style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#aaa" }}>📍</span>
            <input type="text" placeholder="To" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="search-btn">
            <button type="submit" disabled={loading}>Search {activeTypeLabel}</button>
          </div>
        </form>

        <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", margin: "8px 0 16px" }}>
          Note: Displayed routes are curated demo data and do not reflect real-time external provider availability.
        </p>

        {loading && <LoadingSpinner />}
        {!loading && results.length === 0 && (
          <div style={{ padding: "20px 0", color: "var(--text-muted)" }}>
            <p style={{ marginBottom: "12px" }}>
              {hasFilter
                ? `No matching ${activeTypeLabel.toLowerCase()} found for that route.`
                : `No ${activeTypeLabel.toLowerCase()} are currently available.`}
            </p>
            {hasFilter && (
              <button type="button" className="btn btn--primary" onClick={showAllForCategory}>
                Show all available {activeTypeLabel}
              </button>
            )}
          </div>
        )}
        {!loading && results.length > 0 && (
          <div className="transport-results">
            {results.map((opt) => (
              <TransportCard key={opt._id} option={opt} onBook={setBookOption} />
            ))}
          </div>
        )}

        {/* Images */}
        <div className="transport-images">
          <h3>Popular Options</h3>
          <div className="images-grid">
            {TRANSPORT_IMAGES.map(({ src, label }) => (
              <div className="image-card" key={label}>
                <img src={src} alt={label} onError={(e) => { e.target.src = "/images/book.jpg"; }} />
                <p>{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {bookOption && (
        <TransportBookingModal
          option={bookOption}
          onClose={() => setBookOption(null)}
          onRefresh={() => fetchTransport({ type: activeTab, fromQuery: from, toQuery: to })}
        />
      )}
    </section>
  );
}
