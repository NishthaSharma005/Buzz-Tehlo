document.addEventListener("DOMContentLoaded", () => {
  const discoverHeading = document.querySelector(".discover-section h1");
  if (discoverHeading) {
    const hour = new Date().getHours();
    let greeting = "Discover New Adventures";

    if (hour < 12) {
      greeting = "Good Morning! Discover New Adventures";
    } else if (hour < 18) {
      greeting = "Good Afternoon! Discover New Adventures";
    } else {
      greeting = "Good Evening! Discover New Adventures";
    }

    discoverHeading.textContent = greeting;
  }

  const links = document.querySelectorAll('a[href^="#"]');
  links.forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();
      const target = document.querySelector(link.getAttribute("href"));
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
      }
    });
  });
});