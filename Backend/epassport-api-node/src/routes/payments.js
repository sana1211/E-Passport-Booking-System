import { Router } from "express";
import Payment from "../models/Payment.js";

const r = Router();

r.post("/", async (req, res) => {
  try {
    const pay = await Payment.create(req.body);
    res.status(201).json(pay);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

r.get("/", async (req, res) => {
  const q = {};
  if (req.query.applicationId) q.applicationId = req.query.applicationId;
  const items = await Payment.find(q).sort({ createdAt: -1 });
  res.json(items);
});

export default r;
