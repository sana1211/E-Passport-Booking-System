import { Router } from "express";
import Application from "../models/Application.js";

const r = Router();

r.get("/:ref", async (req, res) => {
  const app = await Application.findOne({ ref: req.params.ref });
  if (!app) return res.status(404).json({ error: "Not found" });
  res.json({
    ref: app.ref,
    status: app.status,
    apptDate: app.apptDate,
    apptTime: app.apptTime,
    submittedAt: app.createdAt,
    updatedAt: app.updatedAt,
  });
});

export default r;
