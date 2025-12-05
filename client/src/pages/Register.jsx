import { useState } from "react";
import { Link, useNavigate } from "react-router-dom"; 
import logo from "../assets/logo.png";
import "../styles/RegisterCss.css";

/**
 * Register Component
 * 
 * Handles user registration with the following features:
 * - Form validation
 * - Password strength indicator
 * - Real-time notification system
 * - Terms and conditions acceptance
 * - Automatic redirect to login after successful registration
 * 
 * @component
 * @returns {JSX.Element} Registration form interface
 */
const Register = () => {

  // Hook for programmatic navigation after successful registration
  const navigate = useNavigate();

  /**
   * Form state management
   * @typedef {Object} FormData
   * @property {string} username - User's chosen username
   * @property {string} email - User's email address
   * @property {string} password - User's chosen password
   * @property {boolean} terms - Terms and conditions acceptance status
   */
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    terms: false,
  });

  // Password strength indicator state ("Weak", "Medium", "Strong", or empty string)
  const [passwordStrength, setPasswordStrength] = useState("");

  /**
   * Notification state for displaying success/error messages
   * @typedef {Object} Notification
   * @property {string} message - The notification message text
   * @property {string} type - Notification type ('success', 'error', 'info')
   * @property {boolean} show - Controls notification visibility
   */
  const [notification, setNotification] = useState({
    message: "",
    type: "",
    show: false
  });

  /**
   * Handles form input changes and updates state accordingly
   * Special handling for checkbox inputs and password strength validation
   * 
   * @param {React.ChangeEvent<HTMLInputElement>} e - The change event
   */
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target; 
    // Use checked for checkboxes, value for other input types
    const fieldValue = type === "checkbox" ? checked : value; 
    
    setFormData((prevData) => ({
      ...prevData,
      [name]: fieldValue,
    }));
    
    // Trigger password strength check when password field changes
    if (name === "password") {
      checkPasswordStrength(value);
    }
  };

  /**
   * Evaluates password strength based on length and character diversity
   * 
   * Criteria:
   * - Strong: 8+ characters with letters, numbers, AND symbols
   * - Medium: 8+ characters with any two of (letters, numbers, symbols)
   * - Weak: Less than 8 characters or only one character type
   * 
   * @param {string} password - The password to evaluate
   */
  const checkPasswordStrength = (password) => {
    // Empty password = no strength indicator
    if (!password) {
      setPasswordStrength("");
      return;
    }
    
    let strength = "Weak";
    
    if (password.length >= 8) {
      // Check for different character types
      const hasLetter = /[a-zA-Z]/.test(password);
      const hasNumber = /\d/.test(password);
      const hasSymbol = /[!@#$%^&*(),.?":{}|<>]/.test(password);

      // Determine strength based on character type combinations
      if (hasLetter && hasNumber && hasSymbol) {
        strength = "Strong";
      } else if ((hasLetter && hasNumber) || (hasLetter && hasSymbol) || (hasNumber && hasSymbol)) {
        strength = "Medium";
      }
    }
    
    setPasswordStrength(strength);
  };

  /**
   * Returns the color code for the password strength indicator
   * 
   * @returns {string} Hex color code or rgba value
   */
  const getStrengthColor = () => {
    switch (passwordStrength) {
      case "Strong":
        return "#51cf66"; // Green
      case "Medium":
        return "#ffd43b"; // Yellow
      case "Weak":
        return "#ff6b6b"; // Red
      default:
        return "rgba(255, 255, 255, 0.5)"; // Transparent white
    }
  };

  /**
   * Displays a notification message with auto-dismiss after 4 seconds
   * 
   * @param {string} message - The message to display
   * @param {string} type - Notification type ('success', 'error', 'info')
   */
  const showNotification = (message, type) => {
    setNotification({
      message,
      type,
      show: true
    });

    // Auto-hide notification after 4 seconds
    setTimeout(() => {
      setNotification(prev => ({
        ...prev,
        show: false
      }));
    }, 4000);
  };

  /**
   * Manually hides the notification (triggered by close button)
   */
  const hideNotification = () => {
    setNotification(prev => ({
      ...prev,
      show: false
    }));
  };

  /**
   * Handles form submission and user registration
   * 
   * Process:
   * 1. Prevents default form submission
   * 2. Sends registration data to API
   * 3. Displays success/error notification
   * 4. Redirects to login page on success (after 2 second delay)
   * 
   * @param {React.FormEvent<HTMLFormElement>} e - The form submit event
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
        // Send registration request to backend API
        const response = await fetch("http://localhost:8000/api/user/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              username: formData.username,
              email: formData.email,
              userPassword: formData.password,
            }),
        });
        
        // Handle successful registration
        if(response.ok) {
            const data = await response.json();
            showNotification(data.msg || "Account created successfully! Redirecting to login...", "success");
            
            // Redirect to login page after 2 seconds
            setTimeout(() => {
              navigate("/login");
            }, 3000);
        } else {
            // Handle registration errors
            const data = await response.json();
            
            if(data.code === "Duplicate") {
                // User already exists
                showNotification(data.msg, "error");
            } else if(data.code === "Unsuccessful") {
                // General registration failure
                showNotification(data.msg, "error");
            } else {
                // Unexpected error
                showNotification(data.msg || "An unexpected error occurred. Please try again.", "error");
            }
        }
    } catch (error) {
        // Handle network errors or fetch failures
        console.log("Failed to Fetch from API " + error);
        showNotification("Network error. Please check your connection and try again.", "error");
    }
  };

  return (
    <div className="register-page">
        <div className="register-container">
            {/* Notification toast - displayed at top of form */}
            {notification.show && (
              <div className={`notification notification-${notification.type}`}>
                <div className="notification-content">
                  <span className="notification-message">{notification.message}</span>
                  <button 
                    className="notification-close" 
                    onClick={hideNotification}
                    aria-label="Close notification"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}

            {/* Profile icon placeholder */}
            <div className="profile-icon"></div>
            
            {/* Page heading */}
            <h1>Create Account</h1>
            <p className="subtitle">Please enter your information to create an account</p>

          {/* Social login section (currently displays logo only) */}
          <div className="social-buttons">
            <a href="#" className="social-btn" aria-label="Sites Logo">
                <img className="social-icon" src={logo} alt="logo" />
            </a>
          </div>

          {/* Divider with branding text */}
          <div className="divider">
            <span>The-Hub</span>
          </div>

          {/* Registration form */}
          <form onSubmit={handleSubmit}>
            {/* Username input field */}
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input
                type="text"
                id="username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="Enter your username..."
                required
              />
            </div>

            {/* Email input field */}
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email..."
                required
              />
            </div>

            {/* Password input field with strength indicator */}
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create a strong password..."
                required
              />
              
              {/* Real-time password strength feedback */}
              <div
                className="password-strength"
                style={{ color: getStrengthColor() }}
              >
                {passwordStrength 
                  ? `Password strength: ${passwordStrength}`
                  : "Use at least 8 characters with letters, numbers & symbols"} 
              </div>
            </div>

            {/* Terms and conditions checkbox */}
            <div className="terms-checkbox">
              <input
                type="checkbox"
                id="terms"
                name="terms"
                checked={formData.terms}
                onChange={handleChange}
                required
              />
              <label htmlFor="terms">
                I agree to the{" "}
                <a href="#">Terms of Service</a> and{" "}
                <a href="#">Privacy Policy</a>
              </label>
            </div>

            {/* Submit button - disabled until terms are accepted */}
            <button
              type="submit"
              className="create-account-btn"
              disabled={!formData.terms} 
            >
              Create Account
            </button>
          </form>

        {/* Link to login page for existing users */}
        <div className="sign-in-link"> 
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
    </div>
  </div>
);
};

export default Register;