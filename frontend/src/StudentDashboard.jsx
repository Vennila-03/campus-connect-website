
import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import {
  LayoutDashboard,
  Search,
  CalendarDays,
  Bookmark,
  Sparkles,
  User,
  LogOut,
  Menu,
  X,
  GraduationCap,
  Users,
  Clock,
  ExternalLink,
  Phone,
   Mail,
  Bell
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import "./StudentDashboard.css";

function StudentDashboard() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("Dashboard");
  const [menuOpen, setMenuOpen] = useState(false);

  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [reminders, setReminders] = useState([]);
const [loadingReminders, setLoadingReminders] = useState(false);
  const [selectedRegistration, setSelectedRegistration] = useState(null);
 const [savedEvents, setSavedEvents] = useState(() => {
  try {
    const currentUser = JSON.parse(
      localStorage.getItem("campusconnect_user") || "{}"
    );

    if (!currentUser.id) return [];

    const storageKey = `campusconnect_saved_events_${currentUser.id}`;

    return JSON.parse(localStorage.getItem(storageKey) || "[]");
  } catch {
    return [];
  }
});
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [message, setMessage] = useState("");
  const [aiMessages, setAiMessages] = useState([]);
const [aiInput, setAiInput] = useState("");
const [aiLoading, setAiLoading] = useState(false);
  useEffect(() => {
  const currentUser = JSON.parse(
    localStorage.getItem("campusconnect_user") || "{}"
  );

  if (!currentUser.id) return;

  const storageKey = `campusconnect_saved_events_${currentUser.id}`;

  localStorage.setItem(
    storageKey,
    JSON.stringify(savedEvents)
  );
}, [savedEvents]);

  const user = JSON.parse(
    localStorage.getItem("campusconnect_user") || "{}"
  );

  const token = localStorage.getItem("campusconnect_token");

  // LOAD ALL EVENTS
  const fetchEvents = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/events"
      );

      const data = await response.json();

      if (data.success) {
        setEvents(data.events || []);
      }
    } catch (error) {
      console.error("Error loading events:", error);
    } finally {
      setLoadingEvents(false);
    }
  };

  // LOAD STUDENT REGISTRATIONS
  const fetchRegistrations = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/events/my-registrations",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        setRegistrations(data.registrations || []);
      }
    } catch (error) {
      console.error("Error loading registrations:", error);
    }
  };

  // LOAD STUDENT REMINDERS
const fetchReminders = async () => {
  try {
    setLoadingReminders(true);

    const response = await fetch(
      "http://localhost:5000/api/reminders",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (data.success) {
      setReminders(data.reminders || []);
    }
  } catch (error) {
    console.error("Error loading reminders:", error);
  } finally {
    setLoadingReminders(false);
  }
};

useEffect(() => {
  fetchEvents();

  if (token) {
    fetchRegistrations();
    fetchAIHistory();
  } else {
    setAiMessages([]);
  }
}, []);

  // CONFIRM EXTERNAL REGISTRATION
  const handleRegister = async (eventId) => {
    if (!token) {
      alert("Please login again.");
      navigate("/login");
      return;
    }

    const confirmed = window.confirm(
      "Have you completed registration using the college's external registration link?"
    );

    if (!confirmed) return;

    setMessage("Saving your confirmation...");

    try {
      const response = await fetch(
        "http://localhost:5000/api/events/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            event_id: eventId,
            confirmation: true
          })
        }
      );

      const data = await response.json();

      if (response.ok) {
        alert("Registration completion confirmed!");
        setMessage("");
        await fetchRegistrations();
        await fetchEvents();
      } else {
        setMessage(data.message || "Confirmation failed");
      }
    } catch (error) {
      console.error("Registration error:", error);
      setMessage("Unable to connect to server.");
    }
  };

 const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Explore Events", icon: Search },
  { name: "My Registrations", icon: CalendarDays },
  { name: "Reminders", icon: Bell },
  { name: "Saved Events", icon: Bookmark },
  { name: "AI Assistant", icon: Sparkles },
  { name: "My Profile", icon: User }
];

  const logout = () => {
    localStorage.removeItem("campusconnect_token");
    localStorage.removeItem("campusconnect_user");
    navigate("/login?role=student");
  };

  const isRegistered = (eventId) => {
    return registrations.some(
      (registration) => Number(registration.event_id) === Number(eventId)
    );
  };

  const fetchAIHistory = async () => {
  if (!token) return;

  try {
    const response = await fetch("http://localhost:5000/api/ai/history", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to load AI history");
    }

    const messages = [];

    (data.history || []).forEach((chat) => {
      messages.push({ role: "user", text: chat.message });
      messages.push({ role: "ai", text: chat.reply });
    });

    setAiMessages(messages);
  } catch (error) {
    console.error("Error loading AI chat history:", error);
  }
};

  const sendAIMessage = async () => {
  if (!aiInput.trim() || aiLoading) return;

  const userMessage = aiInput.trim();

  setAiMessages((prev) => [
    ...prev,
    { role: "user", text: userMessage }
  ]);

  setAiInput("");
  setAiLoading(true);

  try {
   const response = await fetch("http://localhost:5000/api/ai/chat", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  },
  body: JSON.stringify({ message: userMessage })
});

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "AI request failed");
    }

    setAiMessages((prev) => [
      ...prev,
      { role: "ai", text: data.reply }
    ]);
  } catch (error) {
    setAiMessages((prev) => [
      ...prev,
      { role: "ai", text: "Sorry, I couldn't connect to the AI. Please try again." }
    ]);
  } finally {
    setAiLoading(false);
  }
};
  return (
    <div className="student-layout">

      {/* SIDEBAR */}
      <aside className={`student-sidebar ${menuOpen ? "show-sidebar" : ""}`}>

        <div className="student-brand">
          <GraduationCap size={30} />
          <span>CampusConnect</span>

          <button
            className="student-close"
            onClick={() => setMenuOpen(false)}
          >
            <X />
          </button>
        </div>

        <p className="student-menu-label">STUDENT MENU</p>

        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              className={`student-menu-item ${
                activeTab === item.name ? "active" : ""
              }`}
             onClick={() => {
  setActiveTab(item.name);
  setMenuOpen(false);

  if (item.name === "My Registrations") {
    fetchRegistrations();
  }

  if (item.name === "Reminders") {
    fetchReminders();
  }
}}
            >
              <Icon size={19} />
              {item.name}
            </button>
          );
        })}

        <button className="student-logout" onClick={logout}>
          <LogOut size={19} /> Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}
      <main className="student-main">

        <header className="student-topbar">

          <button
            className="student-mobile-menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu />
          </button>

          <div>
            <h2>{activeTab}</h2>
            <p>Discover opportunities and grow your career.</p>
          </div>

          <div className="student-avatar">
            {(user.full_name || "S").charAt(0).toUpperCase()}
          </div>

        </header>

        {/* DASHBOARD */}
        {activeTab === "Dashboard" && (
          <>
            <section className="student-welcome">
              <div>
                <h1>Welcome, {user.full_name || "Student"}!</h1>

                <p>
                  Discover hackathons, symposiums, workshops
                  and exciting campus opportunities.
                </p>

                <button
                  onClick={() => setActiveTab("Explore Events")}
                >
                  <Search size={18} /> Explore Events
                </button>
              </div>

              <div className="student-welcome-icon">
                <GraduationCap size={90} />
              </div>
            </section>

            <h2 className="student-section-title">Your Overview</h2>

            <section className="student-stats">

              <div className="student-stat-card">
                <CalendarDays />
                <p>My Registrations</p>
                <h2>{registrations.length}</h2>
              </div>

              <div className="student-stat-card">
                <Bookmark />
                <p>Saved Events</p>
                <h2>{savedEvents.length}</h2>
              </div>

              <div className="student-stat-card">
                <Sparkles />
                <p>AI Assistant</p>
                <h2>Ready</h2>
              </div>

            </section>

            <section className="student-recent">
              <div>
                <h2>Upcoming Opportunities</h2>
                <p>
                  {events.length} events currently available.
                </p>
              </div>

              <button
                onClick={() => setActiveTab("Explore Events")}
              >
                Explore All
              </button>
            </section>
          </>
        )}

        {/* EXPLORE EVENTS */}
        {activeTab === "Explore Events" && (
          <section className="student-panel">

            <h1>Explore Events</h1>

            <p>
              Find hackathons, symposiums, workshops and
              cultural events from colleges.
            </p>

            {message && <p>{message}</p>}

            <div className="student-event-grid">

              {loadingEvents ? (
                <div className="student-empty">
                  <h2>Loading Events...</h2>
                </div>
              ) : events.length === 0 ? (
                <div className="student-empty">
                  <Search size={50} />
                  <h2>No Events Available</h2>
                  <p>Colleges haven't published any events yet.</p>
                </div>
              ) : (

                events.map((event) => (
                  <div
                    className="student-event-card"
                    key={event.id}
                  >

                    <span className="student-event-category">
                      {event.category}
                    </span>
<button
  className={`save-event-btn ${
    savedEvents.some((saved) => Number(saved.id) === Number(event.id))
      ? "saved"
      : ""
  }`}
  onClick={() => {
    const alreadySaved = savedEvents.some(
      (saved) => Number(saved.id) === Number(event.id)
    );

    if (alreadySaved) {
      setSavedEvents(savedEvents.filter(
        (saved) => Number(saved.id) !== Number(event.id)
      ));
    } else {
      setSavedEvents([...savedEvents, event]);
    }
  }}
>
  <Bookmark size={17} />
  {savedEvents.some((saved) => Number(saved.id) === Number(event.id))
    ? "Saved"
    : "Save Event"}
</button>
                    <h2>{event.event_title}</h2>

                    <p>{event.description}</p>

                    <hr />

                    <p>
                      <strong>College:</strong>{" "}
                      {event.college_name || "College"}
                    </p>

                    <p>
                      <strong>Date:</strong>{" "}
                      {event.event_date?.slice(0, 10) || "Not specified"}
                    </p>

                    <p>
                      <Clock size={16} />{" "}
                      <strong>Time:</strong>{" "}
                      {event.event_time || "Not specified"}
                    </p>

                    <p>
                      <strong>Registration Deadline:</strong>{" "}
                      {event.registration_deadline?.slice(0, 10) || "Not specified"}
                    </p>

                    <p>
                      <strong>Venue:</strong>{" "}
                      {event.venue || "Not specified"}
                    </p>

                    <p>
                      <strong>Mode:</strong>{" "}
                      {event.participation_type || "Not specified"}
                    </p>

                    <p>
                      <strong>Registration Fee:</strong>{" "}
                      ₹{event.registration_fee || 0}
                    </p>

                    <p>
                      <Users size={16} />{" "}
                      <strong>Maximum Team Members:</strong>{" "}
                      {event.max_team_members || 1}
                    </p>

                    <p>
                      <strong>Eligibility:</strong>{" "}
                      {event.eligibility || "All students"}
                    </p>

                    <hr />

                    <h3>Coordinator Details</h3>

                    <p>
                      <User size={16} />{" "}
                      {event.coordinator_name || "Not specified"}
                    </p>

                    <p>
                      <Phone size={16} />{" "}
                      {event.coordinator_phone || "Not specified"}
                    </p>

                    <p>
                      <Mail size={16} />{" "}
                      {event.coordinator_email || "Not specified"}
                    </p>

                    <p>
                      <strong>Registrations:</strong>{" "}
                      {event.registration_count || 0}
                    </p>

                    {event.poster_url && (
                      <p>
                        <a
                          href={event.poster_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View Event Poster
                        </a>
                      </p>
                    )}

                    <hr />

                    {isRegistered(event.id) ? (
  <button className="register-btn completed-btn" disabled>
    <CalendarDays size={17} />
    Registration Completed
  </button>
) : (
  <div className="event-registration-actions">
    <a
      className="register-btn"
      href={event.registration_link || "#"}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => {
        if (!event.registration_link) {
          e.preventDefault();
          alert("Registration link is not available.");
        }
      }}
    >
      <ExternalLink size={17} />
      Register Now
    </a>

    <button
      className="register-btn confirm-btn"
      onClick={() => {
  console.log("Register button clicked:", event.id);
  handleRegister(event.id);
}}
    >
      <CalendarDays size={17} />
      I Have Registered
    </button>
  </div>
)}

                  </div>
                ))

              )}

            </div>
          </section>
        )}

        
{/* MY REGISTRATIONS */}
{activeTab === "My Registrations" && (
  <section className="student-panel">

    {selectedRegistration ? (
      <>
        <button
          className="register-btn confirm-btn"
          onClick={() => setSelectedRegistration(null)}
          style={{ marginBottom: "20px" }}
        >
          ← Back to My Registrations
        </button>

        <div className="student-event-card">
          <span className="student-event-category">
            {selectedRegistration.category || "Event"}
          </span>

          <h1>{selectedRegistration.event_title}</h1>

          <p>{selectedRegistration.description || "No description available."}</p>

          <hr />

          <p><strong>College:</strong> {selectedRegistration.college_name || "Not specified"}</p>
          <p><strong>Date:</strong> {selectedRegistration.event_date?.slice(0, 10) || "Not specified"}</p>
          <p><strong>Time:</strong> {selectedRegistration.event_time || "Not specified"}</p>
          <p><strong>Venue:</strong> {selectedRegistration.venue || "Not specified"}</p>
          <p><strong>Mode:</strong> {selectedRegistration.participation_type || "Not specified"}</p>
          <p><strong>Registration Deadline:</strong> {selectedRegistration.registration_deadline?.slice(0, 10) || "Not specified"}</p>
          <p><strong>Registration Fee:</strong> ₹{selectedRegistration.registration_fee ?? 0}</p>
          <p><strong>Maximum Team Members:</strong> {selectedRegistration.max_team_members || 1}</p>
          <p><strong>Eligibility:</strong> {selectedRegistration.eligibility || "All students"}</p>

          <hr />

          <h3>Coordinator Details</h3>
          <p><strong>Name:</strong> {selectedRegistration.coordinator_name || "Not specified"}</p>
          <p><strong>Phone:</strong> {selectedRegistration.coordinator_phone || "Not specified"}</p>
          <p><strong>Email:</strong> {selectedRegistration.coordinator_email || "Not specified"}</p>

          <hr />

          <p>
            <strong>Status:</strong>{" "}
            {selectedRegistration.registration_status === "completed"
              ? "Registration Completed"
              : "Previously Registered"}
          </p>

          <p>
            <strong>Confirmed On:</strong>{" "}
            {selectedRegistration.registered_at
              ? new Date(selectedRegistration.registered_at).toLocaleDateString()
              : "Not available"}
          </p>

          {selectedRegistration.registration_link && (
            <a
              href={selectedRegistration.registration_link}
              target="_blank"
              rel="noreferrer"
            >
              Open Registration Link
            </a>
          )}

          {selectedRegistration.poster_url && (
            <p>
              <a
                href={selectedRegistration.poster_url}
                target="_blank"
                rel="noreferrer"
              >
                View Event Poster
              </a>
            </p>
          )}
        </div>
      </>
    ) : (
      <>
        <h1>My Registrations</h1>
        <p>Click an event name to view its complete details.</p>

        {registrations.length === 0 ? (
          <div className="student-empty">
            <CalendarDays size={50} />
            <h2>No Registrations Yet</h2>
            <p>Events you confirm registration for will appear here.</p>
          </div>
        ) : (
          <div className="student-event-grid">
            {registrations.map((registration) => (
              <button
                type="button"
                className="student-event-card"
                key={registration.id}
                onClick={() => setSelectedRegistration(registration)}
                style={{
                  textAlign: "left",
                  cursor: "pointer",
                  width: "100%",
                  border: "1px solid #e9ddff"
                }}
              >
                <span className="student-event-category">
                  {registration.category || "Registered Event"}
                </span>

                <h2>{registration.event_title}</h2>

                <p>
                  <CalendarDays size={16} /> View Event Details
                </p>
              </button>
            ))}
          </div>
        )}
      </>
    )}

  </section>
)}

{/* REMINDERS */}
{activeTab === "Reminders" && (
  <section className="student-panel">
    <h1>
      <Bell size={25} /> My Event Reminders
    </h1>

    <p>Never forget an event you have registered for!</p>

    {loadingReminders ? (
      <div className="student-empty">
        <p>Loading reminders...</p>
      </div>
    ) : reminders.length === 0 ? (
      <div className="student-empty">
        <Bell size={50} />
        <h2>No Reminders Yet</h2>
        <p>Your event reminders will appear here after registration.</p>
      </div>
    ) : (
      <div className="student-event-grid">
        {reminders.map((reminder) => (
          <div className="student-event-card" key={reminder.id}>
            <span className="student-event-category">
            {{
  "2_days": "2 Days Before Event",
  "1_day": "1 Day Before Event",
  "30_minutes": "30 Minutes Before Event",
  "20_minutes": "20 Minutes Before Event",
  "10_minutes": "10 Minutes Before Event"
}[reminder.reminder_type] || "Event Reminder"}
            </span>

            <h2>{reminder.event_title}</h2>

            <p>
              <CalendarDays size={16} />{" "}
              Event Date:{" "}
              {new Date(reminder.event_date).toLocaleDateString()}
            </p>

            <p>
              <Clock size={16} />{" "}
              Time: {reminder.event_time || "Not specified"}
            </p>

            <p>
              Venue: {reminder.venue || "Not specified"}
            </p>

            <p>
              Reminder Status: {reminder.is_read ? "Read" : "Unread"}
            </p>
          </div>
        ))}
      </div>
    )}
  </section>
)}

   
{/* SAVED EVENTS */}
{activeTab === "Saved Events" && (
  <section className="student-panel">
    <h1>Saved Events</h1>
    <p>Your bookmarked events are collected here.</p>

    {savedEvents.length === 0 ? (
      <div className="student-empty">
        <Bookmark size={50} />
        <h2>No Saved Events</h2>
        <p>Explore events and click Save Event to bookmark them.</p>
      </div>
    ) : (
      <div className="student-event-grid">
        {savedEvents.map((event) => (
          <div className="student-event-card" key={event.id}>
            <span className="student-event-category">
              {event.category || "Event"}
            </span>

            <h2>{event.event_title}</h2>
            <p>{event.description}</p>

            <p>
              <strong>College:</strong> {event.college_name || "College"}
            </p>

            <p>
              <strong>Date:</strong>
              {" "}{event.event_date?.slice(0, 10) || "Not specified"}
            </p>

            <button
              className="register-btn confirm-btn"
              onClick={() => {
                setSavedEvents(
                  savedEvents.filter(
                    (saved) => Number(saved.id) !== Number(event.id)
                  )
                );
              }}
            >
              <Bookmark size={17} />
              Remove Saved Event
            </button>
          </div>
        ))}
      </div>
    )}
  </section>
)}

{/* AI ASSISTANT */}
{activeTab === "AI Assistant" && (
  <section className="student-panel ai-panel">
    <h1>AI Event Assistant</h1>
    <p>Ask me anything about events and opportunities!</p>

    <div className="ai-chat-box">
      {aiMessages.length === 0 && (
        <div className="ai-welcome">
          <Sparkles size={45} />
          <h2>How Can I Help You?</h2>
          <p>
            Ask about hackathons, workshops, symposiums,
            eligibility and event opportunities.
          </p>
        </div>
      )}

      {aiMessages.map((msg, index) => (
        <div
          key={index}
          className={`ai-message ${msg.role === "user" ? "user-message" : "bot-message"}`}
        >
          <strong>
            {msg.role === "user" ? "You" : "AI Assistant"}
          </strong>
          <ReactMarkdown>{msg.text}</ReactMarkdown>
        </div>
      ))}

      {aiLoading && (
        <div className="ai-message bot-message">
          AI is thinking...
        </div>
      )}
    </div>

    <div className="ai-input-area">
      <input
        type="text"
        placeholder="Ask your question..."
        value={aiInput}
        onChange={(e) => setAiInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") sendAIMessage();
        }}
      />

      <button
        onClick={sendAIMessage}
        disabled={aiLoading || !aiInput.trim()}
      >
        Send
      </button>
    </div>
  </section>
)}


{/* MY PROFILE */}
{activeTab === "My Profile" && (
  <section className="student-panel">
    <div style={{ marginBottom: "25px" }}>
      <h1>My Profile</h1>
      <p style={{ color: "#888" }}>
        Your personal space at CampusConnect AI.
      </p>
    </div>

    {/* PROFILE BANNER */}
    <div style={{
      maxWidth: "900px",
      background: "linear-gradient(120deg, #4c1d95, #7c3aed, #c084fc)",
      borderRadius: "22px",
      padding: "35px",
      color: "white",
      display: "flex",
      alignItems: "center",
      gap: "25px",
      flexWrap: "wrap",
      boxShadow: "0 12px 30px rgba(124,58,237,0.2)"
    }}>
      <div style={{
        width: "105px",
        height: "105px",
        borderRadius: "50%",
        background: "white",
        color: "#7c3aed",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "42px",
        fontWeight: "bold",
        border: "5px solid rgba(255,255,255,0.4)"
      }}>
        {(user.full_name || "S").charAt(0).toUpperCase()}
      </div>

      <div>
        <p style={{ opacity: 0.8, margin: "0 0 5px" }}>
          WELCOME TO CAMPUSCONNECT
        </p>
        <h1 style={{ margin: "0 0 8px", fontSize: "30px" }}>
          {user.full_name || "Student"}
        </h1>
        <p style={{ margin: 0, opacity: 0.9 }}>
          {user.email || "Email not available"}
        </p>
        <span style={{
          display: "inline-block",
          marginTop: "14px",
          background: "rgba(255,255,255,0.2)",
          padding: "7px 16px",
          borderRadius: "30px",
          fontSize: "12px",
          fontWeight: "bold"
        }}>
          ✦ STUDENT ACCOUNT
        </span>
      </div>
    </div>

    {/* INFORMATION CARD */}
    <div style={{
      maxWidth: "900px",
      background: "white",
      padding: "30px",
      borderRadius: "20px",
      marginTop: "25px",
      boxShadow: "0 5px 25px rgba(0,0,0,0.05)"
    }}>
      <h2 style={{ color: "#32145f", marginBottom: "25px" }}>
        Personal Information
      </h2>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
        gap: "18px"
      }}>
        {[
          {
            label: "FULL NAME",
            value: user.full_name || "Not available",
            icon: "👤"
          },
          {
            label: "EMAIL ADDRESS",
            value: user.email || "Not available",
            icon: "✉️"
          },
          {
            label: "ACCOUNT TYPE",
            value: "Student",
            icon: "🎓"
          },
          {
            label: "PLATFORM",
            value: "CampusConnect AI",
            icon: "✨"
          }
        ].map((item, index) => (
          <div key={index} style={{
            background: "#f8f5ff",
            padding: "22px",
            borderRadius: "15px",
            border: "1px solid #eee5ff"
          }}>
            <div style={{ fontSize: "24px", marginBottom: "12px" }}>
              {item.icon}
            </div>
            <p style={{
              color: "#888",
              fontSize: "11px",
              fontWeight: "bold",
              letterSpacing: "1px",
              margin: "0 0 8px"
            }}>
              {item.label}
            </p>
            <h3 style={{
              color: "#5b21b6",
              fontSize: "16px",
              margin: 0,
              overflowWrap: "anywhere"
            }}>
              {item.value}
            </h3>
          </div>
        ))}
      </div>
    </div>

    {/* FOOTER */}
    <div style={{
      maxWidth: "900px",
      textAlign: "center",
      marginTop: "25px",
      padding: "18px",
      background: "#f3e8ff",
      borderRadius: "14px",
      color: "#6b21a8"
    }}>
      ✨ Discover. Participate. Grow. Your journey starts here!
    </div>
  </section>
)}

      </main>
    </div>
  );
}

export default StudentDashboard;
