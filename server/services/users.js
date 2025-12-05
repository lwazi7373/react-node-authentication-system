const connectDB = require("../db/connect"); //my SQL connection

/**
 * Service to register a user to the database
 * @param {*} username
 * @param {*} email
 * @param {*} userPassword
 * @returns The id of the user that has just been created/Registered
 */
const createUser = async (username, email, userPassword) => {
  try {
    const [user] = await connectDB.execute(
      "INSERT INTO Users (username,email,userPassword) VALUES(?,?,?)",
      [username, email, userPassword]
    );
    return user.insertId;
  } catch (error) {
    console.error("Failed to create user:", error);
    throw error; //Re-throw the error for the controller to handle
  }
};

/**
 * Service used to login a user to the site/app
 * Note I did not use the password here, rather I returned it in user object, for validation on the controller
 * @param {*} username
 * @returns The entire user object, with all their details
 */
const getUser = async (username) => {
  try {
    const [[user]] = await connectDB.execute(
      "SELECT * FROM Users WHERE username = ?",
      [username]
    );
    return user;
  } catch (error) {
    console.error("Failed to fetch user:", error);
    throw error; //Re-throw the error for the controller to handle
  }
};

/**
 * Service to retrieve an existing user by their id
 * @param {*} userId
 * @returns the entire user object
 */
const getUserById = async (userId) => {
  try {
    const [[user]] = await connectDB.execute(
      "SELECT * FROM Users WHERE userId = ?",
      [userId]
    );
    return user;
  } catch (error) {
    console.error("Failed to fetch user:", error);
    throw error; // Re-throw the error for the controller to handle
  }
};

/**
 * Service to add the OTP to the database, that has been sent to the user
 * @param {*} userId
 * @param {*} otpCode
 * @param {*} expiresAt
 * @param {*} createdAt
 * @param {*} used
 * @returns the Id of the just added OTP code
 */
const addToUsersOTP = async (userId, otpCode, expiresAt, createdAt, used) => {
  try {
    const [result] = await connectDB.execute(
      "INSERT INTO user_otps (userId,otpCode,expiresAt,createdAt,used) VALUES(?,?,?,?,?)",
      [userId, otpCode, expiresAt, createdAt, used]
    );
    return result.insertId;
  } catch (error) {
    console.error("Failed to insert otp:", error);
    throw error; // Re-throw the error for the controller to handle
  }
};

/**
 * Service that retrieves a matching otp that has been added to the database previously.
 * @param {*} username
 * @param {*} otpCode
 * @returns The entire, most recent matching OTP object
 */
const getOTP = async (username, otpCode) => {
  try {
    const [[result]] = await connectDB.execute(
      `
      SELECT u.userId, o.* 
      FROM user_otps o
      JOIN Users u ON u.userId = o.userId
      WHERE u.username = ? AND o.otpCode = ?
      ORDER BY o.createdAt DESC
      LIMIT 1
      `,
      [username, otpCode]
    );
    return result; //may be undefined if not found
  } catch (error) {
    console.error("Failed to get otp by username & code:", error);
    throw error;
  }
};

/**
 * Service to update a successfully verified otp as used
 * @param {*} otpId
 * @returns integer number, that is affectedRows, if successful > 0, if not = 0
 */
const updateOTPFlag = async (otpId) => {
  try {
    const [result] = await connectDB.execute(
      "UPDATE user_otps SET used = 1 WHERE otpId = ?",
      [otpId]
    );
    return result.affectedRows;
  } catch (error) {
    console.error("Failed to mark OTP as used:", error);
    throw error;
  }
};

/**
 * Service to update used otps as unused
 * @param {*} userId
 * @returns integer number, that is affectedRows, if successful > 0, if not = 0
 */
const invalidateAllUserOTPs = async (userId) => {
  try {
    const [result] = await connectDB.execute(
      `
            UPDATE user_otps SET used = 1 
            WHERE userId = ? AND used = 0
        `,
      [userId]
    );
    return result.affectedRows;
  } catch (error) {
    console.error("Failed to invalidate user OTPs:", error);
    throw error;
  }
};

/**
 * Service to delete all expired otps
 * @returns integer number, that is affectedRows, if successful > 0, if not = 0
 */
const cleanupExpiredOTPs = async () => {
  try {
    const [result] = await connectDB.execute(`
            DELETE FROM user_otps 
            WHERE expiresAt < NOW()
        `);
    return result.affectedRows;
  } catch (error) {
    console.error("Failed to cleanup expired OTPs:", error);
    throw error;
  }
};

/**
 * Service to reset the users password, using their id
 * @param {*} userId
 * @param {*} hashedPassword
 * @returns integer number, that is affectedRows, if successful > 0, if not = 0
 */
const resetUserPasswordById = async (userId, hashedPassword) => {
  const [result] = await connectDB.execute(
    "UPDATE Users SET userPassword = ? WHERE userId = ?",
    [hashedPassword, userId]
  );
  return result.affectedRows;
};

/**
 * Service to add a blacklisted token, so that it is not usable
 * @param {*} userId
 * @param {*} token
 * @param {*} expiresAt
 * @returns the id of the token
 */
const addTokenToBlacklist = async (userId, token, expiresAt) => {
  try {
    const [result] = await connectDB.execute(
      "INSERT INTO token_blacklist (userId, token, expiresAt) VALUES (?, ?, ?)",
      [userId, token, expiresAt]
    );
    return result.insertId;
  } catch (err) {
    console.error("Failed to blacklist token", err);
    throw err;
  }
};

/**
 * Service to check whether a given token (usually a JWT or session token) is in a blacklist table in the database
 * @param {*} token
 * @returns boolean true or false
 * Note: row will be undefined if no token is found → !!row converts it to false.
 * If a row is found → !!row converts it to true
 */
const isTokenBlacklisted = async (token) => {
  try {
    const [[row]] = await connectDB.execute(
      "SELECT id FROM token_blacklist WHERE token = ? LIMIT 1",
      [token]
    );
    return !!row;
  } catch (err) {
    console.error("Failed to check token blacklist", err);
    throw err;
  }
};

//Export all the controllers in this file
module.exports = {
  createUser,
  getUser,
  getUserById,
  addToUsersOTP,
  getOTP,
  updateOTPFlag,
  invalidateAllUserOTPs,
  cleanupExpiredOTPs,
  resetUserPasswordById,
  addTokenToBlacklist,
  isTokenBlacklisted,
};
