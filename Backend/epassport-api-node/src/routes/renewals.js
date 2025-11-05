import { Router } from "express";
import Renewal from "../models/Renewal.js";
import requireAuth from "../middleware/requireAuth.js";
import crypto from "node:crypto";

const router = Router();

router.post("/", requireAuth, async (req, res) => {
  try {
    const ref = crypto.randomUUID();
    const ren = await Renewal.create({
      user: req.userId,
      ref,
      ...req.body,  // {email, fullName, oldPassportNo, reason, deliveryMode, appointment, docs...}
      status: "submitted",
    });
    res.status(201).json({ ok:true, id: ren._id, ref });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

router.get("/", requireAuth, async (req, res) => {
  const list = await Renewal.find({ user: req.userId }).sort("-createdAt");
  res.json(list);
});

export default router;
