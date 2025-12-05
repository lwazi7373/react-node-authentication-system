// It checks token signature, expiry, and purpose === 'reset'
const jwt = require('jsonwebtoken');

const verifyResetToken = (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'] || req.headers['Authorization'];
    if (!authHeader) return res.status(401).json({ code: "NoToken", message: "No token provided" });
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;
    const secret = process.env.JWT_SECRET;
    if (!secret) return res.status(500).json({ code: "ServerError", message: "JWT secret not configured" });
    jwt.verify(token, secret, (err, decoded) => {
      if (err) {
        console.error("JWT verify error:", err);
        return res.status(401).json({ code: "InvalidToken", message: "Token invalid or expired" });
      }
      // check purpose
      if (!decoded || decoded.purpose !== 'reset' || !decoded.userId) {
        return res.status(401).json({ code: "InvalidToken", message: "Token purpose invalid" });
      }
      // attach userId to req for resetPassword controller
      req.resetUserId = decoded.userId;
      next();
    });
  } catch (error) {
    console.error("verifyResetToken middleware error:", error);
    return res.status(500).json({ code: "ServerError", message: error.message });
  }
};

module.exports = verifyResetToken;
