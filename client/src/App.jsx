import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/layout/Navbar.jsx";
import Footer from "./components/layout/Footer.jsx";
import ProtectedRoute from "./components/layout/ProtectedRoute.jsx";

import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import HotelsPage from "./pages/HotelsPage.jsx";
import BookPage from "./pages/BookPage.jsx";
import DiscoverPage from "./pages/DiscoverPage.jsx";
import CommunityPage from "./pages/CommunityPage.jsx";
import SpecialDealsPage from "./pages/SpecialDealsPage.jsx";
import AboutUsPage from "./pages/AboutUsPage.jsx";
import ContactUsPage from "./pages/ContactUsPage.jsx";
import MyBookingsPage from "./pages/MyBookingsPage.jsx";
import LegalPage from "./pages/LegalPage.jsx";

function NotFoundPage() {
  return (
    <div style={{ textAlign: "center", padding: "80px 20px" }}>
      <p style={{ fontSize: "4rem" }}>🗺️</p>
      <h1 style={{ color: "var(--brand-navy)", margin: "16px 0 8px" }}>404 — Page Not Found</h1>
      <p style={{ color: "var(--text-muted)", marginBottom: "24px" }}>
        Looks like this destination doesn&apos;t exist.
      </p>
      <a href="/" className="btn">Back to Home</a>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/hotels" element={<HotelsPage />} />
          <Route path="/book" element={<BookPage />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/deals" element={<SpecialDealsPage />} />
          <Route path="/about" element={<AboutUsPage />} />
          <Route path="/contact" element={<ContactUsPage />} />
          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute>
                <MyBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/terms" element={<LegalPage page="terms" />} />
          <Route path="/privacy" element={<LegalPage page="privacy" />} />
          <Route path="/cookies" element={<LegalPage page="cookies" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </BrowserRouter>
  );
}
