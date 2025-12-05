const userService = require("../services/users");
const bcrypt = require("bcrypt"); //encrypt passwords
const jwt = require("jsonwebtoken"); //create tokens
const nodemailer = require("nodemailer"); //send emails

/**
 * Hashes the provided user password and registers them with the hashed password
 * @param {*} req
 * @param {*} res
 * @returns "Success" code with corresponding message, if failure then "Unsuccessful" code
 */
const register = async (req, res) => {
  try {
    const { username, email, userPassword } = req.body;
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(userPassword, salt);
    const newUserId = await userService.createUser(
      username,
      email,
      hashedPassword
    );
    if (newUserId != null) {
      await userService.getUserById(newUserId);
      res
        .status(200)
        .json({ code: "Success", msg: "Successfully registered User" });
    } else {
      res.status(404).json({
        code: "Unsuccessful",
        msg: "Failed to find User after attempted registration",
      });
    }
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      res.status(401).json({
        code: "Duplicate",
        msg: "User with identical Username or Password already exists",
      });
    } else {
      res.status(500).json({ error });
    }
  }
};

/**
 * Verifies user credentials, if successful creates an authToken for the user and logs them in
 * authToken expires after 1 day, that is 24 hours
 * @param {*} req
 * @param {*} res
 * @returns "Successful" code + authToken and user object, if failure then "InvalidUser" or "InvalidPassword" code
 */
const login = async (req, res) => {
  try {
    const { username, userPassword } = req.body;
    const user = await userService.getUser(username);
    if (user != null) {
      const isPasswordValid = await bcrypt.compare(
        userPassword,
        user.userPassword
      );
      if (isPasswordValid) {
        const payload = {
          userId: user.userId,
          username: user.username,
        };
        const secret = process.env.JWT_SECRET;
        const authToken = jwt.sign(payload, secret, { expiresIn: "1d" });
        res.status(200).json({
          code: "Successful",
          authToken,
          user: {
            userId: user.userId,
            username: user.username,
            email: user.email,
          },
        });
      } else {
        res
          .status(401)
          .json({ code: "InvalidPassword", msg: "Password is Invalid" });
      }
    } else {
      res
        .status(404)
        .json({ code: "InvalidUser", msg: "Could not find Specified User" });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * Logs the user out of the site/app and adds blaclists the users authToken
 * @param {*} req
 * @param {*} res
 * @returns success messages
 */
const logout = async (req, res) => {
  try {
    //Get the JWT from the Authorization header
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }

    //Decode token to get expiry and userId
    const decoded = jwt.decode(token);
    if (!decoded || !decoded.exp) {
      return res.status(400).json({ message: "Invalid token" });
    }

    const expiresAt = new Date(decoded.exp * 1000); //convert exp (seconds) to ms
    const userId = decoded.userId; //userId in JWT payload assumed
    // Store token in blacklist
    await userService.addTokenToBlacklist(userId, token, expiresAt);

    return res.status(200).json({ message: "Logged out successfully" });
  } catch (err) {
    console.error("Logout error:", err);
    return res.status(500).json({ message: "Server error during logout" });
  }
};

/**
 * Gets the user, using authentication middleware
 * Protected routes that require the user for whatever reason will use this controller
 * @param {*} req
 * @param {*} res
 * @returns "success" code, if found, if not "NoUser" and/or "NotFound" codes
 */
const me = async (req, res) => {
  try {
    //authenticateToken middleware should have set req.user
    const { userId } = req.user || {};
    if (!userId)
      return res.status(401).json({ code: "NoUser", msg: "Not authenticated" });

    const user = await userService.getUserById(userId);
    if (!user)
      return res.status(404).json({ code: "NotFound", msg: "User not found" });

    //sanitize user object
    delete user.userPassword;
    res.status(200).json({ code: "Success", user });
  } catch (err) {
    console.error("me error:", err);
    res.status(500).json({ code: "ServerError", error: err.message });
  }
};

/**
 * Sets up Transporter, to alow for sending emails to users
 * Targets your email and app password from your .env file
 * @returns a nodemailer Transporter object
 */
const createTransporter = () => {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

/**
 * Generates a random 4 digit number
 * @returns the 4 digit integer
 */
const generateOTP = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

/**
 * Uses the generated OTP and the nodemailer Transporter object, to send the OTP to the user
 * Also adds the OTP to the database, for verification later
 * @param {*} req
 * @param {*} res
 * @returns "Sent" code if successful and if not "NotSent" code
 */
const sendOTP = async (req, res) => {
  try {
    const { username } = req.body;
    const user = await userService.getUser(username);

    if (!user) {
      return res.status(404).json({
        code: "UserNotFound",
        msg: "Could not find the User to Send OTP to",
      });
    }

    const otpCode = generateOTP();
    const otpData = {
      userId: user.userId,
      otpCode,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      createdAt: new Date(),
      used: false,
    };

    const otpId = await userService.addToUsersOTP(
      otpData.userId,
      otpData.otpCode,
      otpData.expiresAt,
      otpData.createdAt,
      otpData.used
    );

    if (!otpId) {
      return res
        .status(500)
        .json({ code: "NotAdded", msg: "Unable to store OTP" });
    }
    const transporter = createTransporter();
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: "Password Reset OTP",
      html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #333;">Password Reset Request</h2>
                    <p>Hello <strong>${username}</strong>,</p>
                    <p>You requested to reset your password. Please use the following OTP to verify your identity:</p>
                    <div style="background-color: #f5f5f5; padding: 20px; text-align: center; border-radius: 5px; margin: 20px 0;">
                        <h1 style="color: #007bff; font-size: 36px; margin: 0; letter-spacing: 5px;">${otpCode}</h1>
                    </div>
                    <p><strong>This OTP will expire in 10 minutes.</strong></p>
                    <p>If you didn't request this password reset, please ignore this email.</p>
                    <hr>
                    <p style="color: #666; font-size: 12px;">This is an automated message, please do not reply.</p>
                </div>
            `,
    };
    try {
      await transporter.sendMail(mailOptions);
      return res.status(200).json({
        code: "Sent",
        msg: "Successfully sent the OTP to user's email",
      });
    } catch (mailErr) {
      console.error("Failed to send OTP email:", mailErr);
      return res.status(500).json({
        code: "NotSent",
        msg: "Unable to send the OTP to user's email",
        error: mailErr.message,
      });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: error.message });
  }
};

/**
 * Compares the OTP just sent by the user to the one that was gennerated, sent and added to the database
 * @param {*} req
 * @param {*} res
 * @returns a resetToken if the OTPs match, otherwise
 * "Missing" code if the OTP to match is not found, "AlreadyUsed" code if it is marked as used,
 * "Expired" code if the active time has passed
 */
const verifyOTP = async (req, res) => {
  try {
    const { otpCode, username } = req.body;
    const otpRecord = await userService.getOTP(username, otpCode);
    if (!otpRecord) {
      return res.status(404).json({
        code: "Missing",
        msg: "Could not find provided OTP to compare",
      });
    }
    if (otpRecord.used) {
      return res
        .status(400)
        .json({ code: "AlreadyUsed", msg: "OTP has already been used" });
    }
    const currentTime = new Date();
    const expirationTime = new Date(otpRecord.expiresAt);
    if (currentTime > expirationTime) {
      return res
        .status(400)
        .json({ code: "Expired", msg: "The OTP's duration has expired" });
    }
    const isUpdated = await userService.updateOTPFlag(otpRecord.otpId);
    if (!isUpdated) {
      res.status(400).json({
        code: "UpdateFailed",
        msg: "Could not update the OTP to used",
      });
    }
    //ISSUE RESET TOKEN (short-lived)
    const payload = { userId: otpRecord.userId, purpose: "reset" };
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error("JWT_SECRET not set");
      return res
        .status(500)
        .json({ code: "ServerError", msg: "JWT secret not configured" });
    }
    const resetToken = jwt.sign(payload, secret, { expiresIn: "15m" });
    return res.status(200).json({
      code: "Matches",
      msg: "OTP verified successfully",
      resetToken,
    });
  } catch (error) {
    res.status(500).json({ code: "ServerError", error: error.message });
  }
};

/**
 * Replaces the exisitng password of the user with the new Password provided, and invalidates the users OTPs
 * @param {*} req
 * @param {*} res
 * @returns "sucesss" code
 */
const resetPassword = async (req, res) => {
  try {
    const { newPassword } = req.body;
    const resetUserId = req.resetUserId; //From verifyResetToken middleware
    const user = await userService.getUserById(resetUserId);
    if (!user) {
      return res.status(404).json({ code: "UserNotFound" });
    }
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(newPassword, salt);
    const result = await userService.resetUserPasswordById(
      resetUserId,
      hashedPassword
    );
    if (result > 0) {
      await userService.invalidateAllUserOTPs(user.userId);
      res
        .status(200)
        .json({ code: "Success", msg: "Password reset successfully" });
    } else {
      res.status(400).json({ code: "Failed", msg: "Failed to reset password" });
    }
  } catch (error) {
    res.status(500).json({ error: error.message, code: "ServerError" });
  }
};

//Export all the controllers in this file
module.exports = {
  register,
  login,
  logout,
  sendOTP,
  verifyOTP,
  resetPassword,
  me,
};
