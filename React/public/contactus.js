document.querySelectorAll('nav ul li a[href^="#"]').forEach(link => {
  link.addEventListener('click', function(e) {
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
const form = document.querySelector("form");
form.addEventListener("submit", function(e) {
  e.preventDefault();
  const name = form.name.value.trim();
  const email = form.email.value.trim();
  const message = form.message.value.trim();
  if (!name || !email || !message) {
    alert("Please fill out all fields before submitting.");
    return;
  }
  alert("Thank you for contacting buzzTehlo! We'll get back to you soon.");
  form.reset();
});