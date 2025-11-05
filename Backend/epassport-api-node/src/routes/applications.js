import { Router } from "express";
import Application from "../models/Application.js";
import { requireAuth } from "../middleware/requireAuth.js";
import crypto from "node:crypto";

const router = Router();


router.post("/", requireAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const ref = crypto.randomUUID();
    const app = await Application.create({
      user: req.userId,
      ref,
      ...body,
      status: "submitted",
    });
    res.status(201).json({ ok:true, id: app._id, ref });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});


router.get("/", requireAuth, async (req, res) => {
  const list = await Application.find({ user: req.userId }).sort("-createdAt");
  res.json(list);
});

export default router;
