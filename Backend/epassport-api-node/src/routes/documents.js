import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import Document from "../models/Document.js";
import Application from "../models/Application.js";
import { requireAuth } from "../middleware/auth.js";
import { v4 as uuid } from "uuid";

const r = Router();
r.use(requireAuth);


const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, uuid() + "-" + file.originalname),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } }); 


r.post("/upload/:applicationId", upload.single("file"), async (req, res) => {
  const app = await Application.findOne({ _id: req.params.applicationId, userId: req.userId });
  if (!app) return res.status(404).json({ error: "Application not found" });

  const doc = await Document.create({
    applicationId: app._id,
    kind: req.body.kind,
    fileKey: `/uploads/${req.file.filename}`,
    fileName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
  });

  res.status(201).json(doc);
});

export default r;
