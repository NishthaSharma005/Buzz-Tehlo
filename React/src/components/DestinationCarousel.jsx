import React, { useRef, useEffect } from "react";
const destinations = [
  { img: "./img/paris.jpg", title: "Paris", desc: "The city of lights, love, and art" },
  { img: "./img/bali.jpg", title: "Bali", desc: "Tropical beaches and serene temples" },
  { img: "./img/switzerland.png", title: "Switzerland", desc: "Snowy Alps and breathtaking landscapes" },
  { img: "./img/dubai.jpg", title: "Dubai", desc: "Luxury shopping, modern architecture, and nightlife" },
  { img: "./img/japan.avif", title: "Japan", desc: "Traditional culture meets cutting-edge technology" },
  { img: "./img/egypt.jpg", title: "Egypt", desc: "Home of pyramids, ancient history, and desert adventures" },
  { img: "./img/newyork.avif", title: "New York", desc: "The city that never sleeps" },
  { img: "./img/rome.jpg", title: "Rome", desc: "Historic and beautiful" }
];

const DestinationCarousel = () => {
  const carouselRef = useRef(null);

  useEffect(() => {
    const carousel = carouselRef.current;
    const nextBtn = document.getElementById("nextBtn");
    const prevBtn = document.getElementById("prevBtn");
    const firstCard = carousel.querySelector(".destination-card");

    if (!carousel || !nextBtn || !prevBtn || !firstCard) return;

    const style = getComputedStyle(carousel);
    const gap = parseFloat(style.gap) || 20;
    const cardWidth = Math.round(firstCard.getBoundingClientRect().width + gap);

    function updateButtons() {
      const maxScrollLeft = carousel.scrollWidth - carousel.clientWidth;
      prevBtn.disabled = carousel.scrollLeft <= 5;
      nextBtn.disabled = carousel.scrollLeft >= maxScrollLeft - 5;
    }

    nextBtn.addEventListener("click", () => {
      carousel.scrollBy({ left: cardWidth, behavior: "smooth" });
      setTimeout(updateButtons, 420);
    });

    prevBtn.addEventListener("click", () => {
      carousel.scrollBy({ left: -cardWidth, behavior: "smooth" });
      setTimeout(updateButtons, 420);
    });

    carousel.addEventListener("scroll", () => {
      requestAnimationFrame(updateButtons);
    });

    updateButtons();
  }, []);

  return (
    <section id="discover" className="discover">
      <h2>Top Destinations</h2>
      <div className="carousel-container">
        <button className="arrow prev" id="prevBtn">&#10094;</button>
        <div className="destination-carousel" id="carousel" ref={carouselRef}>
          {destinations.map((d, i) => (
            <div className="destination-card" key={i}>
              <img src={d.img} alt={d.title} />
              <h3>{d.title}</h3>
              <p>{d.desc}</p>
            </div>
          ))}
        </div>
        <button className="arrow next" id="nextBtn">&#10095;</button>
      </div>
    </section>
  );
};

export default DestinationCarousel;