import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const isTokenVersionCurrent = (tokenVersion, currentVersion) =>
  (tokenVersion || 0) === (currentVersion || 0);

const verifyUser = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // 1. Header መኖሩን እና በ Bearer መጀመሩን ማረጋገጥ
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res
        .status(401)
        .json({ success: false, error: "Token Not Provided" });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, error: "Token Not Valid" });
    }

    // 2. Token መፈተሽ
    const decoded = jwt.verify(token, process.env.JWT_KEY);

    // 3. ተጠቃሚውን ከ Database መፈለግ
    const user = await User.findById(decoded._id).select("-password +authTokenVersion");
    if (!user) {
      return res
        .status(404)
        .json({ success: false, error: "User Not Found" });
    }

    if (!isTokenVersionCurrent(decoded.tokenVersion, user.authTokenVersion)) {
      return res.status(401).json({ success: false, error: "Invalid or expired token" });
    }

    if (user.status !== "ACTIVE" && user.status !== "Active") {
      return res.status(403).json({ success: false, error: "Your account is not active." });
    }

    if (!user.role) {
      return res.status(403).json({ success: false, error: "No role assigned to your account." });
    }

    req.user = user;
    next();
  } catch (error) {
    const message = error?.name === "JsonWebTokenError" || error?.name === "TokenExpiredError"
      ? "Invalid or expired token"
      : error.message;

    console.error("Auth Middleware Error:", message);
    return res.status(401).json({ success: false, error: message });
  }
};

export default verifyUser;