document.addEventListener("DOMContentLoaded", () => {
  const dealButtons = document.querySelectorAll(".deal-content button");

  dealButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const dealCard = button.closest(".deal-card");
      const destination = dealCard.querySelector("h2").textContent;
      const priceText = dealCard.querySelector(".price").childNodes[0].textContent.trim();

      alert(`You've selected: ${destination}\nPrice: ${priceText}\nProceeding to booking...`);

      const bookingUrl = `hotel.html?destination=${encodeURIComponent(destination)}&price=${encodeURIComponent(priceText)}`;
      window.location.href = bookingUrl;
    });
  });

  const header = document.querySelector("header p");
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });
  header.textContent += ` | Updated: ${today}`;
});