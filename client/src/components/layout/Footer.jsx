import { Link } from "react-router-dom";

export default function Footer() {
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
