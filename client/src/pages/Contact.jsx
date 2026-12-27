import React, { useState } from "react";
import "./InfoPages.css";

const EMAIL = "avneetsingh.8979@gmail.com";
const PHONE_DISPLAY = "+91 89549 32320";
const PHONE_HREF = "tel:+918954932320";
const GITHUB_URL = "https://github.com/Avneet-singh-rainu/EatCode";
const GITHUB_DISPLAY = "github.com/Avneet-singh-rainu/EatCode";

const MailIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M2 4h12v8H2z" stroke="currentColor" strokeWidth="1.4" />
    <path d="M2.5 4.5 8 9l5.5-4.5" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

const PhoneIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M3.5 2.5c1 1.5 1 3 .3 4l-.8.9c.6 1.6 2 3 3.6 3.6l.9-.8c1-.7 2.5-.7 4 .3l1 .7c.4 1.6-.6 3.1-2.2 3.4-4.3.8-8.7-3.6-9.5-7.9-.3-1.6 1.2-2.6 2.8-2.2Z"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

const GlobeIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M8 1.5c1.8 1.9 2.8 4 2.8 6.5S9.8 12.6 8 14.5c-1.8-1.9-2.8-4-2.8-6.5S6.2 3.4 8 1.5Z"
      stroke="currentColor"
      strokeWidth="1.3"
    />
    <path d="M2.6 5.6h10.8M2.6 10.4h10.8" stroke="currentColor" strokeWidth="1.1" />
  </svg>
);

const CheckIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M3 8.5 6.5 12 13 4"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const CONTACT_ROWS = [
  {
    label: "Email",
    value: EMAIL,
    href: `mailto:${EMAIL}`,
    icon: <MailIcon />,
  },
  {
    label: "Phone",
    value: PHONE_DISPLAY,
    href: PHONE_HREF,
    icon: <PhoneIcon />,
  },
  {
    label: "GitHub",
    value: GITHUB_DISPLAY,
    href: GITHUB_URL,
    external: true,
    icon: <GlobeIcon />,
  },
];

const Contact = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
    if (error) setError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(formData.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    const name = formData.name.trim();
    const email = formData.email.trim();
    const message = formData.message.trim();

    const mailtoLink = `mailto:${EMAIL}?subject=Contact from ${encodeURIComponent(
      name
    )}&body=${encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`
    )}`;

    window.location.href = mailtoLink;

    setFormData({ name: "", email: "", message: "" });
    setError("");
    setSubmitted(true);
  };

  return (
    <main className="ec-info-page ec-contact-page">
      <div className="ec-info-container">
        <header className="ec-contact-head">
          <p className="ec-info-eyebrow">Contact</p>
          <h1>
            Get in <span className="ec-info-grad">touch</span>
          </h1>
          <p className="ec-info-lead">
            Questions, bug reports, or ideas for a new topic — send a message
            and we&apos;ll get back to you within a day or two.
          </p>
        </header>

        <div className="ec-contact-grid">
          <div className="ec-contact-info">
            {CONTACT_ROWS.map((row) => (
              <a
                key={row.label}
                href={row.href}
                className="ec-info-card ec-contact-row"
                {...(row.external
                  ? { target: "_blank", rel: "noreferrer" }
                  : {})}
              >
                <span className="ec-info-icon" aria-hidden="true">
                  {row.icon}
                </span>
                <span className="ec-contact-row-text">
                  <span className="ec-contact-row-label">{row.label}</span>
                  <strong className="ec-contact-row-value">{row.value}</strong>
                </span>
              </a>
            ))}
            <p className="ec-contact-reply">
              <span className="ec-contact-reply-dot" aria-hidden="true" />
              Usually replies within 1–2 business days
            </p>
          </div>

          <section
            className="ec-info-card ec-contact-form-card"
            aria-labelledby="contact-form-title"
          >
            {submitted ? (
              <div className="ec-contact-success" role="status">
                <span className="ec-info-icon" aria-hidden="true">
                  <CheckIcon />
                </span>
                <h2>Thank you!</h2>
                <p>
                  Your message is ready in your email app. If nothing opened,
                  email us directly at <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.
                </p>
                <button
                  type="button"
                  className="ec-info-btn ec-info-btn-secondary"
                  onClick={() => setSubmitted(false)}
                >
                  Send another message
                </button>
              </div>
            ) : (
              <>
                <h2 id="contact-form-title">Send a message</h2>
                <form className="ec-contact-form" onSubmit={handleSubmit}>
                  <div className="ec-contact-field">
                    <label htmlFor="contact-name">Name</label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      className="ec-contact-fld"
                      placeholder="Your name"
                      value={formData.name}
                      onChange={handleChange}
                      autoComplete="name"
                      required
                    />
                  </div>
                  <div className="ec-contact-field">
                    <label htmlFor="contact-email">Email</label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      className="ec-contact-fld"
                      placeholder="you@example.com"
                      value={formData.email}
                      onChange={handleChange}
                      autoComplete="email"
                      required
                      aria-invalid={error ? "true" : undefined}
                      aria-describedby={error ? "contact-email-error" : undefined}
                    />
                    {error && (
                      <p
                        id="contact-email-error"
                        className="ec-contact-error"
                        role="alert"
                      >
                        {error}
                      </p>
                    )}
                  </div>
                  <div className="ec-contact-field">
                    <label htmlFor="contact-message">Message</label>
                    <textarea
                      id="contact-message"
                      name="message"
                      className="ec-contact-fld"
                      rows={5}
                      placeholder="How can we help?"
                      value={formData.message}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <button type="submit" className="ec-info-btn ec-info-btn-primary">
                    Send message
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
};

export default Contact;
