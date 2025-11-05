// Backend/src/routes/users.js
import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import User from "../models/User.js";
import { requireAuth } from "../middleware/requireAuth.js";

const r = Router();


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, "..", "..", "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "");
    const name = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
    cb(null, name);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, 
});


r.get("/me", requireAuth, async (req, res) => {
  const u = await User.findById(req.user.id).lean();
  if (!u) return res.status(404).json({ error: "User not found" });
  res.json({
    email: u.email,
    phone: u.phone || "",
    username: u.username || "",
    address: u.address || "",
    avatarUrl: u.avatarUrl || "", 
    fullName: u.fullName || u.name || "",
  });
});


r.put("/me", requireAuth, async (req, res) => {
  const { email, phone, username, address } = req.body || {};
  const u = await User.findByIdAndUpdate(
    req.user.id,
    { email, phone, username, address },
    { new: true }
  ).lean();
  res.json({
    email: u.email,
    phone: u.phone || "",
    username: u.username || "",
    address: u.address || "",
    avatarUrl: u.avatarUrl || "",
    fullName: u.fullName || u.name || "",
  });
});


r.post("/me/avatar", requireAuth, upload.single("avatar"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const avatarUrl = `/uploads/${req.file.filename}`;
  await User.findByIdAndUpdate(req.user.id, { avatarUrl });
  res.json({ avatarUrl });
});

export default r;
