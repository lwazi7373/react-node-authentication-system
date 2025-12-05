import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/ResetPasswordCss.css";

/**
 * ResetPassword Component
 * 
 * Handles password reset functionality after OTP verification with:
 * - Secure password validation (8+ chars, uppercase, lowercase, numbers, symbols)
 * - Real-time password strength indicator
 * - Password visibility toggle for both fields
 * - Password match verification
 * - Visual feedback for password requirements
 * - Session token validation
 * - Automatic session cleanup after reset
 * - Real-time notification system
 * 
 * Security features:
 * - Validates reset token from sessionStorage
 * - Requires successful OTP verification before access
 * - Clears session data after password reset
 * - Token-based API authentication
 * 
 * @component
 * @returns {JSX.Element} Password reset form interface
 */
const ResetPassword = () => {
    // Hook for programmatic navigation
    const navigate = useNavigate();
    
    /**
     * Form state management
     * @typedef {Object} FormData
     * @property {string} newPassword - The new password to set
     * @property {string} confirmPassword - Password confirmation for validation
     */
    const [formData, setFormData] = useState({
        newPassword: "",
        confirmPassword: "",
    });
    
    // Loading state for async password reset operation
    const [loading, setLoading] = useState(false);
    
    /**
     * Password visibility state for toggle functionality
     * @typedef {Object} ShowPassword
     * @property {boolean} new - Controls visibility of new password field
     * @property {boolean} confirm - Controls visibility of confirm password field
     */
    const [showPassword, setShowPassword] = useState({
        new: false,
        confirm: false,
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
     * Effect hook for session validation
     * 
     * Validates that user has completed the OTP verification flow by checking
     * for reset token and username in sessionStorage. Redirects to login if
     * either is missing, preventing unauthorized access to password reset.
     * 
     * This ensures users cannot bypass the OTP verification step
     */
    useEffect(() => {
        const resetToken = sessionStorage.getItem("resetToken");
        const resetUsername = sessionStorage.getItem("resetUsername");
        
        // Redirect if missing credentials (user didn't complete OTP verification)
        if (!resetToken || !resetUsername) {
            navigate("/login");
        }
    }, [navigate]);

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
     * Handles form input changes and updates state.
     * Clears notifications when user starts typing (removes error messages)
     * 
     * @param {React.ChangeEvent<HTMLInputElement>} e - The change event
     */
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prevData) => ({
            ...prevData,
            [name]: value,
        }));
        
        // Clear notifications when user types to remove stale error messages
        if (notification.show) {
            hideNotification();
        }
    };

    /**
     * Toggles password visibility for specified field
     * 
     * @param {string} field - The field to toggle ('new' or 'confirm')
     */
    const togglePasswordVisibility = (field) => {
        setShowPassword((prev) => ({
            ...prev,
            [field]: !prev[field],
        }));
    };

    /**
     * Validates password against security requirements
     * 
     * Requirements:
     * - Minimum 8 characters
     * - At least one uppercase letter (A-Z)
     * - At least one lowercase letter (a-z)
     * - At least one number (0-9)
     * - At least one special character (!@#$%^&*(),.?":{}|<>)
     * 
     * @param {string} password - The password to validate
     * @returns {string|null} Error message if invalid, null if valid
     */
    const validatePassword = (password) => {
        const minLength = 8;
        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumbers = /\d/.test(password);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
        
        // Return specific error message for first failed requirement
        if (password.length < minLength) {
            return "Password must be at least 8 characters long";
        }
        if (!hasUpperCase) {
            return "Password must contain at least one uppercase letter";
        }
        if (!hasLowerCase) {
            return "Password must contain at least one lowercase letter";
        }
        if (!hasNumbers) {
            return "Password must contain at least one number";
        }
        if (!hasSpecialChar) {
            return "Password must contain at least one special character";
        }
        
        // All requirements met
        return null;
    };

    /**
     * Handles password reset form submission
     * 
     * Process:
     * 1. Validates both password fields are filled
     * 2. Validates password meets security requirements
     * 3. Verifies passwords match
     * 4. Checks for valid reset token in session
     * 5. Sends reset request to API with token authentication
     * 6. Clears session data on success
     * 7. Redirects to login page after 2 seconds
     * 
     * Error codes handled:
     * - UserNotFound: User account no longer exists
     * - Failed: General password reset failure
     * - InvalidToken: Reset token expired or invalid
     * 
     * @param {React.FormEvent<HTMLFormElement>} e - The form submit event
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        const { newPassword, confirmPassword } = formData;
        
        // Validate both fields are filled
        if (!newPassword || !confirmPassword) {
            showNotification("Please fill in both password fields", "error");
            return;
        }
        
        // Validate password meets security requirements
        const passwordError = validatePassword(newPassword);
        if (passwordError) {
            showNotification(passwordError, "error");
            return;
        }   
        
        // Verify passwords match
        if (newPassword !== confirmPassword) {
            showNotification("Passwords do not match", "error");
            return;
        }
        
        // Validate reset token exists (should be set from OTP verification)
        const resetToken = sessionStorage.getItem("resetToken");
        if (!resetToken) {
            showNotification("Session expired. Please try again.", "error");
            navigate("/login");
            return;
        }
        
        setLoading(true);
        
        try {
            // Send password reset request with token authentication
            const response = await fetch("http://localhost:8000/api/user/reset-password", {
                method: "POST",
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${resetToken}`
                },
                body: JSON.stringify({
                    newPassword: newPassword, 
                }),
            });
            
            // Handle successful password reset
            if (response.ok) {
                const data = await response.json();
                showNotification(data.msg || "Password reset successfully!", "success");
                
                // Clean up session and redirect after 2 seconds
                setTimeout(() => {
                    sessionStorage.removeItem("resetToken");
                    sessionStorage.removeItem("resetUsername");
                    navigate("/login");
                }, 2000);
            } else {
                // Handle password reset errors
                const data = await response.json().catch(() => ({}));
                
                if (data.code === "UserNotFound") {
                    showNotification(data.msg || "User not found.", "error");
                } else if (data.code === "Failed") {
                    showNotification(data.msg || "Failed to reset password.", "error");
                } else if (data.code === "InvalidToken") {
                    // Token expired or invalid - clean up and redirect
                    showNotification(data.message || "Session expired. Please try again.", "error");
                    setTimeout(() => {
                        sessionStorage.removeItem("resetToken");
                        sessionStorage.removeItem("resetUsername");
                        navigate("/login");
                    }, 2000);
                } else {
                    // Generic error fallback
                    showNotification(data.msg || data.message || "Failed to reset password. Please try again.", "error");
                }
            }
        } catch (error) {
            // Handle network errors or fetch failures
            console.error("Reset password error:", error);
            showNotification("Network error. Please check your connection and try again.", "error");
        } finally {
            // Reset loading state regardless of outcome
            setLoading(false);
        }
    };

    /**
     * Handles back to login navigation
     * Cleans up session data (reset token and username) before navigating
     * to prevent stale session data from interfering with future reset attempts
     */
    const handleBackToLogin = () => {
        sessionStorage.removeItem("resetToken");
        sessionStorage.removeItem("resetUsername");
        navigate("/login");
    };

    /**
     * Calculates password strength based on met requirements
     * 
     * Scoring:
     * - 1 point: 8+ characters
     * - 1 point: Contains uppercase letter
     * - 1 point: Contains lowercase letter
     * - 1 point: Contains number
     * - 1 point: Contains special character
     * 
     * Strength levels:
     * - 0: No strength (empty)
     * - 1: Very Weak
     * - 2: Weak
     * - 3: Fair
     * - 4: Good
     * - 5: Strong (all requirements met)
     * 
     * @param {string} password - The password to evaluate
     * @returns {Object} Object with strength score (0-5) and label
     */
    const getPasswordStrength = (password) => {
        if (!password) return { strength: 0, label: "" };
        
        // Calculate score based on requirements met
        let score = 0;
        if (password.length >= 8) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[a-z]/.test(password)) score++;
        if (/\d/.test(password)) score++;
        if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score++;
        
        // Map score to strength level
        const levels = [
            { strength: 0, label: "" },
            { strength: 1, label: "Very Weak" },
            { strength: 2, label: "Weak" },
            { strength: 3, label: "Fair" },
            { strength: 4, label: "Good" },
            { strength: 5, label: "Strong" }
        ];
        
        return levels[score];
    };

    // Calculate current password strength for visual indicator
    const passwordStrength = getPasswordStrength(formData.newPassword);

    return (
        <div className="reset-password-page">
            <div className="reset-password-container">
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

                {/* Lock icon for security visual branding */}
                <div className="lock-icon">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M18 8H20C21.1 8 22 8.9 22 10V20C22 21.1 21.1 22 20 22H4C2.9 22 2 21.1 2 20V10C2 8.9 2.9 8 4 8H6V6C6 3.8 7.8 2 10 2H14C16.2 2 18 3.8 18 6V8ZM16 8V6C16 4.9 15.1 4 14 4H10C8.9 4 8 4.9 8 6V8H16ZM12 17C13.1 17 14 16.1 14 15C14 13.9 13.1 13 12 13C10.9 13 10 13.9 10 15C10 16.1 10.9 17 12 17Z" fill="white"/>
                    </svg>
                </div>
                
                {/* Page heading */}
                <h1 className="reset-password-title">Reset Your Password</h1>
                <p className="reset-password-description">
                    Enter your new password below. Make sure it's strong and secure.
                </p>
                
                {/* Password reset form */}
                <form onSubmit={handleSubmit} className="reset-password-form">
                    {/* New password input with visibility toggle and strength indicator */}
                    <div className="form-group">
                        <label htmlFor="newPassword">New Password</label>
                        <div className="password-input-wrapper">
                            <input
                                type={showPassword.new ? "text" : "password"}
                                id="newPassword"
                                name="newPassword"
                                value={formData.newPassword}
                                onChange={handleChange}
                                placeholder="Enter new password"
                                required
                                className="password-input"
                                disabled={loading}
                            />
                            {/* Toggle button to show/hide password */}
                            <button
                                type="button"
                                onClick={() => togglePasswordVisibility("new")}
                                className="password-toggle"
                                aria-label="Toggle password visibility"
                                disabled={loading}
                            >
                                {showPassword.new ? (
                                    // Eye icon (password visible)
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12 4.5C7 4.5 2.73 7.61 1 12C2.73 16.39 7 19.5 12 19.5S21.27 16.39 23 12C21.27 7.61 17 4.5 12 4.5ZM12 17C9.24 17 7 14.76 7 12S9.24 7 12 7S17 9.24 17 12S14.76 17 12 17ZM12 9C10.34 9 9 10.34 9 12S10.34 15 12 15S15 13.66 15 12S13.66 9 12 9Z" fill="currentColor"/>
                                    </svg>
                                ) : (
                                    // Eye-slash icon (password hidden)
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12 7C14.76 7 17 9.24 17 12C17 12.65 16.87 13.26 16.64 13.83L19.56 16.75C21.07 15.49 22.26 13.86 22.99 12C21.27 7.61 17 4.5 12 4.5C10.59 4.5 9.25 4.75 8.01 5.2L10.17 7.36C10.74 7.13 11.35 7 12 7ZM2 4.27L4.28 6.55L4.73 7C3.08 8.3 1.78 10 1.01 12C2.73 16.39 7 19.5 12 19.5C13.55 19.5 15.03 19.2 16.38 18.66L16.81 19.09L19.73 22L21 20.73L3.27 3L2 4.27ZM7.53 9.8L9.08 11.35C9.03 11.56 9 11.78 9 12C9 13.66 10.34 15 12 15C12.22 15 12.44 14.97 12.65 14.92L14.2 16.47C13.53 16.8 12.79 17 12 17C9.24 17 7 14.76 7 12C7 11.21 7.2 10.47 7.53 9.8Z" fill="currentColor"/>
                                    </svg>
                                )}
                            </button>
                        </div>
                        
                        {/* Visual password strength indicator */}
                        {formData.newPassword && (
                            <div className="password-strength">
                                {/* Strength bar that fills based on score */}
                                <div className="strength-bar">
                                    <div 
                                        className={`strength-fill strength-${passwordStrength.strength}`}
                                        style={{ width: `${(passwordStrength.strength / 5) * 100}%` }}
                                    ></div>
                                </div>
                                {/* Strength label (Very Weak, Weak, Fair, Good, Strong) */}
                                <span className={`strength-label strength-${passwordStrength.strength}`}>
                                    {passwordStrength.label}
                                </span>
                            </div>
                        )}
                    </div>
                    
                    {/* Confirm password input with visibility toggle and match indicator */}
                    <div className="form-group">
                        <label htmlFor="confirmPassword">Confirm Password</label>
                        <div className="password-input-wrapper">
                            <input
                                type={showPassword.confirm ? "text" : "password"}
                                id="confirmPassword"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                placeholder="Confirm new password"
                                required
                                className="password-input"
                                disabled={loading}
                            />
                            {/* Toggle button to show/hide password */}
                            <button
                                type="button"
                                onClick={() => togglePasswordVisibility("confirm")}
                                className="password-toggle"
                                aria-label="Toggle password visibility"
                                disabled={loading}
                            >
                                {showPassword.confirm ? (
                                    // Eye icon (password visible)
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12 4.5C7 4.5 2.73 7.61 1 12C2.73 16.39 7 19.5 12 19.5S21.27 16.39 23 12C21.27 7.61 17 4.5 12 4.5ZM12 17C9.24 17 7 14.76 7 12S9.24 7 12 7S17 9.24 17 12S14.76 17 12 17ZM12 9C10.34 9 9 10.34 9 12S10.34 15 12 15S15 13.66 15 12S13.66 9 12 9Z" fill="currentColor"/>
                                    </svg>
                                ) : (
                                    // Eye-slash icon (password hidden)
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12 7C14.76 7 17 9.24 17 12C17 12.65 16.87 13.26 16.64 13.83L19.56 16.75C21.07 15.49 22.26 13.86 22.99 12C21.27 7.61 17 4.5 12 4.5C10.59 4.5 9.25 4.75 8.01 5.2L10.17 7.36C10.74 7.13 11.35 7 12 7ZM2 4.27L4.28 6.55L4.73 7C3.08 8.3 1.78 10 1.01 12C2.73 16.39 7 19.5 12 19.5C13.55 19.5 15.03 19.2 16.38 18.66L16.81 19.09L19.73 22L21 20.73L3.27 3L2 4.27ZM7.53 9.8L9.08 11.35C9.03 11.56 9 11.78 9 12C9 13.66 10.34 15 12 15C12.22 15 12.44 14.97 12.65 14.92L14.2 16.47C13.53 16.8 12.79 17 12 17C9.24 17 7 14.76 7 12C7 11.21 7.2 10.47 7.53 9.8Z" fill="currentColor"/>
                                    </svg>
                                )}
                            </button>
                        </div>
                        
                        {/* Real-time password match indicator */}
                        {formData.confirmPassword && formData.newPassword && (
                            <div className="password-match">
                                {formData.newPassword === formData.confirmPassword ? (
                                    <span className="match-success">✓ Passwords match</span>
                                ) : (
                                    <span className="match-error">✗ Passwords do not match</span>
                                )}
                            </div>
                        )}
                    </div>
                    
                    {/* Password requirements checklist with visual indicators */}
                    <div className="password-requirements">
                        <h4>Password must contain:</h4>
                        <ul>
                            <li className={formData.newPassword.length >= 8 ? "requirement-met" : ""}>
                                At least 8 characters
                            </li>
                            <li className={/[A-Z]/.test(formData.newPassword) ? "requirement-met" : ""}>
                                One uppercase letter
                            </li>
                            <li className={/[a-z]/.test(formData.newPassword) ? "requirement-met" : ""}>
                                One lowercase letter
                            </li>
                            <li className={/\d/.test(formData.newPassword) ? "requirement-met" : ""}>
                                One number
                            </li>
                            <li className={/[!@#$%^&*(),.?":{}|<>]/.test(formData.newPassword) ? "requirement-met" : ""}>
                                One special character
                            </li>
                        </ul>
                    </div>
                    
                    {/* Submit button - disabled during loading */}
                    <button 
                        type="submit"
                        disabled={loading}
                        className={`reset-button ${loading ? 'loading' : ''}`}
                    >
                        {loading ? "Resetting Password..." : "Reset Password"}
                    </button>
                </form>
                
                {/* Back to login button with session cleanup */}
                <div className="back-to-login">
                    <button
                        type="button"
                        onClick={handleBackToLogin}
                        className="back-button"
                        disabled={loading}
                    >
                        Back to Login
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ResetPassword;