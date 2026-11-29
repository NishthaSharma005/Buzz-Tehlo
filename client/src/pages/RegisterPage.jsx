import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import GoogleSignInButton from "../components/auth/GoogleSignInButton.jsx";

const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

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
    if (!STRONG_PASSWORD_REGEX.test(form.password)) {
      error("Password must be at least 8 characters and include uppercase, lowercase, number, and special character.");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        name: form.name,
        email: form.email,
        password: form.password,
        ...(form.username.trim() ? { username: form.username.trim() } : {}),
      };
      await register(payload);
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

          <label htmlFor="username">Username (optional)</label>
          <input id="username" name="username" type="text" placeholder="janedoe (optional)" value={form.username} onChange={handle} />

          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" placeholder="you@example.com" value={form.email} onChange={handle} required />

          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" placeholder="Min. 8 characters" value={form.password} onChange={handle} required minLength={8} />
          <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "4px", lineHeight: 1.4 }}>
            Use at least 8 characters with uppercase, lowercase, a number, and a special character.
          </p>

          <label htmlFor="confirm">Confirm Password</label>
          <input id="confirm" name="confirm" type="password" placeholder="Repeat password" value={form.confirm} onChange={handle} required />

          <button className="btn btn--primary auth-form__submit" type="submit" disabled={busy}>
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
