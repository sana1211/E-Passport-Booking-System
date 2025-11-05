import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requestOtp, verifyOtpController } from "../controllers/otp.controller.js";

const router = Router();

const otpLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 min
  max: 30,
  standardHeaders: true,
  legacyHeaders: false
});

router.post("/request", otpLimiter, requestOtp);
router.post("/verify", otpLimiter, verifyOtpController);

export default router;
