
import { useState, useEffect } from "react";

import {
  Sparkles,
  Users,
  GraduationCap,
  CalendarDays,
  Building2,
  BrainCircuit,
  ArrowRight,
  Globe,
  Target,
  Lightbulb,
  ShieldCheck
} from "lucide-react";

import "./App.css";

function App() {

  // Live member counts
  const [memberCounts, setMemberCounts] = useState({
    students: null,
    colleges: null
  });

  // Fetch counts from PostgreSQL through backend API
  useEffect(() => {
    const fetchMemberCounts = async () => {
      try {
        const response = await fetch(
         `${import.meta.env.VITE_API_URL}/api/stats/member-count`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch member counts");
        }

        const data = await response.json();

        setMemberCounts({
          students: data.totalStudents,
          colleges: data.totalColleges
        });

      } catch (error) {
        console.error("Member count error:", error);
      }
    };

    fetchMemberCounts();

    // Refresh counts every 15 seconds
    const interval = setInterval(fetchMemberCounts, 15000);

    return () => clearInterval(interval);
  }, []);

  const goToLogin = (role) => {
    window.location.href = `/login?role=${role}`;
  };

  return (
    <div className="app">

      {/* NAVBAR */}
      <nav className="navbar">

        <a className="logo" href="#home">
          <span className="logo-icon">
            <GraduationCap size={25} />
          </span>
          CampusConnect<span className="logo-ai">AI</span>
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About Us</a>
          <a href="#features">Features</a>
          <a href="#contact">Contact</a>
        </div>

        {/* LOGIN BUTTONS WITH LIVE MEMBER COUNTS */}
        <div className="nav-actions">

          <div className="nav-login-count">
            <button
              className="login-btn"
              onClick={() => goToLogin("college")}
            >
              College Login
            </button>

            <span className="member-count">
              {memberCounts.colleges === null
                ? "—"
                : memberCounts.colleges.toLocaleString()} Colleges
            </span>
          </div>

          <div className="nav-login-count">
            <button
              className="signup-btn"
              onClick={() => goToLogin("student")}
            >
              Student Login
            </button>

            <span className="member-count">
              {memberCounts.students === null
                ? "—"
                : memberCounts.students.toLocaleString()} Students
            </span>
          </div>

        </div>

      </nav>

      <main>

        {/* HERO SECTION */}
        <section className="hero" id="home">

          <div className="hero-content">

            <div className="announcement">
              <Sparkles size={15} />
              Connecting Campuses, Creating Opportunities
            </div>

            <h1>
              Connecting Students.
              <br />
              Empowering Colleges.
              <br />
              <span>Discovering Opportunities.</span>
            </h1>

            <p className="hero-description">
              CampusConnect AI is a unified platform that brings
              students and colleges together. Discover opportunities,
              manage events and connect with a wider academic community.
            </p>

            <div className="hero-buttons">
              <button
                className="signup-btn"
                onClick={() => goToLogin("student")}
              >
                Get Started <ArrowRight size={17} />
              </button>

              <a className="learn-btn" href="#about">
                Learn More
              </a>
            </div>

            <div className="hero-stats">

              <div>
                <strong>One Platform</strong>
                <span>Multiple Opportunities</span>
              </div>

              <div>
                <strong>Connected</strong>
                <span>College Community</span>
              </div>

              <div>
                <strong>Smarter</strong>
                <span>Event Experience</span>
              </div>

            </div>

          </div>

          {/* HERO VISUAL */}
          <div className="hero-visual">

            <div className="hero-brand-typing">
              CampusConnect <span>AI</span>
            </div>

            <div className="visual-card main-visual">

              <div className="visual-top">
                <span>✦ Welcome to CampusConnect AI</span>
                <span className="live-dot">● Connected</span>
              </div>

              <div className="visual-icon">
                <GraduationCap size={55} />
              </div>

              <h3>Explore Beyond Limits</h3>

              <p>
                A smarter way for students and colleges
                to connect, collaborate and grow together.
              </p>

              <div className="visual-bottom">
                <Users size={19} />
                <span>Discover • Connect • Grow</span>
              </div>

            </div>

            <div className="floating-card">
              <Sparkles size={20} />
              <div>
                <strong>Smart Platform</strong>
                <span>Built for Campus Communities</span>
              </div>
            </div>

          </div>

        </section>

        {/* ABOUT SECTION */}
        <section className="features" id="about">

          <div className="section-heading">
            <span className="eyebrow">ABOUT US</span>

            <h2>What is CampusConnect AI?</h2>

            <p>
              A centralized digital platform designed to bridge
              the gap between students and educational institutions.
            </p>
          </div>

          <div className="about-content">

            <div className="about-card">
              <Globe size={35} />
              <h3>One Connected Community</h3>
              <p>
                Bringing multiple colleges and students together
                through a shared platform.
              </p>
            </div>

            <div className="about-card">
              <Target size={35} />
              <h3>Our Purpose</h3>
              <p>
                Making academic events and extracurricular
                opportunities easier to discover and manage.
              </p>
            </div>

            <div className="about-card">
              <Lightbulb size={35} />
              <h3>Our Vision</h3>
              <p>
                Building a smarter and more connected
                educational ecosystem.
              </p>
            </div>

          </div>
        </section>

        {/* FEATURES SECTION */}
        <section className="features" id="features">

          <div className="section-heading">
            <span className="eyebrow">OUR FEATURES</span>

            <h2>Everything Connected in One Place</h2>

            <p>
              Tools and opportunities designed for students
              and educational institutions.
            </p>
          </div>

          <div className="feature-grid">

            <div className="feature-card">
              <CalendarDays />
              <h3>Event Discovery</h3>
              <p>
                Discover hackathons, symposiums, workshops
                and cultural events from different colleges.
              </p>
            </div>

            <div className="feature-card">
              <Building2 />
              <h3>College Event Management</h3>
              <p>
                Colleges can publish events, manage event
                information and view participant confirmations.
              </p>
            </div>

            <div className="feature-card">
              <Users />
              <h3>Student Community</h3>
              <p>
                Connect with opportunities and participate
                in events beyond your own institution.
              </p>
            </div>

            <div className="feature-card">
              <BrainCircuit />
              <h3>AI Assistance</h3>
              <p>
                Get intelligent assistance for discovering
                suitable academic opportunities.
              </p>
            </div>

            <div className="feature-card">
              <ShieldCheck />
              <h3>Secure Platform</h3>
              <p>
                Designed with account authentication and
                protected college event management.
              </p>
            </div>

            <div className="feature-card">
              <GraduationCap />
              <h3>Academic Opportunities</h3>
              <p>
                Explore learning, innovation and
                extracurricular opportunities.
              </p>
            </div>

          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="features how-section">

          <div className="section-heading">
            <span className="eyebrow">HOW IT WORKS</span>

            <h2>Simple. Connected. Convenient.</h2>

            <p>
              Get started with CampusConnect AI in a few simple steps.
            </p>
          </div>

          <div className="about-content">

            <div className="about-card">
              <span className="step-number">01</span>
              <h3>Create Your Account</h3>
              <p>
                Sign up as a student or an educational institution.
              </p>
            </div>

            <div className="about-card">
              <span className="step-number">02</span>
              <h3>Explore or Publish</h3>
              <p>
                Students explore opportunities while colleges
                publish their events.
              </p>
            </div>

            <div className="about-card">
              <span className="step-number">03</span>
              <h3>Connect and Participate</h3>
              <p>
                Discover opportunities and connect with
                the wider college community.
              </p>
            </div>

          </div>
        </section>

        {/* CALL TO ACTION */}
        <section className="ai-banner">

          <div>
            <span className="eyebrow">
              YOUR CAMPUS CONNECTION STARTS HERE
            </span>

            <h2>Be Part of a Connected Campus Community.</h2>

            <p>
              Join CampusConnect AI and explore a world
              of academic and extracurricular opportunities.
            </p>

            <button
              className="signup-btn"
              onClick={() => goToLogin("student")}
            >
              Join CampusConnect AI <ArrowRight size={17} />
            </button>
          </div>

          <GraduationCap size={85} />

        </section>

      </main>

      {/* FOOTER */}
      <footer id="contact">

        <a className="logo" href="#home">
          <GraduationCap size={23} />
          CampusConnect<span className="logo-ai">AI</span>
        </a>

        <p>
          Connecting campuses. Creating opportunities.
        </p>

        <div className="footer-links">
          <a href="#home">Home</a>
          <a href="#about">About Us</a>
          <a href="#features">Features</a>
        </div>

        <span>
          © 2026 CampusConnect AI | Student Innovation Project
        </span>

      </footer>

    </div>
  );
}

export default App;
