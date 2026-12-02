"use client";

import { useState } from "react";
import SITE_CONFIG from "@/data/site-config";

export default function ContactSection() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [errors, setErrors] = useState({});
  const [note, setNote] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const validate = () => {
    const errs = {};
    if (formData.name.trim().length < 2) {
      errs.name = "Please tell us your name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errs.email = "That email doesn't look right — check for typos.";
    }
    if (formData.phone.trim() && !/^[+\d][\d\s()-]{6,}$/.test(formData.phone.trim())) {
      errs.phone = "Use digits (and +, spaces) — or leave it empty.";
    }
    if (formData.message.trim().length < 10) {
      errs.message = "A few more words help us reply usefully.";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const to = SITE_CONFIG.contact.email || "iedc@siasindia.org";
    const subject = `Message from ${formData.name} — iedcsias.github.io`;
    const body = `${formData.message}\n\n— ${formData.name}\nEmail: ${formData.email}${
      formData.phone ? "\nPhone: " + formData.phone : ""
    }`;

    window.location.href = `mailto:${to}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;

    setNote(
      `Your email app should open now — hit send there and we'll reply to ${formData.email}.`
    );
    setIsSuccess(true);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: null });
    }
  };

  return (
    <section className="contact-sage-section" id="contact">
      <div className="container contact-sage-container">
        
        {/* Section Header matching clean line-bracketed theme */}
        <div className="contact-sage-head">
          <span className="contact-head-rule-left" aria-hidden="true" />
          <h2 className="contact-title-text">LET'S TALK</h2>
          <span className="contact-head-rule" aria-hidden="true" />
        </div>

        {/* Big Lime Card Architecture matching Reference Photo */}
        <div className="contact-banner-card">
          <div className="contact-grid">
            
            {/* Left Column: Bold Typography & Details */}
            <div className="contact-info">
              <h3 className="contact-hero-tagline">
                HAVE AN IDEA?<br />
                LET'S BUILD<br />
                IT TOGETHER.
              </h3>
              
              <p className="contact-intro-copy">
                Got a breakthrough concept, a question, or want to partner with us? We love backing founders and students from day one.
              </p>

              <div className="contact-channels-list">
                <div className="contact-channel-item">
                  <span className="channel-label">LOCATION</span>
                  <p className="channel-val">
                    Safi Institute of Advanced Study (SIAS)<br />
                    Rasia Nagar, Vazhayoor East, Kerala 673633
                  </p>
                </div>

                <div className="contact-channel-item">
                  <span className="channel-label">DIRECT EMAIL & PHONE</span>
                  <p className="channel-val">
                    <a href={`mailto:${SITE_CONFIG.contact.email}`}>{SITE_CONFIG.contact.email}</a>
                    <span className="channel-sep">·</span>
                    <a href={`tel:${SITE_CONFIG.contact.phone.replace(/\s+/g, "")}`}>{SITE_CONFIG.contact.phone}</a>
                  </p>
                </div>

                <div className="contact-channel-item">
                  <span className="channel-label">COMMUNITY</span>
                  <p className="channel-val">
                    <a href={SITE_CONFIG.contact.instagram} target="_blank" rel="noopener noreferrer">
                      Instagram — {SITE_CONFIG.contact.instagramHandle}
                    </a>
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Brutalist 3D Hard-Shadow Card with Ribbon Banner */}
            <div className="brutalist-card-wrapper">
              <div className="brutalist-card">
                
                {/* Diagonal Ribbon Banner (SUBSCRIBE / JOIN US) */}
                <div className="brutalist-banner">
                  <span className="brutalist-banner-text">IDEA BOX</span>
                  <span className="brutalist-banner-text">JOIN US</span>
                </div>

                <span className="brutalist-card-title">LET'S CONNECT</span>
                <p className="brutalist-card-subtitle">
                  Pitch your startup idea or get in touch with our team.
                </p>

                <form className="brutalist-form" id="contactForm" noValidate onSubmit={handleSubmit}>
                  <div className="brutalist-field">
                    <input
                      type="text"
                      id="cfName"
                      name="name"
                      suppressHydrationWarning
                      autoComplete="name"
                      required
                      placeholder="Your Name"
                      value={formData.name}
                      onChange={handleChange}
                      aria-invalid={errors.name ? "true" : "false"}
                    />
                    {errors.name && <p className="field-error">{errors.name}</p>}
                  </div>

                  <div className="brutalist-field">
                    <input
                      type="email"
                      id="cfEmail"
                      name="email"
                      suppressHydrationWarning
                      autoComplete="email"
                      required
                      placeholder="Your Email"
                      value={formData.email}
                      onChange={handleChange}
                      aria-invalid={errors.email ? "true" : "false"}
                    />
                    {errors.email && <p className="field-error">{errors.email}</p>}
                  </div>

                  <div className="brutalist-field">
                    <input
                      type="tel"
                      id="cfPhone"
                      name="phone"
                      suppressHydrationWarning
                      autoComplete="tel"
                      placeholder="Phone (optional)"
                      value={formData.phone}
                      onChange={handleChange}
                      aria-invalid={errors.phone ? "true" : "false"}
                    />
                    {errors.phone && <p className="field-error">{errors.phone}</p>}
                  </div>

                  <div className="brutalist-field">
                    <textarea
                      id="cfMessage"
                      name="message"
                      rows="3"
                      required
                      placeholder="Your Idea or Message..."
                      value={formData.message}
                      onChange={handleChange}
                      aria-invalid={errors.message ? "true" : "false"}
                    ></textarea>
                    {errors.message && <p className="field-error">{errors.message}</p>}
                  </div>

                  {/* High-impact 3D Brutalist Submit Button */}
                  <button type="submit" className="brutalist-sign-up" suppressHydrationWarning>
                    SEND MESSAGE
                  </button>
                  
                  {isSuccess && note && (
                    <p className="form-note is-success" id="formNote">
                      {note}
                    </p>
                  )}
                </form>

              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
}
