// Backend/epassport-api-node/src/middleware/requireAuth.js
import jwt from "jsonwebtoken";
import User from "../models/User.js";

/**
 * 🔒 requireAuth Middleware
 * -------------------------
 * - Verifies a valid Bearer JWT in the "Authorization" header.
 * - Decodes token using process.env.JWT_SECRET.
 * - Ensures the user still exists in the database.
 * - Attaches `{ id, email }` to `req.user` for downstream routes.
 *
 * Expected Header:
 *   Authorization: Bearer <token>
 */
export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";

    // ✅ Validate header
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ ok: false, error: "Unauthorized: Missing Bearer token" });
    }

    const token = authHeader.slice(7).trim();

    // ✅ Verify JWT
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET || "your_secret_here");
    } catch (err) {
      return res.status(401).json({ ok: false, error: "Unauthorized: Invalid token" });
    }

    // ✅ Check that user still exists
    const user = await User.findById(payload.id).select("_id email");
    if (!user) {
      return res.status(401).json({ ok: false, error: "Unauthorized: User not found" });
    }

    // ✅ Attach minimal info to request for downstream routes
    req.user = {
      id: user._id.toString(),
      email: user.email,
    };

    // ✅ Continue to next handler
    next();
  } catch (err) {
    console.error("❌ requireAuth middleware error:", err);
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }
}

/**
 * Export both named + default to support both import styles:
 *   import requireAuth from "../middleware/requireAuth.js"
 *   OR
 *   import { requireAuth } from "../middleware/requireAuth.js"
 */
export default requireAuth;
