import React, { useState } from "react";
import Links from "./Links";

const SignInForm = () => {
  const [alert, setAlert] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const username = e.target.username.value.trim();
    const password = e.target.password.value;
    const confirmPassword = e.target.ConfirmPassword.value;

    if (!username || !password || !confirmPassword) {
      setAlert({ type: "error", message: "All fields are required." });
    } else if (password !== confirmPassword) {
      setAlert({ type: "error", message: "Passwords do not match." });
    } else {
      setAlert({ type: "success", message: "Sign-in successful! Redirecting..." });
      setTimeout(() => {
        window.location.href = "home.html";
      }, 1500);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {alert && (
        <div
          className="alert"
          role="alert"
          style={{
            marginBottom: "15px",
            fontWeight: "bold",
            color: alert.type === "error" ? "red" : "green",
          }}
        >
          {alert.message}
        </div>
      )}

      <label htmlFor="username">Username</label>
      <input type="text" id="username" name="username" placeholder="Enter your name" required />

      <label htmlFor="password">Password</label>
      <input type="password" id="password" name="password" placeholder="Enter your password" required />

      <label htmlFor="ConfirmPassword">Confirm Password</label>
      <input type="password" id="ConfirmPassword" name="ConfirmPassword" placeholder="Re-enter same password" required />

      <button type="submit">Sign In</button>
      <Links />
    </form>
  );
};

export default SignInForm;