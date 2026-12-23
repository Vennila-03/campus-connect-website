
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import App from "./App.jsx";
import Login from "./login.jsx";
import StudentDashboard from "./StudentDashboard.jsx";
import CollegeDashboard from "./CollegeDashboard.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/login" element={<Login />} />
        <Route path="/student-dashboard" element={<StudentDashboard />} />
        <Route path="/college-dashboard" element={<CollegeDashboard />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
