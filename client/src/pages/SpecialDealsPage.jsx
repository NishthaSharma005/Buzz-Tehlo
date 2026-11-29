import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDeals } from "../api/apiClient.js";
import LoadingSpinner from "../components/common/LoadingSpinner.jsx";

export default function SpecialDealsPage() {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    getDeals()
      .then(({ data }) => setDeals(data))
      .finally(() => setLoading(false));
  }, []);

  const handleBook = (deal) => {
    const searchQuery =
      deal.destinationRef?.name ||
      deal.destination?.split(",")[0]?.trim() ||
      "";
    navigate(`/hotels?q=${encodeURIComponent(searchQuery)}&dealId=${deal._id}`);
  };

  return (
    <>
      <header className="page-header">
        <h1>Special Travel Deals</h1>
        <p>
          Explore the world with our handpicked packages—designed for every kind of traveler.
          <br />
          <small style={{ color: "var(--text-muted)" }}>
            Updated {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
          </small>
        </p>
      </header>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <section className="deals-section">
          {deals.map((deal) => (
            <div className="deal-card" key={deal._id}>
              <img
                src={deal.image?.startsWith("/") ? deal.image : `/images/${deal.image}`}
                alt={deal.title}
                onError={(e) => { e.target.src = "/images/hero.avif"; }}
              />
              <div className="deal-content">
                <h2>{deal.title}</h2>
                <p>{deal.description}</p>
                {deal.highlights?.length > 0 && (
                  <ul style={{ margin: "8px 0 12px 16px", color: "var(--text-muted)", fontSize: "0.9rem" }}>
                    {deal.highlights.map((h) => <li key={h}>{h}</li>)}
                  </ul>
                )}
                <p className="price">
                  ₹{deal.discountedPrice?.toLocaleString()}{" "}
                  <del>₹{deal.originalPrice?.toLocaleString()}</del>
                  {deal.durationDays && (
                    <span style={{ marginLeft: 8, fontSize: "0.85rem", color: "var(--text-muted)" }}>
                      · {deal.durationDays} days
                    </span>
                  )}
                </p>
                {deal.validUntil && (
                  <p style={{ fontSize: "0.82rem", color: "var(--brand-coral)", marginBottom: "10px" }}>
                    Valid until {new Date(deal.validUntil).toLocaleDateString("en-IN")}
                  </p>
                )}
                <button className="btn" onClick={() => handleBook(deal)}>Book Now</button>
              </div>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
