
import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { GraduationCap, Building2, ArrowLeft, Eye, EyeOff } from "lucide-react";
import "./Login.css";

const API_URL = import.meta.env.VITE_API_URL;

function Login() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const initialRole =
    params.get("role") === "college" ? "college" : "student";

  const [role, setRole] = useState(initialRole);
  const [isSignup, setIsSignup] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");

  // OTP countdown
  const [timeLeft, setTimeLeft] = useState(60);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!otpSent || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [otpSent, timeLeft]);

  const formatTime = () => {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  // SEND OR RESEND OTP
  const sendOTP = async () => {
    try {
      setSending(true);
      setMessage("Sending OTP...");

      const response = await fetch(
        `${API_URL}/api/otp/send-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            full_name: fullName,
            email,
            password,
            role,
            college_name: collegeName
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message);
        return;
      }

      setOtp("");
      setTimeLeft(60);
      setOtpSent(true);
      setMessage("New OTP sent successfully! Check your email.");

    } catch (error) {
      console.error(error);
      setMessage("Cannot connect to server");
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async () => {
    try {
      setMessage("Please wait...");

      // INITIAL OTP SEND
      if (isSignup && !otpSent) {
        await sendOTP();
        return;
      }

      // VERIFY OTP
      if (isSignup && otpSent) {
        if (timeLeft <= 0) {
          setMessage("OTP expired. Please request a new OTP.");
          return;
        }

        const response = await fetch(
          	`${API_URL}/api/otp/verify-otp`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              email,
              otp
            })
          }
        );

        const data = await response.json();

        if (!response.ok) {
          setMessage(data.message);
          return;
        }

        setMessage(
          "Email verified! Account created successfully. Please log in."
        );

        setIsSignup(false);
        setOtpSent(false);
        setOtp("");
        setPassword("");
        return;
      }

      // LOGIN
      const response = await fetch(
        `${API_URL}/api/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email,
            password,
            role
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message);
        return;
      }

      localStorage.setItem("campusconnect_token", data.token);
      localStorage.setItem(
        "campusconnect_user",
        JSON.stringify(data.user)
      );

      if (role === "student") {
        navigate("/student-dashboard");
      } else {
        navigate("/college-dashboard");
      }

    } catch (error) {
      console.error(error);
      setMessage("Cannot connect to server");
    }
  };

  return (
    <div className="login-page">
      <button className="back-btn" onClick={() => navigate("/")}>
        <ArrowLeft size={18} /> Back to Home
      </button>

      <div className="login-card">
        <GraduationCap size={42} className="login-logo" />

        <h1>CampusConnect AI</h1>
        <p>Connect. Discover. Participate.</p>

        {!otpSent && (
          <div className="role-options">
            <button
              className={role === "college" ? "role active" : "role"}
              onClick={() => setRole("college")}
            >
              <Building2 size={20} />
              College
            </button>

            <button
              className={role === "student" ? "role active" : "role"}
              onClick={() => setRole("student")}
            >
              <GraduationCap size={20} />
              Student
            </button>
          </div>
        )}

        <h2>
          {otpSent
            ? "Verify Your Email"
            : role === "college"
            ? "College Portal"
            : "Student Portal"}
        </h2>

        <p>
          {otpSent
            ? `Enter the 6-digit OTP sent to ${email}`
            : isSignup
            ? "Create your account"
            : "Welcome back! Please login."}
        </p>

        
{isSignup && !otpSent && (
  <>
    <input
      type="text"
      placeholder="Full Name"
      value={fullName}
      onChange={(e) => setFullName(e.target.value)}
    />

    {role === "college" && (
      <input
        type="text"
        placeholder="College Name"
        value={collegeName}
        onChange={(e) => setCollegeName(e.target.value)}
      />
    )}
  </>
)}


        {!otpSent && (
          <>
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <div style={{ position: "relative", width: "100%" }}>
  <input
    type={showPassword ? "text" : "password"}
    placeholder="Password"
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    style={{
      width: "100%",
      boxSizing: "border-box",
      paddingRight: "45px"
    }}
  />

  <button
    type="button"
    onClick={() => setShowPassword(!showPassword)}
    style={{
      position: "absolute",
      right: "12px",
      top: "50%",
      transform: "translateY(-50%)",
      background: "transparent",
      border: "none",
      cursor: "pointer",
      color: "#7652e8"
    }}
  >
    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
  </button>
</div>
          </>
        )}

        {otpSent && (
          <>
            <input
              type="text"
              placeholder="Enter 6-digit OTP"
              value={otp}
              maxLength={6}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, ""))
              }
            />

            <p>
              {timeLeft > 0
                ? `OTP expires in: ${formatTime()}`
                : "OTP expired. Please resend OTP."}
            </p>

            <button
              type="button"
              className="submit-login"
              onClick={sendOTP}
              disabled={sending}
            >
              {sending ? "Sending..." : "Resend OTP"}
            </button>
          </>
        )}

        <button
          className="submit-login"
          onClick={handleSubmit}
          disabled={
            sending ||
            (otpSent && (otp.length !== 6 || timeLeft <= 0))
          }
        >
          {otpSent
            ? "Verify OTP"
            : isSignup
            ? "Send OTP to this email"
            : "Login"}
        </button>

        {message && <p>{message}</p>}

        {!otpSent && (
          <p className="switch-auth">
            {isSignup ? "Already have an account?" : "New here?"}

            <button
              onClick={() => {
                setIsSignup(!isSignup);
                setMessage("");
                setOtp("");
              }}
            >
              {isSignup ? "Login" : "Sign Up"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

export default Login;
