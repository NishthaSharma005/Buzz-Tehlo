import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getDestinations } from "../api/apiClient.js";
import LoadingSpinner from "../components/common/LoadingSpinner.jsx";

export default function HomePage() {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const carouselRef = useRef(null);

  useEffect(() => {
    getDestinations()
      .then(({ data }) => setDestinations(data))
      .catch(() => setDestinations([]))
      .finally(() => setLoading(false));
  }, []);

  const CARDS_PER_VIEW = 3;
  const maxIndex = Math.max(0, destinations.length - CARDS_PER_VIEW);

  const scrollTo = (i) => {
    const newIndex = Math.min(Math.max(i, 0), maxIndex);
    setIndex(newIndex);
    if (carouselRef.current) {
      const cardWidth = carouselRef.current.firstChild?.offsetWidth + 45 || 0;
      carouselRef.current.scrollTo({ left: newIndex * cardWidth, behavior: "smooth" });
    }
  };

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="hero__content">
          <h1>Plan Your Dream Trip</h1>
          <p>Book flights, hotels, and adventures – all in one place.</p>
          <Link to="/discover" className="btn">Explore Now</Link>
        </div>
      </section>

      {/* Top Destinations Carousel */}
      <section className="discover" style={{ padding: "30px 40px" }}>
        <h2 style={{ fontSize: "25px", marginBottom: "5px", color: "var(--brand-navy)", textAlign: "center" }}>
          Top Destinations
        </h2>
        {loading ? (
          <LoadingSpinner message="Loading destinations…" />
        ) : (
          <div className="carousel-container">
            <button
              className="arrow prev"
              onClick={() => scrollTo(index - 1)}
              disabled={index === 0}
              aria-label="Previous"
            >
              &#10094;
            </button>
            <div className="destination-carousel" ref={carouselRef}>
              {destinations.map((dest) => (
                <div className="destination-card" key={dest._id}>
                  <img
                    src={dest.image?.startsWith("/") ? dest.image : `/images/${dest.image}`}
                    alt={dest.name}
                    onError={(e) => { e.target.src = "/images/hero.avif"; }}
                  />
                  <h3>{dest.name}</h3>
                  <p>{dest.description?.slice(0, 60)}…</p>
                </div>
              ))}
            </div>
            <button
              className="arrow next"
              onClick={() => scrollTo(index + 1)}
              disabled={index >= maxIndex}
              aria-label="Next"
            >
              &#10095;
            </button>
          </div>
        )}
      </section>

      {/* Quick Links */}
      <section style={{ maxWidth: "900px", margin: "0 auto 40px", padding: "0 20px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
        {[
          { to: "/book", emoji: "✈️", label: "Book Transport" },
          { to: "/hotels", emoji: "🏨", label: "Find Hotels" },
          { to: "/deals", emoji: "🏷️", label: "Special Deals" },
          { to: "/community", emoji: "🌍", label: "Community" },
        ].map(({ to, emoji, label }) => (
          <Link
            key={to}
            to={to}
            className="quick-link-card"
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", padding: "24px", background: "#fff", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-sm)", textDecoration: "none", color: "var(--brand-navy)", fontWeight: 600, fontSize: "15px", transition: "transform 0.2s", textAlign: "center" }}
          >
            <span style={{ fontSize: "2rem" }}>{emoji}</span>
            {label}
          </Link>
        ))}
      </section>
    </>
  );
}
