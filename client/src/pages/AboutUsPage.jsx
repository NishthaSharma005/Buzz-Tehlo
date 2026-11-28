import { useState } from "react";

const VALUES = [
  "🌍 Responsible and meaningful travel",
  "🤝 Community-driven recommendations",
  "💡 Learning through hands-on experience",
  "✈️ Affordable adventures for everyone",
];

export default function AboutUsPage() {
  const [openValue, setOpenValue] = useState(null);

  return (
    <>
      <header className="page-header">
        <h1>About buzzTehlo</h1>
        <p>Where passion meets adventure</p>
      </header>

      <section className="about-section">
        <h2>Our Story</h2>
        <p>
          buzzTehlo was founded by a group of passionate explorers who believe that travel is for
          everyone. Whether you&apos;re planning a solo backpacking trip through Southeast Asia or a
          luxury family holiday in Europe, we&apos;re here to make it effortless—with real data,
          honest prices, and a community that has your back.
        </p>

        <h2>Our Mission</h2>
        <p>
          We aim to bridge the gap between curiosity and experience—offering powerful booking tools,
          expert travel advice, and inspiring stories from around the world. buzzTehlo is a hub for
          creators, adventurers, and curious minds who seek both freedom and function.
        </p>

        <h2>Our Values</h2>
        <ul className="values">
          {VALUES.map((v) => (
            <li
              key={v}
              className={`value-item${openValue === v ? " value-item--open" : ""}`}
              onClick={() => setOpenValue(openValue === v ? null : v)}
              style={{ cursor: "pointer", padding: "10px 0", borderBottom: "1px solid #eee", listStyle: "none" }}
            >
              {v}
              {openValue === v && (
                <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "6px" }}>
                  This is a core pillar of everything we do at buzzTehlo.
                </p>
              )}
            </li>
          ))}
        </ul>

        <h2>Meet the Team</h2>
        <p>
          From mountain climbers to digital nomads, our team brings diverse expertise and a shared
          love for discovery. We&apos;re storytellers, travel testers, and lifelong learners—ready
          to help you explore the world with confidence.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "20px", marginTop: "30px" }}>
          {[
            { name: "Priya Sharma", role: "Co-Founder & CEO", emoji: "👩‍💼" },
            { name: "Arjun Mehta", role: "Head of Travel Ops", emoji: "🧳" },
            { name: "Lena Müller", role: "Community Manager", emoji: "🌍" },
            { name: "David Chen", role: "Lead Engineer", emoji: "💻" },
          ].map(({ name, role, emoji }) => (
            <div
              key={name}
              style={{ background: "#fff", borderRadius: "var(--radius-md)", padding: "24px", textAlign: "center", boxShadow: "var(--shadow-sm)" }}
            >
              <div style={{ fontSize: "2.5rem", marginBottom: "10px" }}>{emoji}</div>
              <h4 style={{ color: "var(--brand-navy)", marginBottom: "4px" }}>{name}</h4>
              <p style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>{role}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
