import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import GoogleSignInButton from "../components/auth/GoogleSignInButton.jsx";

export default function LoginPage() {
  const { login } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);

  const handle = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await login(form);
      success("Welcome back! 🎉");
      navigate(from, { replace: true });
    } catch (err) {
      error(err.message || "Login failed. Please check your credentials.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-card__title">Welcome Back</h1>
        <p className="auth-card__sub">Sign in to your buzzTehlo account</p>

        <form onSubmit={submit} className="auth-form">
          <label htmlFor="email">Email or Username</label>
          <input
            id="email"
            name="email"
            type="text"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handle}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={form.password}
            onChange={handle}
            required
          />

          <button className="btn btn--primary auth-form__submit" type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign In"}
          </button>
        </form>

        <div className="auth-divider"><span>or</span></div>
        <GoogleSignInButton text="signin_with" />

        <p className="auth-card__switch">
          Don&apos;t have an account?{" "}
          <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}
