export default function LegalPage({ page }) {
  const content = {
    terms: {
      title: "Terms of Service",
      body: `Welcome to buzzTehlo. By using our platform, you agree to these terms.

**1. Bookings**
All bookings are subject to availability and confirmation. Prices displayed are in Indian Rupees (₹) and include applicable taxes unless stated otherwise.

**2. Cancellations**
Cancellation policies vary by hotel and transport provider. Please review the specific policy before booking. buzzTehlo's standard policy allows cancellation up to 48 hours before check-in for a full refund.

**3. User Accounts**
You are responsible for maintaining the confidentiality of your account credentials. You agree to notify us immediately of any unauthorized use.

**4. Limitation of Liability**
buzzTehlo acts as a travel aggregator and is not directly responsible for the services provided by hotels, airlines, or transport companies listed on our platform.

**5. Changes to Terms**
We reserve the right to update these terms at any time. Continued use of the platform constitutes acceptance of the updated terms.`,
    },
    privacy: {
      title: "Privacy Policy",
      body: `Your privacy matters to us. This policy explains how buzzTehlo collects, uses, and protects your personal information.

**Information We Collect**
- Account information (name, email, username)
- Booking details (dates, destinations, guest information)
- Usage data (pages visited, search queries)

**How We Use Your Information**
- To process bookings and send confirmation emails
- To improve our platform and personalize your experience
- To send promotional offers (you can opt out at any time)

**Data Security**
Passwords are hashed using bcrypt. All data is transmitted over HTTPS. We never sell your personal information to third parties.

**Your Rights**
You have the right to access, correct, or delete your personal data. Contact us at privacy@buzzTehlo.com to exercise these rights.`,
    },
    cookies: {
      title: "Cookie Policy",
      body: `buzzTehlo uses cookies to enhance your browsing experience.

**What Are Cookies?**
Cookies are small text files stored on your device when you visit our website.

**Types of Cookies We Use**
- **Essential cookies:** Required for the platform to function (authentication, session management).
- **Analytics cookies:** Help us understand how visitors use the site (we use aggregated, anonymous data only).
- **Preference cookies:** Remember your settings and preferences.

**Managing Cookies**
You can disable cookies in your browser settings, but this may affect the functionality of certain features such as login and booking.

**Third-Party Cookies**
We may use third-party services (e.g. analytics) that set their own cookies. We do not control these cookies.`,
    },
  };

  const c = content[page] || content.terms;

  const renderBody = (text) =>
    text.split("\n\n").map((block, i) => {
      if (block.startsWith("**") && block.endsWith("**")) {
        return <h3 key={i} style={{ color: "var(--brand-navy)", margin: "20px 0 8px" }}>{block.replace(/\*\*/g, "")}</h3>;
      }
      return (
        <p key={i} style={{ marginBottom: "12px", lineHeight: 1.7 }}
          dangerouslySetInnerHTML={{
            __html: block.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"),
          }}
        />
      );
    });

  return (
    <>
      <header className="page-header">
        <h1>{c.title}</h1>
        <p>Last updated: {new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
      </header>
      <section style={{ maxWidth: "760px", margin: "0 auto 60px", padding: "0 20px" }}>
        <div style={{ background: "#fff", borderRadius: "var(--radius-md)", padding: "32px", boxShadow: "var(--shadow-sm)" }}>
          {renderBody(c.body)}
        </div>
      </section>
    </>
  );
}
