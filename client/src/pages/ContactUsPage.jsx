import { useState } from "react";
import { submitContact } from "../api/apiClient.js";
import { useToast } from "../context/ToastContext.jsx";

export default function ContactUsPage() {
  const { success, error } = useToast();
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [busy, setBusy] = useState(false);

  const handle = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await submitContact(form);
      success("Message sent! We'll get back to you within 24 hours. 📬");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      error(err.message || "Failed to send message. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <header className="page-header">
        <h1>Contact Us</h1>
        <p>We&apos;d love to hear from you—whether you&apos;re planning your next adventure or need help with a booking.</p>
      </header>

      <section className="contact-section">
        <div className="contact-wrapper">
          <form onSubmit={submit}>
            <label htmlFor="name">Full Name</label>
            <input id="name" name="name" type="text" placeholder="Your name" required value={form.name} onChange={handle} />

            <label htmlFor="email">Email Address</label>
            <input id="email" name="email" type="email" placeholder="you@example.com" required value={form.email} onChange={handle} />

            <label htmlFor="subject">Subject</label>
            <input id="subject" name="subject" type="text" placeholder="How can we help?" value={form.subject} onChange={handle} />

            <label htmlFor="message">Your Message</label>
            <textarea id="message" name="message" rows={6} placeholder="Type your message here..." required value={form.message} onChange={handle} />

            <button type="submit" className="btn" disabled={busy}>
              {busy ? "Sending…" : "Submit"}
            </button>
          </form>

          <div className="info">
            <h3 style={{ color: "var(--brand-navy)", marginBottom: "16px" }}>Get in touch</h3>
            <p><strong>📧 Email:</strong> support@buzzTehlo.com</p>
            <p><strong>📞 Phone:</strong> +91 98765 43210</p>
            <p><strong>📍 Address:</strong> 42 Explorer Lane, Rajpura, Punjab, India</p>
            <div style={{ marginTop: "24px", padding: "16px", background: "var(--surface-ice)", borderRadius: "var(--radius-sm)" }}>
              <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
                ⏰ We respond to all inquiries within <strong>24 hours</strong> on business days.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
