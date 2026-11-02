import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.js";
import examRoutes from "./routes/exams.js";
import adminRoutes from "./routes/admin.js";
import adminExamRoutes from "./routes/adminExams.js";
// FEATURE 6 + FEATURE 9: serve uploaded identity photos and violation snapshots
import { ensureUploadDirs, UPLOAD_ROOT, uploadErrorHandler } from "./utils/uploads.js";
import path from "path";

const app = express();
const PORT = process.env.PORT || 5000;
ensureUploadDirs();

// 1. Security Headers via Helmet
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginEmbedderPolicy: false,
  })
);

// 2. CORS Configuration
app.use(
  cors({
    origin: true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// 3. JSON body parsing with payload size limits
app.use(express.json({ limit: "2mb" }));

// 4. Rate Limiting Protection
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // 50 auth attempts per IP per 15m
  message: { error: "Too many requests from this IP. Please try again after 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth/otp", authLimiter);
app.use("/api/auth/forgot-password", authLimiter);
app.use("/api/auth/reset-password", authLimiter);
app.use("/api/", generalLimiter);

// 5. Request Logging in development
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// 6. Mount API Routes
app.use("/api/auth", authRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/admin", adminRoutes);
// FEATURE 3: exam/question builder routes share the /api/admin prefix
app.use("/api/admin", adminExamRoutes);
// FEATURE 6 + FEATURE 9: public file URLs stored in photoUrl / mediaUrl
app.use("/uploads", express.static(path.resolve(UPLOAD_ROOT)));
app.use(uploadErrorHandler);

// Health Check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "ProctorAI Secure Backend Server",
    database: "Neon PostgreSQL",
    security: {
      helmet: true,
      rateLimiting: true,
      jwtAuth: true,
      bcrypt: true,
      superAdminGuarded: true,
    },
  });
});

// 404 handler for unknown API routes
app.use("/api/*", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found" });
});

app.listen(PORT, () => {
  console.log(`🛡️ ProctorAI Secure Backend running on http://localhost:${PORT}`);
  const mailFrom = process.env.SMTP_FROM || process.env.SMTP_USER || "not configured";
  console.log(`[mail] password reset and verification mail will be sent as ${mailFrom}`);
});
