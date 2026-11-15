document.addEventListener("DOMContentLoaded", () => {
  setupSmoothScroll();
  setupSheetsAndModals();
  setupFilterChips();
});

function setupSmoothScroll() {
  const hotelLinks = document.querySelectorAll('a[href^="#hotel-"]');
  hotelLinks.forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();
      const target = document.querySelector(link.getAttribute("href"));
      if (target) {
        target.style.display = "flex"; 
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  });
}

function setupSheetsAndModals() {
  const closeElements = document.querySelectorAll(".sheet_close, .modal_overlay, .btn--ghost");

  closeElements.forEach(el => {
    el.addEventListener("click", e => {
      e.preventDefault();
      closeAllSheetsAndModals();
    });
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeAllSheetsAndModals();
  });

  function closeAllSheetsAndModals() {
    document.querySelectorAll(".sheet, .modal").forEach(el => {
      el.style.display = "none";
    });
    window.location.hash = "";
  }
}

function setupFilterChips() {
  const chips = document.querySelectorAll(".chip");
  chips.forEach(chip => {
    chip.addEventListener("click", e => {
      e.preventDefault();
      chip.classList.toggle("active");
    });
  });
}