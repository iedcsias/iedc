"use client";

import { useState } from "react";
import Link from "next/link";

export default function FaqSection() {
  const [openIdx, setOpenIdx] = useState(0); // First open by default like the reference

  const faqs = [
    {
      id: "faq1",
      question: "What is IEDC?",
      answer:
        "The Innovation and Entrepreneurship Development Centre (IEDC) is an initiative that transforms young people into technological entrepreneurs and innovative leaders. IEDC SIAS believes in a culture beyond textbooks: we back innovative ideas early and support students until those ideas become solid projects — a platform to pursue ideas and businesses from the very first stage.",
    },
    {
      id: "faq2",
      question: "What is KSUM?",
      answer: (
        <>
          <p>
            The Kerala Startup Mission (KSUM) is the Government of Kerala's nodal agency for promoting entrepreneurship, and the implementing body of the Kerala Technology Startup Policy. Founded in 2006, it builds the infrastructure and ecosystem that technology startups need to grow.
          </p>
          <p>
            Today that ecosystem counts 2,900+ registered startups, 10 lakh+ sq. ft. of incubation space, 40+ incubators and 300+ innovation centres across Kerala — including this one. For student founders, KSUM means real support across the whole startup life cycle: incubation, mentorship, government schemes, funding and expansion opportunities.
          </p>
        </>
      ),
    },
    {
      id: "faq3",
      question: "What is a startup?",
      answer:
        "A startup is a company in the first stages of operation, founded by one or more entrepreneurs to build a product or service they believe people want.",
    },
    {
      id: "faq4",
      question: "How does IEDC SIAS help me?",
      answer:
        "We give you what a first-time founder actually needs: venues and tools to prototype, workshops and webinars to build skills, EN-Talks to learn from real founders, competitions to test your idea — and access to KSUM's startup ecosystem when you're ready to take it further.",
    },
  ];

  const toggle = (idx) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <section className="faq-lime-section" id="faq">
      <div className="container faq-lime-container">
        
        {/* Left Column: Bold Headline & Action Buttons (from Reference Layout) */}
        <div className="faq-left-col">
          <div className="faq-badge-tag">
            <span className="faq-badge-dot" />
            <span className="faq-badge-text">QUESTIONS & ANSWERS</span>
          </div>

          <h2 className="faq-hero-heading">
            Any questions?<br />
            Answered.
          </h2>

        </div>

        {/* Right Column: Pill-Shaped Expandable Questions + White Speech-Bubble Answers */}
        <div className="faq-right-col">
          <div className="faq-pill-list">
            {faqs.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.id} className={`faq-pill-group ${isOpen ? "is-open" : ""}`}>
                  
                  {/* Pill Question Bar */}
                  <button
                    className="faq-pill-btn"
                    aria-expanded={isOpen}
                    aria-controls={item.id}
                    onClick={() => toggle(idx)}
                    suppressHydrationWarning
                  >
                    <span className="faq-pill-title">{item.question}</span>
                    <span className="faq-pill-toggle-icon" aria-hidden="true">
                      {isOpen ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                          <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                          <line x1="12" y1="5" x2="12" y2="19" />
                          <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                      )}
                    </span>
                  </button>

                  {/* Clean White Answer Card (Speech Bubble Style) */}
                  <div
                    className={`faq-bubble-panel ${isOpen ? "open" : ""}`}
                    id={item.id}
                    role="region"
                  >
                    <div className="faq-bubble-inner">
                      <div className="faq-bubble-content">
                        {typeof item.answer === "string" ? <p>{item.answer}</p> : item.answer}
                      </div>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        </div>

      </div>
    </section>
  );
}
