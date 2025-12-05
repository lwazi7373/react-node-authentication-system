import { useState } from "react";
import { Link, useNavigate } from "react-router-dom"; 
import instagram from "../assets/instagram.png";
import facebook from "../assets/facebook.png";
import twitter from "../assets/twitter.png";
import google from "../assets/google.png";
import "../styles/LoginCss.css"

/**
 * Login Component
 * 
 * Handles user authentication with the following features:
 * - User login with username and password
 * - Password reset functionality via OTP
 * - Social media login options (UI only - not implemented)
 * - Real-time notification system
 * - Loading states during API calls
 * - Automatic redirect to home page on successful login
 * 
 * @component
 * @returns {JSX.Element} Login form interface
 */
const Login = () => {

    // Hook for programmatic navigation after successful login
    const navigate = useNavigate();
    
    // Loading state for async operations (login/forgot password)
    const [isLoading, setIsLoading] = useState(false);

    /**
     * Form state management
     * @typedef {Object} FormData
     * @property {string} username - User's username for authentication
     * @property {string} password - User's password for authentication
     */
    const [formData, setFormData] = useState({
        username: "",
        password: "",
    });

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
     * Handles form input changes and updates state
     * 
     * @param {React.ChangeEvent<HTMLInputElement>} e - The change event
     */
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prevData) => ({
            ...prevData,
            [name]: value,
        }));
    };

    /**
     * Displays a notification message with auto-dismiss after 5 seconds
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

        // Auto-hide notification after 5 seconds
        setTimeout(() => {
            setNotification(prev => ({
                ...prev,
                show: false
            }));
        }, 5000);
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
     * Handles form submission and user authentication
     * 
     * Process:
     * 1. Prevents default form submission
     * 2. Sends login credentials to API
     * 3. Stores authentication token in localStorage on success
     * 4. Displays success/error notification
     * 5. Redirects to home page on success (after 1.5 second delay)
     * 
     * @param {React.FormEvent<HTMLFormElement>} e - The form submit event
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        
        try {
            // Send login request to backend API
            const response = await fetch("http://localhost:8000/api/user/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: formData.username,
                    userPassword: formData.password, 
                }),
            });
            
            // Handle successful authentication
            if (response.ok) {
                const data = await response.json();
                
                // Store authentication token for subsequent requests
                if (data.authToken) {
                    localStorage.setItem("authToken", data.authToken);
                    showNotification("Login successful! Redirecting...", "success");
                    
                    // Redirect to home page after 1.5 seconds
                    setTimeout(() => {
                        navigate("/home");
                    }, 1500);
                } else {
                    // Token not received despite successful response
                    showNotification("Login failed - no authentication token received.", "error");
                }
            } else {
                // Handle authentication errors
                const data = await response.json().catch(() => ({}));
                
                if (data.code === "InvalidPassword") {
                    showNotification(data.msg || "Invalid password. Please try again.", "error");
                } else if (data.code === "InvalidUser") {
                    showNotification(data.msg || "User not found. Check username.", "error");
                } else {
                    // Generic error fallback
                    showNotification(data.msg || "Login failed. Please try again.", "error");
                }
            }
        } catch (error) {
            // Handle network errors or fetch failures
            console.log("Failed to Fetch from API " + error);
        } finally {
            // Reset loading state regardless of outcome
            setIsLoading(false);
        }
    };

    /**
     * Handles password reset request via OTP
     * 
     * Process:
     * 1. Validates that username is entered
     * 2. Sends OTP request to API
     * 3. Stores username in sessionStorage for verification page
     * 4. Redirects to OTP verification page on success
     * 
     * Requires username to be filled in before proceeding
     */
    const handleForgotPassword = async () => {
        // Validate username is provided
        if (!formData.username.trim()) {
            showNotification("Please enter your username first to reset your password", "info");
            return;
        }
        
        setIsLoading(true);
        
        try {
            // Request OTP from backend API
            const response = await fetch("http://localhost:8000/api/user/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: formData.username
                }),
            });
            
            // Handle successful OTP send
            if (response.ok) {
                const data = await response.json();
                
                if (data.code === "Sent") {
                    // Store username for OTP verification page
                    sessionStorage.setItem("resetUsername", formData.username);
                    showNotification(data.msg || "OTP sent successfully! Redirecting...", "success");
                    
                    // Redirect to OTP verification page after 1.5 seconds
                    setTimeout(() => {
                        navigate("/verify-otp");
                    }, 1500);
                } else {
                    showNotification(data.msg || "Failed to send OTP. Please try again.", "error");
                }
            } else {
                // Handle OTP request errors
                const data = await response.json().catch(() => ({}));
                
                if (data.code === "UserNotFound") {
                    showNotification(data.msg || "No user found with that username.", "error");
                } else {
                    showNotification(data.msg || "Failed to send OTP. Please try again.", "error");
                }
            }
        } catch (error) {
            // Handle network errors or fetch failures
            console.error("Forgot password error:", error);
            showNotification("Network error. Please check your connection and try again.", "error");
        } finally {
            // Reset loading state regardless of outcome
            setIsLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-container">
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
                <h1>Welcome back</h1>
                <p className="subtitle">Please enter your information to sign in</p>
                
                {/* Social media login buttons (not yet functional) */}
                <div className="social-buttons">
                    <a href="#" className="social-btn" aria-label="Sign in with Google">
                        <img className="social-icon" src={google} alt="google" />
                    </a>
                    <a href="#" className="social-btn" aria-label="Sign in with Instagram">
                        <img className="social-icon" src={instagram} alt="Instagram" />
                    </a>
                    <a href="#" className="social-btn" aria-label="Sign in with Facebook">
                        <img className="social-icon" src={facebook} alt="Facebook" />
                    </a>
                    <a href="#" className="social-btn" aria-label="Sign in with Twitter">
                        <img className="social-icon" src={twitter} alt="Twitter" />
                    </a>
                </div>
                
                {/* Divider with branding text */}
                <div className="divider">
                    <span>The-Hub</span>
                </div>
                
                {/* Login form */}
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
                    
                    {/* Password input field */}
                    <div className="form-group">
                        <label htmlFor="password">Password</label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="••••••••••"
                            required
                        />
                    </div>
                    
                    {/* Forgot password button - requires username to be filled */}
                    <div className="forgot-password">
                        <button
                            type="button"
                            onClick={handleForgotPassword}
                            disabled={isLoading}
                            className="link-style-button"
                        >
                            {isLoading ? "Sending..." : "Forgot Password?"}
                        </button>
                    </div>
                    
                    {/* Submit button - disabled during loading */}
                    <button 
                        type="submit" 
                        className="sign-in-btn"
                        disabled={isLoading}
                    >
                        {isLoading ? "Signing in..." : "Sign in"}
                    </button>
                </form>
                
                {/* Link to registration page for new users */}
                <div className="sign-up-link">
                    Don't have an account yet? <Link to="/register">Sign Up</Link>
                </div>
            </div>
        </div>
    );
};

export default Login;