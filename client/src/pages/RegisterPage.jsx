import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import GoogleSignInButton from "../components/auth/GoogleSignInButton.jsx";

export default function RegisterPage() {
  const { register } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [busy, setBusy] = useState(false);

  const handle = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (form.password !== form.confirm) {
      error("Passwords do not match.");
      return;
    }
    if (form.password.length < 6) {
      error("Password must be at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      await register({ name: form.name, username: form.username, email: form.email, password: form.password });
      success("Account created! Welcome to buzzTehlo 🎉");
      navigate("/");
    } catch (err) {
      error(err.message || "Registration failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-card__title">Create Account</h1>
        <p className="auth-card__sub">Join the buzzTehlo travel community</p>

        <form onSubmit={submit} className="auth-form">
          <label htmlFor="name">Full Name</label>
          <input id="name" name="name" type="text" placeholder="Jane Doe" value={form.name} onChange={handle} required />

          <label htmlFor="username">Username</label>
          <input id="username" name="username" type="text" placeholder="janedoe" value={form.username} onChange={handle} required />

          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" placeholder="you@example.com" value={form.email} onChange={handle} required />

          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" placeholder="Min. 6 characters" value={form.password} onChange={handle} required minLength={6} />

          <label htmlFor="confirm">Confirm Password</label>
          <input id="confirm" name="confirm" type="password" placeholder="Repeat password" value={form.confirm} onChange={handle} required />

          <button className="btn auth-form__submit" type="submit" disabled={busy}>
            {busy ? "Creating account…" : "Create Account"}
          </button>
        </form>

        <div className="auth-divider"><span>or</span></div>
        <GoogleSignInButton text="signup_with" />

        <p className="auth-card__switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
