document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("loginForm");
  const username = document.getElementById("username");
  const password = document.getElementById("password");
  const errorMessage = document.getElementById("errorMessage");

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    const userValue = username.value.trim();
    const passValue = password.value.trim();

    errorMessage.textContent = "";

    if (userValue === "" || passValue === "") {
      errorMessage.textContent = "Please fill in both fields.";
      errorMessage.style.color = "red";
      return;
    }

    if (passValue.length < 6) {
      errorMessage.textContent = "Password must be at least 6 characters long.";
      errorMessage.style.color = "red";
      return;
    }

   
    if (userValue === "admin" && passValue === "admin123") {
      errorMessage.textContent = "Login successful! Redirecting...";
      errorMessage.style.color = "green";

      setTimeout(() => {
        window.location.href = "Home.html";
      }, 1500);
    } else {
      errorMessage.textContent = "Invalid username or password.";
      errorMessage.style.color = "red";
    }
  });
});