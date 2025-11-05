// Backend/epassport-api-node/src/server.js
import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { connectDB } from "./config/db.js";

// Route modules
import auth from "./routes/auth.js";
import users from "./routes/users.js";
import applications from "./routes/applications.js";
import appointments from "./routes/appointments.js";
import renewals from "./routes/renewals.js";
import payments from "./routes/payments.js";
import otpRoutes from "./routes/otp.routes.js";
import otpDebugRoutes from "./routes/otp.debug.routes.js";
import profileRouter from "./routes/profile.js";

// ESM dirname shim
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


dotenv.config({ path: path.resolve(__dirname, "../.env") });

const app = express();

app.set("trust proxy", true);

const DEV_ORIGINS = new Set([
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
]);
const PROD_ORIGIN = process.env.CORS_ORIGIN?.trim(); 

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true); 
      if (DEV_ORIGINS.has(origin) || (PROD_ORIGIN && origin === PROD_ORIGIN)) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
  })
);


app.options("*", cors());

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));


const uploadsDir = path.join(__dirname, "..", "uploads");
try {
  fs.mkdirSync(uploadsDir, { recursive: true });
} catch { /* ignore */ }
app.use("/uploads", express.static(uploadsDir));


app.get("/api/health", (_req, res) => {
  res.json({ ok: true, env: process.env.NODE_ENV || "development" });
});

app.use("/api/auth", auth);
app.use("/api/users", users);
app.use("/api/applications", applications);
app.use("/api/appointments", appointments);
app.use("/api/renewals", renewals);
app.use("/api/payments", payments);


app.use("/api/otp", otpRoutes);

app.use("/api/otp/debug", otpDebugRoutes);


app.use("/api/profile", profileRouter);


app.use((req, res, next) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ error: "API route not found" });
  }
  next();
});


app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  if (err?.name === "ValidationError") {
    return res.status(400).json({ error: err.message });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ error: "Duplicate key" });
  }

  if (err?.message === "Invalid file type") {
    return res.status(400).json({ error: "Invalid file type" });
  }
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "File too large" });
  }
  res.status(500).json({ error: "Internal Server Error" });
});


const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/epassport";

let server;
connectDB(MONGO_URI)
  .then(() => {
    server = app.listen(PORT, () => {
      console.log(`🚀 API running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ Failed to connect DB:", err?.message || err);
    process.exit(1);
  });


function shutdown() {
  if (!server) return process.exit(0);
  console.log("⏳ Shutting down server…");
  server.close(() => {
    console.log("✅ Server closed.");
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 2000).unref(); 
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

export default app;
