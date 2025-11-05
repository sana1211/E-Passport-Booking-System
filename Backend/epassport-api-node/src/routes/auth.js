// Backend/epassport-api-node/src/routes/auth.js
import { Router } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const r = Router();

/* ---------------------- helpers ---------------------- */
function assertJwtSecret() {
  if (!process.env.JWT_SECRET || String(process.env.JWT_SECRET).trim() === "") {
    const e = new Error("Server misconfiguration: JWT_SECRET is not set");
    e.status = 500;
    throw e;
  }
}

function signToken(payload, expiresIn = process.env.JWT_EXPIRES_IN || "1d") {
  assertJwtSecret();
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
}

/* ---------------------- /register -------------------- */
r.post("/register", async (req, res) => {
  try {
    const {
      surname, firstName, middleName, lastName,
      nic, dob, address, city, postalCode,
      email, password
    } = req.body || {};

    if (!email)    return res.status(400).json({ error: "Email is required" });
    if (!password) return res.status(400).json({ error: "Password is required" });
    if (String(password).length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const normEmail = String(email).trim().toLowerCase();

    // Duplicate check
    const exists = await User.findOne({ email: normEmail });
    if (exists) return res.status(409).json({ error: "User already exists" });

    // Create (password hashing should be handled in User model pre-save hook)
    const user = await User.create({
      surname,
      firstName,
      middleName,
      lastName,
      nic,
      dob,
      address,
      city,
      postalCode,
      email: normEmail,
      password,
    });

    // Keep your previous response (no UI change):
    return res.status(201).json({
      id: user._id,
      email: user.email,
      fullName: user.fullName,
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: "Email already registered" });
    }
    return res.status(err.status || 400).json({ error: err.message || "Registration failed" });
  }
});

/* ------------------------ /login --------------------- */
r.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const normEmail = String(email).trim().toLowerCase();

    const user = await User.findOne({ email: normEmail });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = signToken({ id: user._id });

    return res.json({
      token,
      user: { id: user._id, fullName: user.fullName, email: user.email },
    });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || "Login failed" });
  }
});

export default r;
