import React from "react";
const Navbar = () => {
  return (
    <nav>
      <h4 className="logo">buzzTehlo</h4>
      <ul className="nav-links">
        {/* Home points to React root ("/") */}
        <li><a href="/">Home</a></li>

        {/* Other pages remain static HTML */}
        <li><a href="/book.html">Book</a></li>
        <li><a href="/hotel.html">Hotel</a></li>
        <li><a href="/discover.html">Discover</a></li>
        <li><a href="/community.html">Community</a></li>
        <li><a href="/specialdeals.html">Special Deals</a></li>
        <li><a href="/aboutus.html">About us</a></li>
        <li><a href="/contactus.html">Contact us</a></li>

        {/* Buttons */}
        <li><a href="/login.html" className="btn login-btn">Login</a></li>
        <li><a href="/logout.html" className="btn logout-btn">Logout</a></li>
      </ul>
    </nav>
  );
};

export default Navbar;