"use client";

import { useState, useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import ANNOUNCEMENTS from "@/data/announcements";
import SITE_CONFIG from "@/data/site-config";
import { fetchSiteContent } from "@/lib/db";

gsap.registerPlugin(ScrollTrigger);

function parseDate(str) {
  if (!str) return null;
  const p = String(str).split("-");
  if (p.length !== 3) return null;
  const d = new Date(+p[0], +p[1] - 1, +p[2]);
  return isNaN(d.getTime()) ? null : d;
}

function deadlineText(d) {
  if (!d) return null;
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const n = Math.round((d - startOfToday) / 86400000);
  if (n < 0) return null;
  if (n === 0) return "Closes today";
  if (n === 1) return "Closes tomorrow";
  if (n <= 7) return "Closes in " + n + " days";
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return "Closes " + MONTHS[d.getMonth()] + " " + d.getDate();
}

function getInitialEvents() {
  return (ANNOUNCEMENTS || [])
    .filter((a) => a && a.active && a.title)
    .map((a) => ({
      ...a,
      _date: parseDate(a.date) || new Date(),
      _deadline: parseDate(a.deadline),
    }))
    .sort((a, b) => a._date - b._date);
}

function paginateDescription(text, maxChars = 165) {
  if (!text) return [];
  if (text.length <= maxChars) return [text];
  // Split into tokens preserving newlines and spaces
  const tokens = text.split(/(\s+)/);
  const pages = [];
  let current = "";
  for (const token of tokens) {
    if ((current + token).length > maxChars && current.trim().length > 0) {
      pages.push(current.replace(/\s+$/, ""));
      current = token.replace(/^\s+/, "");
    } else {
      current += token;
    }
  }
  if (current.trim().length > 0) pages.push(current.replace(/\s+$/, ""));
  return pages;
}

export default function EventsSection() {
  const [events, setEvents] = useState(getInitialEvents);
  const [flippedCards, setFlippedCards] = useState({});
  const [descPages, setDescPages] = useState({});
  const eventsSectionRef = useRef(null);

  const toggleFlip = (index) => {
    setFlippedCards((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  // GSAP ScrollTrigger Entrance
  useGSAP(
    () => {
      if (typeof window === "undefined") return;

      gsap.fromTo(
        ".events-section-head h2",
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.5,
          ease: "power2.out",
          scrollTrigger: {
            trigger: eventsSectionRef.current,
            start: "top 95%",
            toggleActions: "play none none none",
          },
        }
      );

      // Animate Event Cards with Stagger
      if (events.length > 0) {
        gsap.fromTo(
          ".event-flip-card",
          { y: 30, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            stagger: 0.08,
            ease: "power2.out",
            scrollTrigger: {
              trigger: eventsSectionRef.current,
              start: "top 95%",
              toggleActions: "play none none none",
            },
          }
        );
      }
    },
    { scope: eventsSectionRef, dependencies: [events.length] }
  );

  useEffect(() => {
    const normalize = (rawList) =>
      (rawList || [])
        .filter((a) => a && a.active !== false && a.title)
        .map((a) => ({
          ...a,
          _date: parseDate(a.date) || new Date(),
          _deadline: parseDate(a.deadline),
        }))
        .sort((a, b) => a._date - b._date);

    const loadFromStorage = () => {
      try {
        const stored = localStorage.getItem("iedc_upcoming_events_v1");
        if (stored) {
          setEvents(normalize(JSON.parse(stored)));
          return true;
        }
      } catch {
        // fallback to default
      }
      setEvents(normalize(ANNOUNCEMENTS));
      return false;
    };

    loadFromStorage();

    let cancelled = false;
    fetchSiteContent("upcoming_events").then((remote) => {
      if (!cancelled && Array.isArray(remote)) {
        setEvents(normalize(remote));
        try {
          localStorage.setItem("iedc_upcoming_events_v1", JSON.stringify(remote));
        } catch {}
      }
    });

    window.addEventListener("iedc_events_updated", loadFromStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("iedc_events_updated", loadFromStorage);
    };
  }, []);

  const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

  return (
    <section ref={eventsSectionRef} className="section events-section-wrap events-sage-theme" id="events">
      {/* ── Curving Wavy Section Break with Neon Lime Stroke ── */}
      <div className="events-wave-divider" aria-hidden="true">
        <svg
          viewBox="0 0 1440 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="events-wave-svg"
        >
          {/* Top dark fill representing hero bottom, curving down into the section */}
          <path
            d="M0,0 L1440,0 L1440,25 C1180,65 980,5 720,50 C460,95 320,85 0,0 Z"
            fill="#08080a"
          />
          {/* Neon lime curved divider stroke */}
          <path
            d="M0,0 C320,85 460,95 720,50 C980,5 1180,65 1440,25"
            stroke="#9efd38"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </div>

      <div className="container events-inner-container">
        <div className="section-head lit events-section-head">
          <h2>Upcoming events</h2>
        </div>

        <div className="events-grid" id="eventsGrid">
          {events.length === 0 ? (
            <div className="empty-state in" data-reveal>
              <span className="empty-node"></span>
              <h3>Nothing on the calendar — yet</h3>
              <p>
                New events are announced on Instagram first, then land here with registration links.
              </p>
              <a
                className="btn btn-ghost btn-sm"
                href={SITE_CONFIG.contact.instagram || "https://instagram.com/iedc.sias"}
                target="_blank"
                rel="noopener noreferrer"
              >
                Follow {SITE_CONFIG.contact.instagramHandle || "@iedc.sias"}
              </a>
            </div>
          ) : (
            events.map((a, i) => {
              const day = a._date.getDate();
              const dayStr = day < 10 ? "0" + day : day;
              const monthStr = MONTHS[a._date.getMonth()];
              const yearStr = a._date.getFullYear();
              const dl = deadlineText(a._deadline);
              const isFlipped = !!flippedCards[i];

              return (
                <div 
                  key={i} 
                  className={`event-flip-card ${isFlipped ? "flipped" : ""}`}
                  style={{ "--i": i % 6 }}
                  onClick={() => toggleFlip(i)}
                >
                  <div className="flip-card-content">
                    {/* RESTING STATE: Rotating neon glowing border + Event Poster (or Date/Title fallback) */}
                    <div className="flip-card-back">
                      <div className={`flip-card-back-content ${a.poster ? "has-poster" : ""}`}>
                        {a.poster ? (
                          <div className="flip-poster-wrap">
                            <img
                              src={a.poster}
                              alt={a.title}
                              className="flip-poster-img"
                              loading="lazy"
                              decoding="async"
                            />
                            <div className="flip-poster-overlay">
                              <div className="flip-hint-pill">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M5 12h14M12 5l7 7-7 7"/>
                                </svg>
                                <span>Hover / Tap for details</span>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flip-date-badge">
                              <span className="flip-date-day">{dayStr}</span>
                              <span className="flip-date-mon">{monthStr}</span>
                              <span className="flip-date-year">{yearStr}</span>
                            </div>
                            
                            <div className="flip-event-info">
                              <div className="flip-event-tag">IEDC SIAS EVENT</div>
                              <h3 className="flip-event-title">{a.title}</h3>
                            </div>

                            <div className="flip-hint-pill">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M5 12h14M12 5l7 7-7 7"/>
                              </svg>
                              <span>Hover / Tap for details</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* FLIPPED STATE: Blurred Poster Color Wash (or fallback glowing spheres) + Description + CTA */}
                    <div className="flip-card-front">
                      <div className="floating-glow-bg">
                        {a.poster ? (
                          <>
                            <img
                              src={a.poster}
                              alt=""
                              aria-hidden="true"
                              className="flip-poster-blur-bg"
                              loading="lazy"
                              decoding="async"
                            />
                            <div className="flip-poster-blur-scrim" />
                          </>
                        ) : (
                          <>
                            <div className="glow-circle" id="circle1"></div>
                            <div className="glow-circle" id="circleBottom"></div>
                            <div className="glow-circle" id="circleRight"></div>
                          </>
                        )}
                      </div>

                      <div className="flip-front-content">
                        <div className="flip-top-row">
                          <small className="flip-category-badge">
                            {dl ? dl : "Upcoming Event"}
                          </small>
                          {a.time && <span className="flip-venue-tag">{a.time}</span>}
                        </div>

                        <div className="flip-description-card">
                          <h4 className="flip-desc-title">{a.title}</h4>
                          {a.description && (() => {
                            const pages = paginateDescription(a.description);
                            const currentPage = Math.min(descPages[i] || 0, pages.length - 1);
                            return (
                              <div className="flip-desc-paginated">
                                <p className="flip-desc-text">{pages[currentPage]}</p>
                                {pages.length > 1 && (
                                  <div className="flip-desc-pager" onClick={(e) => e.stopPropagation()}>
                                    <button
                                      type="button"
                                      className="flip-desc-arrow-btn"
                                      aria-label="Previous description page"
                                      disabled={currentPage === 0}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDescPages((prev) => ({
                                          ...prev,
                                          [i]: Math.max(0, currentPage - 1),
                                        }));
                                      }}
                                    >
                                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M19 12H5M12 19l-7-7 7-7" />
                                      </svg>
                                    </button>
                                    <span className="flip-desc-page-count">
                                      {currentPage + 1} / {pages.length}
                                    </span>
                                    <button
                                      type="button"
                                      className="flip-desc-arrow-btn"
                                      aria-label="Next description page"
                                      disabled={currentPage === pages.length - 1}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDescPages((prev) => ({
                                          ...prev,
                                          [i]: Math.min(pages.length - 1, currentPage + 1),
                                        }));
                                      }}
                                    >
                                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                      </svg>
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })()}

                          {a._date && !Number.isNaN(a._date.getTime()) && (
                            <div className="flip-meta-row">
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8dd449" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                                <line x1="16" y1="2" x2="16" y2="6"></line>
                                <line x1="8" y1="2" x2="8" y2="6"></line>
                                <line x1="3" y1="10" x2="21" y2="10"></line>
                              </svg>
                              <span>{`${dayStr} ${monthStr.charAt(0) + monthStr.slice(1).toLowerCase()} ${yearStr}`}</span>
                            </div>
                          )}

                          {a.venue && (
                            <div className="flip-meta-row">
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8dd449" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                                <circle cx="12" cy="10" r="3"></circle>
                              </svg>
                              <span>{a.venue}</span>
                            </div>
                          )}

                          <div className="flip-card-actions" onClick={(e) => e.stopPropagation()}>
                            {a.registrationUrl ? (
                              <a
                                className="btn btn-volt btn-sm flip-reg-btn"
                                href={a.registrationUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Register Now
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                  <line x1="5" y1="12" x2="19" y2="12"></line>
                                  <polyline points="12 5 19 12 12 19"></polyline>
                                </svg>
                              </a>
                            ) : (
                              <span className="chip-soon flip-chip-soon">Registration opens soon</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
