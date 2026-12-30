
import { useState, useEffect } from "react";

import {
  LayoutDashboard,
  CalendarDays,
  PlusCircle,
  Users,
  Building2,
  LogOut,
  Menu,
  X
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import "./CollegeDashboard.css";

const API_URL = import.meta.env.VITE_API_URL;

function CollegeDashboard() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("Dashboard");
  const [menuOpen, setMenuOpen] = useState(false);

  const [message, setMessage] = useState("");
  const [events, setEvents] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [editingEventId, setEditingEventId] = useState(null);

  const user = JSON.parse(
    localStorage.getItem("campusconnect_user") || "{}"
  );

  const [form, setForm] = useState({
    event_title: "",
    category: "Hackathon",
    description: "",
    eligibility: "",
    event_date: "",
    event_time: "",
    registration_deadline: "",
    venue: "",
    participation_type: "Offline",
    registration_fee: "0",
    max_team_members: "1",
    coordinator_name: "",
    coordinator_phone: "",
    coordinator_email: user.email || "",
    contact_email: user.email || "",
    registration_link: "",
    poster_url: ""
  });

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Create Event", icon: PlusCircle },
    { name: "My Events", icon: CalendarDays },
    { name: "College Profile", icon: Building2 }
  ];

  // UPDATE FORM
  const updateForm = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("campusconnect_token");
    localStorage.removeItem("campusconnect_user");
    navigate("/login?role=college");
  };

  // LOAD EVENTS
  const loadEvents = async () => {
    try {
      const response = await fetch(
        	`${API_URL}/api/events`
      );

      const data = await response.json();

      if (response.ok) {
        setEvents(data.events || []);
      }
    } catch (error) {
      console.error("Could not load events:", error);
    }
  };

  // LOAD PARTICIPANTS
  const loadParticipants = async () => {
    setLoadingParticipants(true);

    try {
      const token = localStorage.getItem("campusconnect_token");

      const response = await fetch(
        `${API_URL}/api/events/participants`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        setParticipants(data.participants || []);
      } else {
        setMessage(
          data.message || "Could not load participants"
        );
      }
    } catch (error) {
      console.error("Participants loading error:", error);
      setMessage("Unable to connect to server");
    } finally {
      setLoadingParticipants(false);
    }
  };

  // LOAD DASHBOARD DATA WHEN PAGE OPENS
  useEffect(() => {
    loadEvents();
  }, []);

  // OPEN SIDEBAR TAB
  const openTab = (tab) => {
    setActiveTab(tab);
    setMenuOpen(false);
    setMessage("");

    if (tab === "My Events" || tab === "Dashboard") {
      loadEvents();
    }

    if (tab === "Participants") {
      loadParticipants();
    }
  };

  // OPEN EVENT FOR EDITING
  const editEvent = (event) => {
    setEditingEventId(event.id);

    setForm({
      event_title: event.event_title || "",
      category: event.category || "Hackathon",
      description: event.description || "",
      eligibility: event.eligibility || "",
      event_date: event.event_date?.slice(0, 10) || "",
      event_time: event.event_time?.slice(0, 5) || "",
      registration_deadline:
        event.registration_deadline?.slice(0, 10) || "",
      venue: event.venue || "",
      participation_type: event.participation_type || "Offline",
      registration_fee: String(event.registration_fee ?? 0),
      max_team_members: String(event.max_team_members ?? 1),
      coordinator_name: event.coordinator_name || "",
      coordinator_phone: event.coordinator_phone || "",
      coordinator_email: event.coordinator_email || "",
      contact_email: event.contact_email || "",
      registration_link: event.registration_link || "",
      poster_url: event.poster_url || ""
    });

    setMessage("");
    setActiveTab("Create Event");
    setMenuOpen(false);
  };

  // CANCEL EVENT EDITING
  const cancelEventEdit = () => {
    setEditingEventId(null);
    setMessage("");

    setForm({
      event_title: "",
      category: "Hackathon",
      description: "",
      eligibility: "",
      event_date: "",
      event_time: "",
      registration_deadline: "",
      venue: "",
      participation_type: "Offline",
      registration_fee: "0",
      max_team_members: "1",
      coordinator_name: "",
      coordinator_phone: "",
      coordinator_email: user.email || "",
      contact_email: user.email || "",
      registration_link: "",
      poster_url: ""
    });
  };

  // PUBLISH NEW EVENT
  const publishEvent = async (e) => {
    e.preventDefault();

    setMessage("Publishing event...");

    try {
      const token = localStorage.getItem("campusconnect_token");

      const response = await fetch(
        `${API_URL}/api/events`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            ...form,
            registration_fee: Number(form.registration_fee),
            max_team_members: Number(form.max_team_members)
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Event publishing failed");
        return;
      }

      setMessage("Event published successfully!");

      setForm({
        event_title: "",
        category: "Hackathon",
        description: "",
        eligibility: "",
        event_date: "",
        event_time: "",
        registration_deadline: "",
        venue: "",
        participation_type: "Offline",
        registration_fee: "0",
        max_team_members: "1",
        coordinator_name: "",
        coordinator_phone: "",
        coordinator_email: user.email || "",
        contact_email: user.email || "",
        registration_link: "",
        poster_url: ""
      });

      await loadEvents();

    } catch (error) {
      console.error("Event publishing error:", error);
      setMessage("Cannot connect to backend server");
    }
  };

  // UPDATE PUBLISHED EVENT
  const updateEvent = async (e) => {
    e.preventDefault();

    setMessage("Updating event...");

    try {
      const token = localStorage.getItem("campusconnect_token");

      const response = await fetch(
        `${API_URL}/api/events/${editingEventId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            ...form,
            registration_fee: Number(form.registration_fee),
            max_team_members: Number(form.max_team_members)
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Event update failed");
        return;
      }

      setEditingEventId(null);
      await loadEvents();
      setActiveTab("My Events");
      setMessage("Event updated successfully!");

    } catch (error) {
      console.error("Event update error:", error);
      setMessage("Cannot connect to backend server");
    }
  };

  // FILTER COLLEGE EVENTS
  const myEvents = events.filter(
    (event) =>
      Number(event.college_id) === Number(user.id)
  );

  return (
    <div className="college-layout">

      {/* SIDEBAR */}
      <aside
        className={`college-sidebar ${
          menuOpen ? "show-sidebar" : ""
        }`}
      >
        <div className="college-brand">
          <Building2 size={30} />
          <span>CampusConnect</span>

          <button
            className="mobile-close"
            onClick={() => setMenuOpen(false)}
          >
            <X />
          </button>
        </div>

        <p className="sidebar-label">MAIN MENU</p>

        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              className={`sidebar-item ${
                activeTab === item.name ? "active" : ""
              }`}
              onClick={() => openTab(item.name)}
            >
              <Icon size={19} />
              {item.name}
            </button>
          );
        })}

        <button
          className="sidebar-logout"
          onClick={logout}
        >
          <LogOut size={19} />
          Logout
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="college-main">

        {/* TOPBAR */}
        <header
          className="college-topbar"
          style={{ position: "relative" }}
        >
          <button
            className="mobile-menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu />
          </button>

          <div>
            <h2>{activeTab}</h2>
            <p>
              Manage your college events with CampusConnect AI
            </p>
          </div>

          <div className="college-user">
            <div className="college-avatar">
              {(
                user.college_name ||
                user.full_name ||
                "C"
              ).charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* DASHBOARD */}
        {activeTab === "Dashboard" && (
          <>
            <section className="college-welcome">
              <div>
                <h1>
                  Welcome,{" "}
                  {user.college_name ||
                    user.full_name ||
                    "College"}!
                </h1>

                <p>
                  Organize events, connect with students
                  and grow your campus community.
                </p>

                <button
                  onClick={() => openTab("Create Event")}
                >
                  <PlusCircle size={18} />
                  Create New Event
                </button>
              </div>

              <div className="welcome-icon">
                <CalendarDays size={85} />
              </div>
            </section>

            <h2 className="section-heading">
              Overview
            </h2>

            <section className="college-stats">
              <div className="stat-card">
                <CalendarDays />
                <p>Total Events</p>
                <h2>{myEvents.length}</h2>
              </div>

              <div className="stat-card">
                <PlusCircle />
                <p>Published Events</p>
                <h2>{myEvents.length}</h2>
              </div>
            </section>

            <section className="recent-events">
              <div>
                <h2>Recent Events</h2>

                <p>
                  {myEvents.length
                    ? `${myEvents.length} event(s) published`
                    : "No events published yet."}
                </p>
              </div>

              <button
                onClick={() => openTab("My Events")}
              >
                View All
              </button>
            </section>
          </>
        )}

        {/* CREATE EVENT */}
        {activeTab === "Create Event" && (
          <section className="content-panel">
            <h1>
              {editingEventId
                ? "Edit Published Event"
                : "Create New Event"}
            </h1>

            <p>
              {editingEventId
                ? "Update your published event details."
                : "Fill in the event details to publish it for students."}
            </p>

            <form
              className="event-form"
              onSubmit={
                editingEventId ? updateEvent : publishEvent
              }
            >
              <h2>Basic Event Details</h2>

              <label>Event Title *</label>
              <input
                name="event_title"
                value={form.event_title}
                onChange={updateForm}
                required
                placeholder="Enter event title"
              />

              <label>Event Category *</label>
              <select
                name="category"
                value={form.category}
                onChange={updateForm}
              >
                <option>Hackathon</option>
                <option>Symposium</option>
                <option>Workshop</option>
                <option>Cultural</option>
                <option>Technical</option>
                <option>Other</option>
              </select>

              <label>Description *</label>
              <textarea
                name="description"
                value={form.description}
                onChange={updateForm}
                required
                placeholder="Describe your event"
              />

              <label>Eligibility</label>
              <input
                name="eligibility"
                value={form.eligibility}
                onChange={updateForm}
                placeholder="Example: All college students"
              />

              <h2>Event Schedule</h2>

              <label>Event Date *</label>
              <input
                type="date"
                name="event_date"
                value={form.event_date}
                onChange={updateForm}
                required
              />

              <label>Event Time *</label>
              <input
                type="time"
                name="event_time"
                value={form.event_time}
                onChange={updateForm}
                required
              />

              <label>Registration Deadline</label>
              <input
                type="date"
                name="registration_deadline"
                value={form.registration_deadline}
                onChange={updateForm}
              />

              <label>Venue</label>
              <input
                name="venue"
                value={form.venue}
                onChange={updateForm}
                placeholder="Enter event venue"
              />

              <h2>Participation Details</h2>

              <label>Participation Type</label>
              <select
                name="participation_type"
                value={form.participation_type}
                onChange={updateForm}
              >
                <option>Offline</option>
                <option>Online</option>
                <option>Hybrid</option>
              </select>

              <label>
                <Users size={18} />
                Maximum Team Members
              </label>

              <input
                type="number"
                min="1"
                name="max_team_members"
                value={form.max_team_members}
                onChange={updateForm}
                required
              />

              <label>Registration Fee (₹)</label>
              <input
                type="number"
                min="0"
                name="registration_fee"
                value={form.registration_fee}
                onChange={updateForm}
              />

              <h2>Coordinator Details</h2>

              <label>Coordinator Name *</label>
              <input
                name="coordinator_name"
                value={form.coordinator_name}
                onChange={updateForm}
                required
                placeholder="Enter coordinator name"
              />

              <label>Coordinator Phone Number *</label>
              <input
                type="tel"
                name="coordinator_phone"
                value={form.coordinator_phone}
                onChange={updateForm}
                required
                placeholder="Enter contact number"
              />

              <label>Coordinator Email *</label>
              <input
                type="email"
                name="coordinator_email"
                value={form.coordinator_email}
                onChange={updateForm}
                required
                placeholder="Enter coordinator email"
              />

              <h2>Registration Details</h2>

              <div className="important-notice">
                <strong>⚠️ IMPORTANT NOTICE</strong>

                <p>
                  If your event has a registration fee,
                  ensure the registration link includes
                  the payment link or payment instructions.
                </p>
              </div>

              <label>External Registration Link *</label>
              <input
                type="url"
                name="registration_link"
                value={form.registration_link}
                onChange={updateForm}
                required
                placeholder="Paste Google Forms / Unstop / registration URL"
              />

              <label>Poster URL</label>
              <input
                type="url"
                name="poster_url"
                value={form.poster_url}
                onChange={updateForm}
                placeholder="Paste poster image URL (optional)"
              />

              <button
                type="submit"
                className="event-submit"
              >
                <PlusCircle size={18} />
                {editingEventId ? "Update Event" : "Publish Event"}
              </button>

              {editingEventId && (
                <button
                  type="button"
                  onClick={cancelEventEdit}
                  style={{
                    marginTop: "10px",
                    padding: "12px 20px",
                    borderRadius: "8px",
                    border: "1px solid #7c3aed",
                    background: "white",
                    color: "#7c3aed",
                    cursor: "pointer"
                  }}
                >
                  Cancel Edit
                </button>
              )}

              {message && <p>{message}</p>}
            </form>
          </section>
        )}

        {/* MY EVENTS */}
        {activeTab === "My Events" && (
          <section className="content-panel">
            <h1>My Published Events</h1>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: "20px",
                alignItems: "start"
              }}
            >
              {myEvents.length === 0 ? (
                <p>No events published yet.</p>
              ) : (
                myEvents.map((event) => (
                  <div
                    className="recent-events"
                    key={event.id}
                    style={{
                      marginBottom: "12px",
                      border: "1px solid #eee"
                    }}
                  >
                    <div>
                      <h3>{event.event_title}</h3>

                      <p>
                        {event.category} ·{" "}
                        {event.event_date?.slice(0, 10)}
                      </p>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span>
                        {event.participation_type}
                      </span>

                      <p
                        style={{
                          fontSize: "12px",
                          color: "#7c3aed",
                          margin: "8px 0"
                        }}
                      >
                        Edits used: {Number(event.edit_count || 0)}/2
                      </p>

                      <button
                        type="button"
                        disabled={
                          Number(event.edit_count || 0) >= 2
                        }
                        onClick={() => editEvent(event)}
                        style={{
                          padding: "8px 16px",
                          border: "none",
                          borderRadius: "8px",
                          background:
                            Number(event.edit_count || 0) >= 2
                              ? "#ccc"
                              : "#7c3aed",
                          color: "white",
                          cursor:
                            Number(event.edit_count || 0) >= 2
                              ? "not-allowed"
                              : "pointer"
                        }}
                      >
                        {Number(event.edit_count || 0) >= 2
                          ? "Edit Limit Reached"
                          : "Edit Event"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* PARTICIPANTS */}
        {activeTab === "Participants" && (
          <section className="content-panel participants-page">

            <div className="participants-header">
              <div>
                <h1>Participants Management</h1>

                <p>
                  Track students who confirmed their event registrations.
                </p>
              </div>

              <button
                className="refresh-btn"
                onClick={loadParticipants}
              >
                Refresh
              </button>
            </div>

            <div className="participants-summary">
              <div className="participant-summary-card">
                <Users size={28} />

                <div>
                  <p>Total Confirmed Participants</p>
                  <h2>{participants.length}</h2>
                </div>
              </div>
            </div>

            <div className="participants-table-container">
              <h2>Registration Details</h2>

              {loadingParticipants ? (
                <p>Loading participants...</p>
              ) : participants.length === 0 ? (
                <div className="empty-state">
                  <Users size={45} />

                  <h2>No Participants Yet</h2>

                  <p>
                    Confirmed student registrations will appear here.
                  </p>
                </div>
              ) : (
                <div className="table-scroll">
                  <table className="participants-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Email</th>
                        <th>Event</th>
                        <th>Registration Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {participants.map((participant) => (
                        <tr
                          key={participant.registration_id}
                        >
                          <td>
                            <div className="participant-name">
                              <div className="participant-avatar">
                                {(
                                  participant.full_name || "S"
                                ).charAt(0).toUpperCase()}
                              </div>

                              {participant.full_name}
                            </div>
                          </td>

                          <td>{participant.email}</td>

                          <td>{participant.event_title}</td>

                          <td>
                            {participant.registered_at
                              ? new Date(
                                  participant.registered_at
                                ).toLocaleDateString()
                              : "Not available"}
                          </td>

                          <td>
                            <span className="participant-status">
                              {participant.registration_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* COLLEGE PROFILE */}
        {activeTab === "College Profile" && (
          <section className="college-panel">

            <div style={{ marginBottom: "25px" }}>
              <h1>College Profile</h1>

              <p style={{ color: "#888" }}>
                Your college information at CampusConnect AI.
              </p>
            </div>

            {/* PROFILE BANNER */}
            <div
              style={{
                maxWidth: "900px",
                background:
                  "linear-gradient(120deg, #4c1d95, #7c3aed, #c084fc)",
                borderRadius: "22px",
                padding: "35px",
                color: "white",
                display: "flex",
                alignItems: "center",
                gap: "25px",
                flexWrap: "wrap",
                boxShadow:
                  "0 12px 30px rgba(124,58,237,0.2)"
              }}
            >
              <div
                style={{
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
                  border:
                    "5px solid rgba(255,255,255,0.4)"
                }}
              >
                {(
                  user.college_name ||
                  user.full_name ||
                  "C"
                ).charAt(0).toUpperCase()}
              </div>

              <div>
                <p style={{ opacity: 0.8, margin: "0 0 5px" }}>
                  WELCOME TO CAMPUSCONNECT
                </p>

                <h1
                  style={{
                    margin: "0 0 8px",
                    fontSize: "30px"
                  }}
                >
                  {user.college_name ||
                    user.full_name ||
                    "College Admin"}
                </h1>

                <p style={{ margin: 0, opacity: 0.9 }}>
                  {user.email || "Email not available"}
                </p>

                <span
                  style={{
                    display: "inline-block",
                    marginTop: "14px",
                    background: "rgba(255,255,255,0.2)",
                    padding: "7px 16px",
                    borderRadius: "30px",
                    fontSize: "12px",
                    fontWeight: "bold"
                  }}
                >
                  ✦ COLLEGE ADMIN ACCOUNT
                </span>
              </div>
            </div>

            {/* COLLEGE INFORMATION */}
            <div
              style={{
                maxWidth: "900px",
                background: "white",
                padding: "30px",
                borderRadius: "20px",
                marginTop: "25px",
                boxShadow: "0 5px 25px rgba(0,0,0,0.05)"
              }}
            >
              <h2
                style={{
                  color: "#32145f",
                  marginBottom: "25px"
                }}
              >
                College Information
              </h2>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(230px, 1fr))",
                  gap: "18px"
                }}
              >
                {[
                  {
                    label: "COLLEGE NAME",
                    value: user.college_name || "Not available",
                    icon: "🏛️"
                  },
                  {
                    label: "ADMIN NAME",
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
                    value: "College Admin",
                    icon: "🎓"
                  }
                ].map((item, index) => (
                  <div
                    key={index}
                    style={{
                      background: "#f8f5ff",
                      padding: "22px",
                      borderRadius: "15px",
                      border: "1px solid #eee5ff"
                    }}
                  >
                    <div
                      style={{
                        fontSize: "24px",
                        marginBottom: "12px"
                      }}
                    >
                      {item.icon}
                    </div>

                    <p
                      style={{
                        color: "#888",
                        fontSize: "11px",
                        fontWeight: "bold",
                        letterSpacing: "1px",
                        margin: "0 0 8px"
                      }}
                    >
                      {item.label}
                    </p>

                    <h3
                      style={{
                        color: "#5b21b6",
                        fontSize: "16px",
                        margin: 0,
                        overflowWrap: "anywhere"
                      }}
                    >
                      {item.value}
                    </h3>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                maxWidth: "900px",
                textAlign: "center",
                marginTop: "25px",
                padding: "18px",
                background: "#f3e8ff",
                borderRadius: "14px",
                color: "#6b21a8"
              }}
            >
              ✨ Connect. Organize. Celebrate. Empower your campus!
            </div>
          </section>
        )}

      </main>
    </div>
  );
}

export default CollegeDashboard;
