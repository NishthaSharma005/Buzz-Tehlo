document.addEventListener("DOMContentLoaded", () => {
  const heroTitle = document.querySelector(".hero h1");
  const hour = new Date().getHours();
  heroTitle.textContent =
    hour < 12 ? "Good Morning! Find your perfect stay."
    : hour < 18 ? "Good Afternoon! Find your perfect stay."
    : "Good Evening! Find your perfect stay.";

  document.querySelectorAll(".chip").forEach(chip => {
    chip.addEventListener("click", e => {
      e.preventDefault();
      chip.classList.toggle("active");
    });
  });

  if (!document.querySelector("style[data-chip-style]")) {
    const style = document.createElement("style");
    style.setAttribute("data-chip-style", "1");
    style.textContent = `.chip.active{background:#0c3c78 !important;color:#fff !important;font-weight:600}`;
    document.head.appendChild(style);
  }

  const sortSelect = document.querySelector(".sort");
  const hotelGrid = document.querySelector(".grid");
  if (sortSelect && hotelGrid) {
    sortSelect.addEventListener("change", () => {
      const hotels = Array.from(hotelGrid.children);
      const val = sortSelect.value;

      hotels.sort((a, b) => {
        const priceA = parseInt(a.querySelector(".price").textContent.replace(/\D/g, "")) || 0;
        const priceB = parseInt(b.querySelector(".price").textContent.replace(/\D/g, "")) || 0;
        const ratingA = parseFloat(a.querySelector(".rating")?.textContent) || 0;
        const ratingB = parseFloat(b.querySelector(".rating")?.textContent) || 0;

        if (val.includes("Low to High")) return priceA - priceB;
        if (val.includes("High to Low")) return priceB - priceA;
        if (val.includes("Rating")) return ratingB - ratingA;
        return 0;
      });

      hotelGrid.innerHTML = "";
      hotels.forEach(h => hotelGrid.appendChild(h));
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href");
      if (!href || href === "#") return;

      const target = document.querySelector(href);
      if (!target) {
        return;
      }

      if (target.classList.contains("modal") || target.classList.contains("sheet")) {
        return;
      }


      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });

      history.replaceState(null, "", href);
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (location.hash) history.replaceState(null, "", " ");
    }
  });
});