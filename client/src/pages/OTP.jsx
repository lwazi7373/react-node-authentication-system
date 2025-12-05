import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/OTPCss.css";

/**
 * OTP Verification Component
 * 
 * Handles OTP (One-Time Password) verification for password reset with:
 * - 4-digit OTP input with auto-focus navigation
 * - Paste support for quick entry
 * - Keyboard navigation (Backspace, Arrow keys)
 * - OTP resend functionality
 * - Real-time notification system
 * - Loading states for async operations
 * - Session-based username tracking
 * - Auto-redirect on successful verification
 * 
 * @component
 * @returns {JSX.Element} OTP verification form interface
 */
const OTP = () => {
    /**
     * OTP state - array of 4 single-digit strings
     * Each element represents one digit of the OTP code
     * @type {[string[], Function]}
     */
    const [otp, setOtp] = useState(["", "", "", ""]);
    
    // Loading state for OTP verification
    const [loading, setLoading] = useState(false);
    
    // Loading state for OTP resend operation
    const [resendLoading, setResendLoading] = useState(false);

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
     * Refs array for managing focus across the 4 OTP input fields
     * Enables programmatic focus control for better UX
     */
    const inputRefs = useRef([]);
    
    // Hook for programmatic navigation
    const navigate = useNavigate();
    
    // Retrieve username from sessionStorage (set during forgot password flow)
    const username = sessionStorage.getItem("resetUsername");

    /**
     * Effect hook for initialization and validation
     * 
     * - Redirects to login if username is not found in sessionStorage
     * - Auto-focuses the first OTP input field on mount
     * 
     * This ensures users cannot access OTP page without going through
     * the forgot password flow first
     */
    useEffect(() => {
        if (!username) {
            navigate("/login");
            return;
        }
        // Focus first input field for immediate typing
        if (inputRefs.current[0]) inputRefs.current[0].focus();
    }, [navigate, username]);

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
     * Handles input changes for OTP fields
     * 
     * Features:
     * - Only accepts numeric input (0-9)
     * - Takes only the last digit if multiple characters entered
     * - Auto-focuses next input field after entering a digit
     * - Clears notifications when user starts typing
     * 
     * @param {number} index - The index of the OTP input field (0-3)
     * @param {string} value - The entered value
     */
    const handleChange = (index, value) => {
        // Reject non-numeric input
        if (!/^\d*$/.test(value)) return;  
        
        const newOtp = [...otp];
        // Take only the last character (handles paste of multiple digits)
        newOtp[index] = value.slice(-1);
        setOtp(newOtp);
        
        // Clear any existing error notifications when user starts typing
        if (notification.show) {
            hideNotification();
        }
    
        // Auto-advance to next field if digit was entered and not on last field
        if(value && index < 3) {
            inputRefs.current[index + 1].focus();
        }
    }; 

    /**
     * Handles keyboard navigation between OTP input fields
     * 
     * Supported keys:
     * - Backspace: Move to previous field if current field is empty
     * - ArrowRight: Move to next field
     * - ArrowLeft: Move to previous field
     * 
     * @param {number} index - The index of the current input field (0-3)
     * @param {React.KeyboardEvent} e - The keyboard event
     */
    const handleKeyDown = (index, e) => {
        // Backspace on empty field moves to previous field
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            inputRefs.current[index - 1].focus();
        }

        // Arrow right moves to next field
        if (e.key === "ArrowRight" && index < 3) {
            inputRefs.current[index + 1].focus();
        }

        // Arrow left moves to previous field
        if (e.key === "ArrowLeft" && index > 0) {
            inputRefs.current[index - 1].focus();
        }
    }; 

    /**
     * Handles paste events for quick OTP entry
     * 
     * Features:
     * - Extracts only numeric digits from pasted content
     * - Fills all 4 OTP fields if 4 digits are pasted
     * - Focuses the last field after successful paste
     * - Ignores non-numeric characters
     * 
     * @param {React.ClipboardEvent} e - The paste event
     */
    const handlePaste = (e) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData("text");
        // Extract only digits and take first 4
        const digits = pastedData.replace(/\D/g, "").slice(0, 4); 
        
        // Only process if exactly 4 digits were pasted
        if (digits.length === 4) {
            const newOtp = digits.split("");
            setOtp(newOtp);
            // Focus last field after paste
            inputRefs.current[3].focus();
        }
    }; 

    /**
     * Handles OTP verification submission
     * 
     * Process:
     * 1. Validates all 4 digits are entered
     * 2. Sends OTP code and username to API for verification
     * 3. Stores reset token in sessionStorage on success
     * 4. Redirects to password reset page after 2 seconds
     * 5. Displays appropriate error messages for various failure scenarios
     * 
     * Error codes handled:
     * - Missing: OTP not found in system
     * - AlreadyUsed: OTP was already used for password reset
     * - Expired: OTP validity period has expired
     * 
     * @param {React.FormEvent} e - The form submit event
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Validate all digits are filled
        if(otp.some(digit => !digit)) {
            showNotification("Please enter all 4 digits", "error");
            return;
        }
        
        setLoading(true);
        
        try {
            // Combine array of digits into single string
            const otpCode = otp.join("");
            
            // Send OTP verification request to backend
            const response = await fetch("http://localhost:8000/api/user/verify-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    otpCode: otpCode,
                    username: username 
                }),
            });
            
            // Handle successful verification
            if (response.ok) {
                const data = await response.json();
                
                if (data.code === "Matches") {
                    // Store reset token if provided by API
                    if (data.resetToken) {
                        sessionStorage.setItem("resetToken", data.resetToken);
                        sessionStorage.setItem("resetUsername", username);
                    } else {
                        // Fallback if no token provided
                        sessionStorage.setItem("resetUsername", username);
                    }
                    
                    showNotification(data.msg || "OTP verified successfully! Redirecting...", "success");
                    
                    // Redirect to password reset page after 2 seconds
                    setTimeout(() => {
                        navigate("/reset-password");
                    }, 2000);
                } else {
                    showNotification(data.msg || "Failed to verify OTP. Please try again.", "error");
                }
            } else {
                // Handle verification errors
                const data = await response.json().catch(() => ({}));
                
                if (data.code === "Missing") {
                    showNotification(data.msg || "OTP not found. Try resending.", "error");
                } else if (data.code === "AlreadyUsed") {
                    showNotification(data.msg || "This OTP was already used.", "error");
                } else if (data.code === "Expired") {
                    showNotification(data.msg || "OTP expired. Please resend.", "error");
                } else {
                    // Generic error fallback
                    showNotification(data.msg || "Failed to verify OTP. Please try again.", "error");
                }
            }

        } catch (error) {
            // Handle network errors or fetch failures
            console.error("OTP verification error:", error);
            showNotification("Network error. Please check your connection and try again.", "error");
        } finally {
            // Reset loading state regardless of outcome
            setLoading(false);
        }
    }; 

    /**
     * Handles OTP resend request
     * 
     * Process:
     * 1. Requests new OTP from API using stored username
     * 2. Clears current OTP inputs on success
     * 3. Refocuses first input field for new OTP entry
     * 4. Displays success/error notifications
     * 
     * Users can resend OTP if they didn't receive the original code
     * or if the code has expired
     */
    const handleResendOTP = async () => {
        setResendLoading(true);
        
        try {
            // Request new OTP from backend
            const response = await fetch("http://localhost:8000/api/user/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: username
                }),
            });
            
            // Handle successful OTP resend
            if (response.ok) {
                const data = await response.json();
                
                if (data.code === "Sent") {
                    showNotification(data.msg || "New OTP sent to your email!", "success");
                    // Clear existing OTP inputs
                    setOtp(["", "", "", ""]);
                    // Focus first field for new OTP entry
                    inputRefs.current[0].focus();
                } else {
                    showNotification(data.msg || "Failed to resend OTP. Please try again.", "error");
                }
            } else {
                // Handle resend errors
                const data = await response.json().catch(() => ({}));
                
                if (data.code === "UserNotFound") {
                    showNotification(data.msg || "User not found. Please try again.", "error");
                } else {
                    showNotification(data.msg || "Failed to resend OTP. Please try again.", "error");
                }
            }
        } catch (error) {
            // Handle network errors or fetch failures
            console.error("Resend OTP error:", error);
            showNotification("Network error. Please check your connection and try again.", "error");
        } finally {
            // Reset loading state regardless of outcome
            setResendLoading(false);
        }
    }; 

    return (
        <div className="otp-container">
            <div className="otp-form-container">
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

                {/* Security shield icon for visual branding */}
                <div className="shield-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2L3 7V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V7L12 2ZM10 17L6 13L7.41 11.59L10 14.17L16.59 7.58L18 9L10 17Z" fill="white"/>
                    </svg>
                </div>
                
                {/* Page heading */}
                <h1 className="otp-title">
                    Verify Your Account
                </h1>
                <p className="otp-description">
                    We've sent a 4-digit verification code to your email. Please enter it below.
                </p>
                
                {/* OTP input form */}
                <div onSubmit={handleSubmit}>
                    {/* 4-digit OTP input fields with auto-navigation */}
                    <div className="otp-inputs">
                        {otp.map((digit, index) => (
                            <input
                                key={index}
                                ref={(el) => inputRefs.current[index] = el}
                                type="text"
                                inputMode="numeric"
                                pattern="\d*"
                                maxLength="1"
                                value={digit}
                                onChange={(e) => handleChange(index, e.target.value)}
                                onKeyDown={(e) => handleKeyDown(index, e)}
                                onPaste={handlePaste}
                                className="otp-input"
                                disabled={loading || resendLoading}
                            />
                        ))}
                    </div>
                    
                    {/* Verify button - disabled during loading operations */}
                    <button 
                        type="button"
                        onClick={handleSubmit}
                        disabled={loading || resendLoading}
                        className={`verify-button ${loading ? 'loading' : ''}`}
                    >
                        {loading ? "Verifying..." : "Verify Account"}
                    </button>
                </div>
                
                {/* Resend OTP section */}
                <div className="resend-section">
                    Didn't receive the code?{" "}
                    <button
                        onClick={handleResendOTP}
                        disabled={resendLoading || loading}
                        className={`resend-button ${resendLoading ? 'loading' : ''}`}
                    >
                        {resendLoading ? "Sending..." : "Resend OTP"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default OTP;