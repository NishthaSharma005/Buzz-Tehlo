document.querySelectorAll('nav ul li a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  });
});
document.addEventListener("DOMContentLoaded", () => {
  const footer = document.querySelector("footer p");
  const year = new Date().getFullYear();
  if (footer) {
    footer.innerHTML = `&copy; ${year} buzzTehlo. All rights reserved.`;
  }
});
const valuesHeader = document.querySelector("section h2:nth-of-type(3)");
const valuesList = document.querySelector("ul.values");
if (valuesHeader && valuesList) {
  valuesHeader.style.cursor = "pointer";
  valuesHeader.addEventListener("click", () => {
    valuesList.style.display = valuesList.style.display === "none" ? "block" : "none";
  });
}