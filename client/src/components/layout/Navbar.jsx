import { NavLink, Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/");
    setMenuOpen(false);
  };

  const close = () => setMenuOpen(false);

  return (
    <nav className="navbar">
      <Link to="/" className="navbar__logo" onClick={close}>
        buzzTehlo
      </Link>

      {/* hamburger */}
      <button
        className={`navbar__hamburger${menuOpen ? " open" : ""}`}
        aria-label="Toggle menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((o) => !o)}
      >
        <span /><span /><span />
      </button>

      <ul className={`navbar__links${menuOpen ? " navbar__links--open" : ""}`}>
        <li><NavLink to="/" end onClick={close}>Home</NavLink></li>
        <li><NavLink to="/book" onClick={close}>Book</NavLink></li>
        <li><NavLink to="/hotels" onClick={close}>Hotel</NavLink></li>
        <li><NavLink to="/discover" onClick={close}>Discover</NavLink></li>
        <li><NavLink to="/community" onClick={close}>Community</NavLink></li>
        <li><NavLink to="/deals" onClick={close}>Special Deals</NavLink></li>
        <li><NavLink to="/about" onClick={close}>About us</NavLink></li>
        <li><NavLink to="/contact" onClick={close}>Contact us</NavLink></li>

        {user ? (
          <>
            <li>
              <NavLink to="/my-bookings" className="navbar__user-badge" onClick={close}>
                👤 {user.name?.split(" ")[0]}
              </NavLink>
            </li>
            <li>
              <button className="btn btn--ghost navbar__logout" onClick={handleLogout}>
                Logout
              </button>
            </li>
          </>
        ) : (
          <>
            <li><NavLink to="/login" className="btn btn--ghost" onClick={close}>Login</NavLink></li>
            <li><NavLink to="/register" className="btn btn--primary" onClick={close}>Register</NavLink></li>
          </>
        )}
      </ul>
    </nav>
  );
}
