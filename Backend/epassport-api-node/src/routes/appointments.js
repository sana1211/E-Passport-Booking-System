import { Router } from "express";
import Appointment from "../models/Appointment.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();

router.post("/", requireAuth, async (req, res) => {
  try {
    const appt = await Appointment.create({
      user: req.userId,
      ...req.body, 
    });
    res.status(201).json({ ok:true, id: appt._id });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

router.get("/", requireAuth, async (req, res) => {
  const list = await Appointment.find({ user: req.userId }).sort("-createdAt");
  res.json(list);
});

export default router;
