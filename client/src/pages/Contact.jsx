import React, { useState } from "react";
import { Link } from "react-router-dom";

const Contact = () => {
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const { name, email, message } = formData;
    const subject = encodeURIComponent(`EatCode message from ${name}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`);
    window.location.href = `mailto:avneetsingh.8979@gmail.com?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <main className="ec-info-page ec-contact-page min-h-screen">
      <div className="ec-contact-layout ec-info-container">
        <section className="ec-contact-intro">
          <span className="ec-about-kicker">LET'S TALK</span>
          <h1>Have a thought?<br /><em>Send it our way.</em></h1>
          <p>Found something confusing, have an idea for EatCode, or just want to say hello? Use the form and your email app will open with the message ready to send.</p>
          <div className="ec-contact-note"><span className="ec-contact-note-mark">↗</span><div><strong>A direct line to EatCode</strong><span>Your message is prepared in your default email application.</span></div></div>
          <Link to="/about" className="ec-contact-about-link">More about EatCode <span aria-hidden="true">→</span></Link>
        </section>

        <section className="ec-contact-form-panel">
          <div className="ec-contact-form-heading"><span>CONTACT FORM</span><span>01 / 01</span></div>
          {submitted ? (
            <div className="ec-contact-success" role="status">
              <span className="ec-contact-success-mark">✓</span>
              <h2>Your email draft is ready.</h2>
              <p>Complete and send it from your email application. Thanks for reaching out.</p>
              <button type="button" onClick={() => setSubmitted(false)}>Write another message</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="ec-contact-form">
              <label htmlFor="contact-name">Your name</label>
              <input id="contact-name" name="name" value={formData.name} onChange={handleChange} placeholder="How should we address you?" autoComplete="name" required />
              <label htmlFor="contact-email">Email address</label>
              <input id="contact-email" name="email" type="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" autoComplete="email" required />
              <label htmlFor="contact-message">What would you like to say?</label>
              <textarea id="contact-message" name="message" value={formData.message} onChange={handleChange} placeholder="Share your feedback, question or idea..." rows={6} required />
              <button type="submit">Prepare email <span aria-hidden="true">↗</span></button>
              <p className="ec-contact-form-foot">No external form service. Your email app handles delivery.</p>
            </form>
          )}
        </section>
      </div>
    </main>
  );
};

export default Contact;
