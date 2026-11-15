import React from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import DestinationCarousel from "./components/DestinationCarousel";
import Footer from "./components/Footer";
import "./home.css";

function App() {
  return (
    <>
      <Navbar />
      <Hero />
      <DestinationCarousel />
      <Footer />
    </>
  );
}

export default App;