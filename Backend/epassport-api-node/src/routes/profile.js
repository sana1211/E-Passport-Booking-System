// Backend/epassport-api-node/src/routes/profile.js
import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";

// If you have auth middleware, import and use it here
// import { requireAuth } from "../middleware/auth.js";

const router = Router();

/* ---------------------- ensure upload folder ---------------------- */
const UP = path.join(process.cwd(), "uploads", "profile");
fs.mkdirSync(UP, { recursive: true });

/* -------------------------- multer setup -------------------------- */
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UP),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || ".jpg");
    // use authenticated user id if available; else fallback to anon
    const userId = (req.user?.id || req.user?._id || "anon");
    cb(null, `${userId}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 }, // 3MB
  fileFilter: (_req, file, cb) => {
    if (/^image\/(png|jpe?g|webp)$/i.test(file.mimetype)) return cb(null, true);
    cb(new Error("Invalid file type"));
  },
});

/* ===================================================================
   PUT /api/profile/update
   Accepts multipart/form-data:
     - avatar  (file)  -> saved to /uploads/profile and returned as avatarUrl
     - username, email, phone, address (text fields)
   Responds with: { user: { username, email, phone, address, avatarUrl } }
   =================================================================== */
// If you have auth, add it: router.put("/update", requireAuth, upload.single("avatar"), handler)
router.put("/update", upload.single("avatar"), async (req, res) => {
  try {
    const { username, email, phone, address } = req.body;

    // build avatar public URL if a file was uploaded
    const avatarUrl = req.file
      ? `/uploads/profile/${req.file.filename}`
      : undefined;

    // TODO: Persist to your DB (example):
    // const userId = req.user.id;
    // const user = await User.findByIdAndUpdate(
    //   userId,
    //   {
    //     ...(username ? { username } : {}),
    //     ...(email ? { email } : {}),
    //     ...(phone ? { phone } : {}),
    //     ...(address ? { address } : {}),
    //     ...(avatarUrl ? { avatarUrl } : {}),
    //   },
    //   { new: true }
    // );

    // For now, echo back what we would save
    const user = {
      username: username ?? null,
      email: email ?? null,
      phone: phone ?? null,
      address: address ?? null,
      ...(avatarUrl ? { avatarUrl } : {}),
    };

    return res.json({ user });
  } catch (e) {
    console.error("[profile.update] error:", e);
    const msg = e?.message || "Profile update failed";
    return res.status(500).json({ error: msg });
  }
});

/* -------------------------------------------------------------------
   (Optional) Legacy endpoint compatibility:
   POST /api/profile/picture  (field: photo) -> { ok, url }
   ------------------------------------------------------------------- */
router.post("/picture", upload.single("photo"), async (req, res) => {
  try {
    const fileUrl = `/uploads/profile/${req.file.filename}`;
    return res.json({ ok: true, url: fileUrl });
  } catch (e) {
    console.error("[profile.picture] error:", e);
    return res.status(500).json({ error: "Upload failed" });
  }
});

export default router;
