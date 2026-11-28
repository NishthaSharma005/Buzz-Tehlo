import { useEffect, useState } from "react";
import { getDestinations } from "../api/apiClient.js";
import LoadingSpinner from "../components/common/LoadingSpinner.jsx";

const CATEGORY_CARDS = [
  { key: "mountain", label: "Mountain Treks", emoji: "🏔️", desc: "Breathtaking trails for nature lovers and thrill seekers.", img: "/images/lakemountains.jpg" },
  { key: "beach", label: "Beach Escapes", emoji: "🏖️", desc: "Relax on sun-soaked beaches with crystal-clear water.", img: "/images/beach.jpg" },
  { key: "city", label: "City Breaks", emoji: "🏙️", desc: "Immerse in culture, cuisine, and nightlife in vibrant cities.", img: "/images/citystreet.webp" },
  { key: "nature", label: "Nature Retreats", emoji: "🌿", desc: "Disconnect and recharge in lush, peaceful forests.", img: "/images/forest.jpg" },
];

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  return "Good Evening";
}

export default function DiscoverPage() {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState(null);

  useEffect(() => {
    getDestinations()
      .then(({ data }) => setDestinations(data))
      .finally(() => setLoading(false));
  }, []);

  const filtered = activeCategory
    ? destinations.filter((d) => d.category === activeCategory)
    : destinations;

  return (
    <>
      <section className="discover-section">
        <h1>{getGreeting()}! Discover New Adventures</h1>
        <p>Explore hand-picked experiences and hidden gems from around the world.</p>

        {/* Category cards */}
        <div className="cards-container">
          {CATEGORY_CARDS.map((cat) => (
            <div
              key={cat.key}
              className={`discover-card${activeCategory === cat.key ? " discover-card--active" : ""}`}
              onClick={() => setActiveCategory(activeCategory === cat.key ? null : cat.key)}
              style={{ cursor: "pointer" }}
            >
              <img src={cat.img} alt={cat.label} onError={(e) => { e.target.src = "/images/hero.avif"; }} />
              <h3>{cat.emoji} {cat.label}</h3>
              <p>{cat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Destination list filtered by category */}
      {activeCategory && (
        <section style={{ maxWidth: "1100px", margin: "0 auto 40px", padding: "0 20px" }}>
          <h2 style={{ color: "var(--brand-navy)", marginBottom: "20px" }}>
            {CATEGORY_CARDS.find((c) => c.key === activeCategory)?.label} Destinations
          </h2>
          {loading ? (
            <LoadingSpinner />
          ) : filtered.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>No destinations in this category yet.</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "20px" }}>
              {filtered.map((dest) => (
                <div key={dest._id} className="destination-card" style={{ cursor: "default" }}>
                  <img src={dest.image?.startsWith("/") ? dest.image : `/images/${dest.image}`} alt={dest.name} onError={(e) => { e.target.src = "/images/hero.avif"; }} />
                  <h3>{dest.name}</h3>
                  <p>{dest.description?.slice(0, 80)}…</p>
                  {dest.averageBudgetPerDay && (
                    <p style={{ color: "var(--brand-navy)", fontWeight: 600, padding: "0 5px 8px" }}>
                      ~₹{dest.averageBudgetPerDay?.toLocaleString()} / day
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Adventures section */}
      <section style={{ maxWidth: "900px", margin: "0 auto 50px", padding: "0 20px", textAlign: "center" }}>
        <h2 style={{ color: "var(--brand-navy)", marginBottom: "16px" }}>Unique Adventures</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
          {[
            { img: "/images/paragliding.jpg", label: "Paragliding" },
            { img: "/images/hotairballoon.jpg", label: "Hot Air Balloon" },
            { img: "/images/adrenaline-alps-escape.jpeg", label: "Alpine Escape" },
            { img: "/images/zen-sakura-journey.jpeg", label: "Sakura Journey" },
          ].map(({ img, label }) => (
            <div key={label} style={{ borderRadius: "var(--radius-md)", overflow: "hidden", boxShadow: "var(--shadow-sm)", background: "#fff" }}>
              <img src={img} alt={label} style={{ width: "100%", height: "140px", objectFit: "cover" }} onError={(e) => { e.target.src = "/images/hero.avif"; }} />
              <p style={{ padding: "10px", fontWeight: 600, color: "var(--brand-navy)" }}>{label}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
