import { useState } from "react";
import { Shield, ArrowRight, AlertTriangle, ShieldAlert, Sparkles } from "lucide-react";
import "./landing.css";
import { Link } from "react-router-dom";
import { useLanguage } from "../../context/LanguageContext";

const TEAM_MEMBERS = ["Ekjyot", "Vansh", "Tamanna", "Miljot"];
// Repeated so that one half of the track is wider than even very large screens.
const MARQUEE_NAMES = Array(4).fill(TEAM_MEMBERS).flat();

export default function Landing() {
  const [selectedFeature, setSelectedFeature] = useState("issues");
  const { language, setLanguage, languages } = useLanguage();
  return (
    <div className="landing-shell">

      <header className="landing-header">

        <div className="brand-wrap">
          <div style={{fontSize:"40px"}}>
          <img src="/logo_main.png" alt="SocioSphere" style={{ width: "40px", height: "40px" }} />
          </div>

          <div>
            <div className="brand-text">
              Socio<span>Sphere</span>
            </div>

            <div className="brand-tagline">
              One Community. Everything Connected.
            </div>
          </div>
        </div>

        <nav className="landing-nav">
          <a href="#features" className="nav-link">
           Explore Features
          </a>
          <Link to="/faqs" className="nav-link">
            FAQs
          </Link>
        </nav>

        <div className="header-actions">
          <select
            className="language-btn"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            aria-label="Select language"
          >
            {(languages || []).map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeName}
              </option>
            ))}
          </select>
          <Link to="/login" className="login-btn">Login</Link>
          <Link to="/signup" className="signup-btn">Sign Up</Link>
        </div>

      </header>


      <main className="landing-hero">

        <video
          className="hero-video"
          autoPlay
          loop
          muted
          playsInline
        >
          <source src="/bg-animated.mp4" type="video/mp4" />
        </video>

        <div className="image-overlay"></div>


        <div className="hero-content">

          <div className="hero-label">
            BUILDING BETTER COMMUNITIES
          </div>

          <h1 className="hero-title">
            One Community.
            <span>Everything Connected.</span>
          </h1>

          <p className="hero-description">
            SocioSphere brings your neighborhood together with
            community updates, local services, events, issue reporting,
            and meaningful connections.
          </p>

          <div className="cta-row">

            <Link to="/signup"className="primary-cta">
              Join Your Community
              <ArrowRight size={18} />
            </Link>

            <Link to="/how-it-works" className="secondary-cta" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>
              How It Works
            </Link>

          </div>

        </div>

      </main>


      

{/* =========================
    FEATURES SECTION
========================= */}

<section className="features-section" id="features">

  {/* SECTION HEADING 
  <div className="features-heading">
    <p className="section-label">WHAT YOU CAN DO</p>

    <h2>Everything your community needs</h2>

    <p className="section-description">
      A simple platform to stay connected, report problems,
      and make your community better together.
    </p>
  </div>
*/}

  {/* FEATURES LIST */}
  <div className="features-list">

    {/* FEATURE 1: REPORT ISSUES */}
    <div className="feature-row">

      <div className="feature-visual" data-number="01">
        <span className="feature-icon">01 / COMMUNITY</span>
        <h3>Report Issues</h3>
        <span className="visual-caption">
          Make a difference in your colony
        </span>
      </div>

      <div className="feature-info">
        <p className="feature-number">01 / REPORTING</p>

        <h3>Make your voice heard</h3>

        <p>
          Report everyday community problems such as potholes,
          garbage, water supply issues, and broken streetlights.
          Keep track of reported issues and help bring attention
          to problems around your colony.
        </p>

        <div className="feature-tags">
          <span>Roads</span>
          <span>Garbage</span>
          <span>Water</span>
          <span>Streetlights</span>
        </div>
      </div>

    </div>


    {/* FEATURE 2: REPORT CRIMES */}
    <div className="feature-row">

      <div className="feature-visual" data-number="02">
        <span className="feature-icon">02 / SAFETY</span>
        <h3>Report Crimes</h3>
        <span className="visual-caption">
          Keep your community informed
        </span>
      </div>

      <div className="feature-info">
        <p className="feature-number">02 / SAFETY</p>

        <h3>Help keep your community informed</h3>

        <p>
          Report crime-related concerns and share important
          information with the appropriate authorities through
          the platform.
        </p>

        <div className="feature-tags">
          <span>Crime Reports</span>
          <span>Community Safety</span>
          <span>Authorities</span>
        </div>
      </div>

    </div>


    {/* FEATURE 3: COMMUNITY UPDATES */}
    <div className="feature-row">

      <div className="feature-visual" data-number="03">
        <span className="feature-icon">03 / COMMUNITY</span>
        <h3>Community Updates</h3>
        <span className="visual-caption">
          Stay connected with your neighbours
        </span>
      </div>

      <div className="feature-info">
        <p className="feature-number">03 / COMMUNITY</p>

        <h3>Stay connected with your neighbours</h3>

        <p>
          Keep up with community announcements, notices,
          festivals, polls, and posts that help residents
          stay connected.
        </p>

        <div className="feature-tags">
          <span>Announcements</span>
          <span>Polls</span>
          <span>Events</span>
        </div>
      </div>

    </div>


    {/* FEATURE 4: COMMUNITY FINANCE */}
    <div className="feature-row">

      <div className="feature-visual" data-number="04">
        <span className="feature-icon">04 / FINANCE</span>
        <h3>Community Finance</h3>
        <span className="visual-caption">
          Keep finances organised
        </span>
      </div>

      <div className="feature-info">
        <p className="feature-number">04 / FINANCE</p>

        <h3>Keep community finances organised</h3>

        <p>
          Access community fee information and expense details
          in one place, helping residents stay informed about
          financial activities.
        </p>

        <div className="feature-tags">
          <span>Fees</span>
          <span>Expenses</span>
          <span>Transparency</span>
        </div>
      </div>

    </div>

  </div>


  {/* BOTTOM CTA */}
  <div className="features-footer">
    <p>
      One community. everything connected.
    </p>

    <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
      <Link to="/faqs" className="nav-link" style={{ fontSize: '15px', color: '#94a3b8' }}>
        Frequently Asked Questions
      </Link>
      <Link to="/signup" className="features-cta">
        Join SocioSphere <span>→</span>
      </Link>
    </div>
  </div>

</section>

      {/* TEAM MARQUEE */}
      <footer className="team-marquee" aria-label={`Built by ${TEAM_MEMBERS.join(", ")}`}>
        <p className="team-marquee-label" aria-hidden="true">
          Crafted with care by
        </p>

        <div className="team-marquee-window" aria-hidden="true">
          <div className="team-marquee-track">
            {/* Two identical halves make the loop seamless */}
            {[0, 1].map((half) => (
              <ul className="team-marquee-group" key={half}>
                {MARQUEE_NAMES.map((name, index) => (
                  <li className="team-marquee-item" key={index}>
                    <span className="team-marquee-name">{name}</span>
                    <Sparkles className="team-marquee-star" size={20} />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </footer>

    </div>
  );
}
