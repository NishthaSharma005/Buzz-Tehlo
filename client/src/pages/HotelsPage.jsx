import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { getHotels } from "../api/apiClient.js";
import { useToast } from "../context/ToastContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import Modal from "../components/common/Modal.jsx";
import LoadingSpinner from "../components/common/LoadingSpinner.jsx";
import { createBooking } from "../api/apiClient.js";

const FILTER_CHIPS = [
  { label: "⭐ 4.0+", key: "minRating", value: "4" },
  { label: "Free Breakfast", key: "amenities", value: "Free breakfast" },
  { label: "Pool", key: "amenities", value: "Pool" },
  { label: "Near Beach", key: "amenities", value: "Near beach" },
  { label: "Pet Friendly", key: "amenities", value: "Pet friendly" },
  { label: "Free Cancellation", key: "amenities", value: "Free cancellation" },
];

function HotelCard({ hotel, onView, onBook }) {
  const badgeClass = hotel.badgeVariant === "green" ? "badge badge--green" : hotel.badgeVariant === "dark" ? "badge badge--dark" : "badge";
  const roomsLeft = hotel.availableRooms ?? 0;
  const isSoldOut = roomsLeft <= 0;
  const maxGuestsPerRoom = hotel.maxGuests || 4;

  return (
    <article className="hotel card">
      <div className="hotel__img" onClick={() => onView(hotel)} style={{ cursor: "pointer", position: "relative" }}>
        <img
          src={hotel.image?.startsWith("/") ? hotel.image : `/images/${hotel.image}`}
          alt={hotel.name}
          onError={(e) => { e.target.src = "/images/hotel.webp"; }}
        />
        {hotel.badge && <span className={badgeClass}>{hotel.badge}</span>}
      </div>
      <div className="hotel__body">
        <div className="hotel__title">
          <h3>{hotel.name}</h3>
          <div className="rating">{hotel.rating}</div>
        </div>
        <p className="muted">{hotel.neighborhood} • {hotel.amenities?.slice(0, 2).join(" • ")}</p>
        <p className="muted" style={{ fontSize: "0.85rem", marginTop: "4px" }}>
          <strong style={{ color: isSoldOut ? "var(--brand-coral)" : "var(--brand-navy)" }}>
            {isSoldOut ? "Sold Out" : `${roomsLeft} room${roomsLeft === 1 ? "" : "s"} left`}
          </strong>
          {" · "}Max {maxGuestsPerRoom} guest{maxGuestsPerRoom === 1 ? "" : "s"}/room
        </p>
        <div className="hotel__footer">
          <div className="price"><span>₹</span>{hotel.pricePerNight?.toLocaleString()} <small>/ night</small></div>
          <button className="btn btn--primary" onClick={() => onBook(hotel)} disabled={isSoldOut}>
            {isSoldOut ? "Sold Out" : "Book"}
          </button>
        </div>
      </div>
    </article>
  );
}

function BookingModal({ hotel, onClose, onRefresh }) {
  const { user } = useAuth();
  const { success, error } = useToast();
  const roomsLeft = hotel.availableRooms ?? 0;
  const maxRoomsSelectable = Math.max(0, roomsLeft);
  const maxGuestsPerRoom = hotel.maxGuests || 4;

  const [form, setForm] = useState({
    guestName: user?.name || "",
    guestEmail: user?.email || "",
    checkIn: "",
    checkOut: "",
    guests: 1,
    rooms: maxRoomsSelectable > 0 ? 1 : 0,
    specialRequests: "",
  });
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(null);

  const maxGuestsSelectable = Math.min(20, maxGuestsPerRoom * Math.max(1, Number(form.rooms || 1)));

  const handle = (e) => {
    const { name, value } = e.target;
    if (name === "rooms") {
      const nextRooms = Number(value);
      const nextMaxGuests = Math.min(20, maxGuestsPerRoom * nextRooms);
      setForm((f) => ({
        ...f,
        rooms: nextRooms,
        guests: Math.min(Number(f.guests), nextMaxGuests),
      }));
      return;
    }
    setForm((f) => ({ ...f, [name]: value }));
  };

  const nights = (() => {
    if (!form.checkIn || !form.checkOut) return 0;
    const diff = new Date(form.checkOut) - new Date(form.checkIn);
    return Math.max(0, Math.floor(diff / 86400000));
  })();
  const total = nights * hotel.pricePerNight * form.rooms;

  const submit = async (e) => {
    e.preventDefault();
    if (busy || roomsLeft <= 0) return;
    setBusy(true);
    try {
      const res = await createBooking({
        bookingType: "hotel",
        hotel: hotel._id,
        ...form,
        guests: Number(form.guests),
        rooms: Number(form.rooms),
      });
      setConfirmed(res.data);
      success("Booking confirmed! 🎉");
      onRefresh?.();
    } catch (err) {
      error(err.message || "Booking failed.");
      if (err.status === 409 || /not enough rooms available/i.test(err.message || "")) {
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
          <p style={{ fontSize: "1.1rem", marginBottom: "8px" }}>Your reference:</p>
          <p style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--brand-navy)", letterSpacing: 2 }}>
            {confirmed.bookingReference}
          </p>
          <p style={{ color: "var(--text-muted)", marginTop: "12px" }}>
            {hotel.name} · {nights} night{nights !== 1 ? "s" : ""} · ₹{total.toLocaleString()}
          </p>
          <button className="btn" onClick={onClose} style={{ marginTop: "20px" }}>Close</button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={`Book: ${hotel.name}`} onClose={onClose} maxWidth="560px">
      <form className="booking" onSubmit={submit}>
        <div className="booking__row">
          <label>Full Name</label>
          <input name="guestName" type="text" required placeholder="Your name" value={form.guestName} onChange={handle} />
        </div>
        <div className="booking__row">
          <label>Email</label>
          <input name="guestEmail" type="email" required placeholder="you@example.com" value={form.guestEmail} onChange={handle} />
        </div>
        <div className="booking__grid">
          <div>
            <label>Check-in</label>
            <input name="checkIn" type="date" required min={new Date().toISOString().split("T")[0]} value={form.checkIn} onChange={handle} />
          </div>
          <div>
            <label>Check-out</label>
            <input name="checkOut" type="date" required min={form.checkIn || new Date().toISOString().split("T")[0]} value={form.checkOut} onChange={handle} />
          </div>
          <div>
            <label>Guests (max {maxGuestsSelectable})</label>
            <select name="guests" value={form.guests} onChange={handle} disabled={maxRoomsSelectable === 0}>
              {Array.from({ length: maxGuestsSelectable }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Rooms ({roomsLeft} left)</label>
            <select name="rooms" value={form.rooms} onChange={handle} disabled={maxRoomsSelectable === 0}>
              {Array.from({ length: maxRoomsSelectable }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>
        {nights > 0 && (
          <div className="booking__row" style={{ background: "var(--surface-ice)", borderRadius: "var(--radius-sm)", padding: "10px 14px" }}>
            <strong>{nights} night{nights !== 1 ? "s" : ""} × ₹{hotel.pricePerNight?.toLocaleString()} × {form.rooms} room{form.rooms > 1 ? "s" : ""} = ₹{total.toLocaleString()}</strong>
          </div>
        )}
        <div className="booking__row">
          <label>Special Requests</label>
          <textarea name="specialRequests" rows={3} placeholder="Optional" value={form.specialRequests} onChange={handle} />
        </div>
        <div className="booking__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" type="submit" disabled={busy}>
            {busy ? "Confirming…" : "Confirm Booking"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function HotelsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { error } = useToast();
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [sort, setSort] = useState("recommended");
  const [activeChips, setActiveChips] = useState([]);
  const [viewHotel, setViewHotel] = useState(null);
  const [bookHotel, setBookHotel] = useState(null);

  const resetFilters = () => {
    setQuery("");
    setActiveChips([]);
    setSearchParams({});
  };

  const fetchHotels = useCallback(() => {
    setLoading(true);
    const params = { q: query, sort };
    activeChips.forEach((chip) => {
      if (chip.key === "minRating") params.minRating = chip.value;
      else params.amenities = [...(params.amenities || "").split(",").filter(Boolean), chip.value].join(",");
    });
    getHotels(params)
      .then(({ data }) => setHotels(data))
      .catch((e) => error(e.message))
      .finally(() => setLoading(false));
  }, [query, sort, activeChips, error]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchHotels(); }, [fetchHotels]);

  const toggleChip = (chip) => {
    setActiveChips((prev) =>
      prev.some((c) => c.label === chip.label)
        ? prev.filter((c) => c.label !== chip.label)
        : [...prev, chip]
    );
  };

  return (
    <>
      {/* Hero / Search */}
      <section className="hero hotel-hero">
        <div className="container">
          <h1>Find your perfect stay.</h1>
          <p className="hero__subtitle">Handpicked hotels, verified reviews, and seamless booking—worldwide.</p>
          <form
            className="searchbar"
            onSubmit={(e) => { e.preventDefault(); fetchHotels(); }}
          >
            <div className="field">
              <label>Destination / Name</label>
              <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Where to?" />
            </div>
            <button className="btn btn--primary searchbar__submit" type="submit">Search</button>
          </form>
          <div className="filters">
            {FILTER_CHIPS.map((chip) => (
              <button
                key={chip.label}
                className={`chip${activeChips.some((c) => c.label === chip.label) ? " chip--active" : ""}`}
                onClick={() => toggleChip(chip)}
                type="button"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Results */}
      <main className="container layout">
        <aside className="side">
          <div className="card side__card">
            <h3>Explore</h3>
            <ul className="list">
              <li><strong>City Center:</strong> close to sights &amp; cafés.</li>
              <li><strong>Beachfront:</strong> sunrise views &amp; surf schools.</li>
              <li><strong>Old Town:</strong> heritage lanes &amp; food tours.</li>
            </ul>
            <hr style={{ margin: "10px 0", borderColor: "#eee" }} />
            <ul className="list">
              <li>Book stays with free cancellation for flexibility.</li>
              <li>Weekdays are often cheaper than weekends.</li>
              <li>Check amenities: Wi-Fi speed, AC, parking.</li>
            </ul>
          </div>
        </aside>

        <section className="results">
          <div className="results__header">
            <h2>{loading ? "Loading…" : `${hotels.length} stay${hotels.length !== 1 ? "s" : ""} found`}</h2>
            <select className="sort" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="recommended">Sort: Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating_desc">Rating: High to Low</option>
            </select>
          </div>
          {loading ? (
            <LoadingSpinner />
          ) : hotels.length === 0 ? (
            <div style={{ padding: "24px", background: "#fff", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-sm)" }}>
              <p style={{ color: "var(--text-muted)", marginBottom: "14px" }}>
                {query.trim()
                  ? `No hotels found for "${query.trim()}". Try another destination or browse all available hotels.`
                  : "No hotels found matching your selected filters."}
              </p>
              {(query.trim() || activeChips.length > 0) && (
                <button type="button" className="btn btn--primary" onClick={resetFilters}>
                  Browse all available hotels
                </button>
              )}
            </div>
          ) : (
            <div className="grid">
              {hotels.map((h) => (
                <HotelCard key={h._id} hotel={h} onView={setViewHotel} onBook={setBookHotel} />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Detail modal */}
      {viewHotel && (
        <Modal title={viewHotel.name} onClose={() => setViewHotel(null)}>
          <p style={{ color: "var(--text-muted)", marginBottom: "12px" }}>{viewHotel.description}</p>
          <ul className="amen">
            {viewHotel.amenities?.map((a) => <li key={a}>{a}</li>)}
          </ul>
          <div style={{ marginTop: "16px", display: "flex", gap: "10px" }}>
            <button
              className="btn btn--primary"
              disabled={(viewHotel.availableRooms ?? 0) <= 0}
              onClick={() => { setBookHotel(viewHotel); setViewHotel(null); }}
            >
              {(viewHotel.availableRooms ?? 0) <= 0 ? "Sold Out" : "Book this stay"}
            </button>
            <button className="btn btn--ghost" onClick={() => setViewHotel(null)}>Close</button>
          </div>
        </Modal>
      )}

      {/* Booking modal */}
      {bookHotel && <BookingModal hotel={bookHotel} onClose={() => setBookHotel(null)} onRefresh={fetchHotels} />}
    </>
  );
}
