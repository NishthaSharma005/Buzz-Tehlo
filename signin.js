document.querySelector("form").addEventListener("submit", function (e) {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("ConfirmPassword").value;
    const existingAlert = document.querySelector(".alert");
    if (existingAlert) existingAlert.remove();
    const alert = document.createElement("div");
    alert.className = "alert";
    alert.setAttribute("role", "alert");
    alert.style.marginBottom = "15px";
    alert.style.fontWeight = "bold";
    if (!username || !password || !confirmPassword) {
      alert.style.color = "red";
      alert.textContent = "All fields are required.";
      this.prepend(alert);
      e.preventDefault();
    } else if (password !== confirmPassword) {
      alert.style.color = "red";
      alert.textContent = "Passwords do not match.";
      this.prepend(alert);
      e.preventDefault();
    } else {
      alert.style.color = "green";
      alert.textContent = "Sign-in successful! Redirecting...";
      this.prepend(alert);
      e.preventDefault(); 
      setTimeout(() => {
        window.location.href = "home.html"; 
      }, 1500);
    }
  });
