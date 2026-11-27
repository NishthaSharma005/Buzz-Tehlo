import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { fetchHealthStatus } from "./api/apiClient";

function Navbar() {
  return (
    <nav className="navbar">
      <Link to="/" className="navbar__logo">
        buzzTehlo
      </Link>
      <ul className="navbar__links">
        <li><Link to="/" className="active">Home</Link></li>
        <li><Link to="/book">Book</Link></li>
        <li><Link to="/hotels">Hotel</Link></li>
        <li><Link to="/discover">Discover</Link></li>
        <li><Link to="/community">Community</Link></li>
        <li><Link to="/deals">Special Deals</Link></li>
        <li><Link to="/about">About us</Link></li>
        <li><Link to="/contact">Contact us</Link></li>
        <li><Link to="/login" className="btn">Login</Link></li>
      </ul>
    </nav>
  );
}

function HomePlaceholder() {
  const [health, setHealth] = useState({ state: "checking", data: null });

  useEffect(() => {
    let active = true;
    fetchHealthStatus()
      .then((data) => {
        if (active) setHealth({ state: "ok", data });
      })
      .catch(() => {
        if (active) setHealth({ state: "error", data: null });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero__content">
          <h1>Plan Your Dream Trip</h1>
          <p>Book flights, hotels, and adventures – all in one place.</p>
          <Link to="/discover" className="btn">
            Explore Now
          </Link>
        </div>
      </section>

      <section className="status-banner">
        <div>
          <h2 style={{ color: "var(--brand-navy)", fontSize: "1.2rem" }}>
            buzzTehlo MERN Architecture Ready
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>
            React + Vite client connected to Express API server.
          </p>
        </div>
        {health.state === "checking" && (
          <span className="status-pill status-pill--warn">Checking API...</span>
        )}
        {health.state === "ok" && (
          <span className="status-pill status-pill--ok">
            API {health.data.status.toUpperCase()} • {health.data.service}
          </span>
        )}
        {health.state === "error" && (
          <span className="status-pill status-pill--warn">
            API Offline (start server on port 5000)
          </span>
        )}
      </section>
    </>
  );
}

function ComingSoonPage({ title }) {
  return (
    <section className="status-banner" style={{ marginTop: "40px" }}>
      <div>
        <h1 style={{ color: "var(--brand-navy)" }}>{title}</h1>
        <p style={{ color: "var(--text-muted)" }}>
          This page will be migrated in the upcoming phases.
        </p>
      </div>
      <Link to="/" className="btn">
        Back to Home
      </Link>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <p>&copy; {new Date().getFullYear()} buzzTehlo. All rights reserved.</p>
      <div className="footer__links">
        <Link to="/terms">Terms</Link>
        <Link to="/privacy">Privacy</Link>
        <Link to="/cookies">Cookies</Link>
      </div>
    </footer>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<HomePlaceholder />} />
          <Route path="/book" element={<ComingSoonPage title="Book Transportation" />} />
          <Route path="/hotels" element={<ComingSoonPage title="Hotels" />} />
          <Route path="/discover" element={<ComingSoonPage title="Discover" />} />
          <Route path="/community" element={<ComingSoonPage title="Community" />} />
          <Route path="/deals" element={<ComingSoonPage title="Special Deals" />} />
          <Route path="/about" element={<ComingSoonPage title="About Us" />} />
          <Route path="/contact" element={<ComingSoonPage title="Contact Us" />} />
          <Route path="/login" element={<ComingSoonPage title="Login" />} />
          <Route path="*" element={<ComingSoonPage title="Page Not Found" />} />
        </Routes>
      </main>
      <Footer />
    </BrowserRouter>
  );
}

export default App;
