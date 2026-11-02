import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../prisma.js";
import { authenticateToken, AuthenticatedRequest, AuthUser } from "../middleware/auth.js";
import { validateEmail, validatePassword } from "../utils/security.js";
import { maskEmail, maskPhone, normalizePhone, type OtpChannel } from "../utils/otp.js";
import { issueOtp, OtpError, verifyOtp } from "../utils/otpStore.js";
import { sendPasswordResetEmail } from "../utils/otpDelivery.js";
import { createResetToken, hashResetToken, isResetExpired, RESET_TTL_MS } from "../utils/passwordReset.js";
// FEATURE 9: identity photo upload
import { upload, publicUploadUrl } from "../utils/uploads.js";

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || "proctor_ai_secure_jwt_secret_key_2026_x99";

const publicUser = (user: {
  id: string;
  email: string;
  name: string;
  role: string;
  isVerified: boolean;
  phoneVerified: boolean;
  photoUrl: string | null;
  phone?: string | null;
}) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role as "student" | "admin",
  isVerified: user.isVerified,
  phoneVerified: user.phoneVerified,
  phone: user.phone ?? null,
  photoUrl: user.photoUrl,
});

const signToken = (user: { id: string; email: string; name: string; role: string }) => {
  const authUser: AuthUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as "student" | "admin",
  };
  return jwt.sign(authUser, JWT_SECRET, { expiresIn: "7d" });
};

const accountIsVerified = (user: { role: string; isVerified: boolean; phone: string | null; phoneVerified: boolean }) => {
  return user.isVerified;
};

const extractNameFromEmail = (email: string): string => {
  const localPart = email.split("@")[0];
  const name = localPart.charAt(0).toUpperCase() + localPart.slice(1).toLowerCase();
  return name.replace(/[._-]/g, " ").split(" ")[0];
};

// 1. Direct Student Registration with Strict Password Policy & Email Validation
router.post("/register", async (req, res): Promise<void> => {
  try {
    const { email, password, name, phone, role = "student" } = req.body;

    // Strict Super Admin Rule: Exactly 1 Super Admin allowed in the system
    if (role === "admin" || role === "super_admin") {
      res.status(403).json({
        error: "Super Admin registration is restricted. Only 1 Super Admin is permitted in ProctorAI.",
      });
      return;
    }

    // Validate Email Format
    if (!validateEmail(email)) {
      res.status(400).json({ error: "Please enter a valid email address" });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedPhone = normalizePhone(String(phone || ""));
    if (!normalizedPhone) {
      res.status(400).json({ error: "Enter a valid mobile number. A 10-digit Indian number is saved as +91." });
      return;
    }

    // Validate Password against criteria: 8+ chars, uppercase, lowercase, number, special char
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      res.status(400).json({
        error: "Password does not meet security requirements",
        details: passwordValidation.errors,
      });
      return;
    }

    // Check existing user
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      res.status(409).json({ error: "An account with this email already exists. Please sign in instead." });
      return;
    }

    const phoneTaken = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
    if (phoneTaken) {
      res.status(409).json({ error: "This mobile number is already registered." });
      return;
    }

    // Hash Password. Account stays locked until both OTPs succeed.
    const hashedPassword = await bcrypt.hash(password, 10);
    const displayName = name?.trim() || extractNameFromEmail(normalizedEmail);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        name: displayName,
        role: "student",
        phone: normalizedPhone,
        isVerified: false,
        phoneVerified: false,
      },
    });

    try {
      const emailDelivery = await issueOtp(user.email, "email", user.email);
      res.status(201).json({
        verificationRequired: true,
        email: user.email,
        emailMasked: maskEmail(user.email),
        phoneMasked: maskPhone(normalizedPhone),
        emailVerified: false,
        phoneVerified: false,
        delivery: { email: emailDelivery, phone: "sent" as const },
        message: "Account created but not active yet. Enter the code sent to your email inbox.",
      });
    } catch (sendError) {
      await prisma.user.delete({ where: { id: user.id } }).catch(() => undefined);
      const message = sendError instanceof Error ? sendError.message : "Could not send verification codes. Try again.";
      const status = sendError instanceof OtpError ? sendError.status : 503;
      res.status(status).json({ error: message });
    }
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ error: "Internal server error during registration" });
  }
});

// 4. Secure Login
router.post("/login", async (req, res): Promise<void> => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    if (!accountIsVerified(user)) {
      res.status(403).json({
        error: "Enter the code sent to your email before signing in.",
        code: "VERIFICATION_REQUIRED",
        email: user.email,
        emailVerified: user.isVerified,
        phoneVerified: user.phoneVerified,
        phoneMasked: user.phone ? maskPhone(user.phone) : null,
      });
      return;
    }

    if (role && user.role !== role) {
      res.status(403).json({
        error: `Access denied. This account is registered as '${user.role}' and cannot access '${role}' portal.`,
      });
      return;
    }

    const token = signToken(user);

    res.json({
      user: publicUser(user),
      token,
      message: "Login successful",
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Internal server error during login" });
  }
});

// 5. Current Authenticated User Profile
router.get("/me", authenticateToken, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isVerified: true,
        phone: true,
        phoneVerified: true,
        createdAt: true,
        photoUrl: true, // FEATURE 9
      },
    });

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json({ user });
  } catch (error) {
    console.error("Get /me error:", error);
    res.status(500).json({ error: "Failed to fetch user profile" });
  }
});

// FEATURE 9: student registers an ID / face photo used for exam-start match
router.post("/photo", authenticateToken, upload.single("photo"), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: "Please upload a clear face photo (JPEG, PNG, or WebP, max 2MB)" });
      return;
    }

    const photoUrl = publicUploadUrl("identity", req.file.filename);
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { photoUrl },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isVerified: true,
        phoneVerified: true,
        phone: true,
        photoUrl: true,
      },
    });

    res.json({ user, message: "Identity photo saved" });
  } catch (error) {
    console.error("FEATURE 9 photo upload error:", error);
    res.status(500).json({ error: "Failed to save identity photo" });
  }
});

function readChannel(value: unknown): OtpChannel | null {
  return value === "email" || value === "phone" ? value : null;
}

router.post("/otp/verify", async (req, res): Promise<void> => {
  try {
    const email = String(req.body?.email || "").toLowerCase().trim();
    const channel = readChannel(req.body?.channel);
    const code = String(req.body?.code || "").trim();

    if (!validateEmail(email) || !channel || !/^\d{6}$/.test(code)) {
      res.status(400).json({ error: "Email, channel, and a 6-digit code are required." });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.role !== "student") {
      res.status(400).json({ error: "Invalid or expired code. Request a new one." });
      return;
    }

    if (channel === "email" && user.isVerified) {
      res.status(400).json({ error: "Email is already verified." });
      return;
    }
    if (channel === "phone" && user.phoneVerified) {
      res.status(400).json({ error: "Mobile number is already verified." });
      return;
    }

    await verifyOtp(email, channel, code);

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: channel === "phone"
        ? { phoneVerified: true, isVerified: true }
        : { isVerified: true },
    });

    const ready = accountIsVerified(updated);
    res.json({
      emailVerified: updated.isVerified,
      phoneVerified: updated.phoneVerified,
      message: ready ? "Mobile number verified. Your account is now active." : "Code accepted.",
      ...(ready ? { token: signToken(updated), user: publicUser(updated) } : {}),
    });
  } catch (error) {
    if (error instanceof OtpError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    console.error("OTP verify error:", error);
    res.status(500).json({ error: "Failed to verify the code" });
  }
});

router.post("/otp/resend", async (req, res): Promise<void> => {
  try {
    const email = String(req.body?.email || "").toLowerCase().trim();
    const channel = readChannel(req.body?.channel);

    if (!validateEmail(email) || !channel) {
      res.status(400).json({ error: "Email and channel are required." });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.role !== "student" || !user.phone) {
      res.json({ message: "If an account is waiting for verification, a new code has been sent." });
      return;
    }

    if ((channel === "email" && user.isVerified) || (channel === "phone" && user.phoneVerified)) {
      res.status(400).json({ error: "That channel is already verified." });
      return;
    }

    const destination = channel === "email" ? user.email : user.phone;
    const delivery = await issueOtp(user.email, channel, destination);
    res.json({
      message: "A new code has been sent.",
      delivery,
    });
  } catch (error) {
    if (error instanceof OtpError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    console.error("OTP resend error:", error);
    const message = error instanceof Error ? error.message : "Failed to send the code";
    res.status(503).json({ error: message });
  }
});

const RESET_MESSAGE = "If an account exists for that email, a password reset link has been sent.";

router.post("/forgot-password", async (req, res): Promise<void> => {
  try {
    const email = String(req.body?.email || "").toLowerCase().trim();
    if (!validateEmail(email)) {
      res.status(400).json({ error: "Please enter a valid email address" });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.json({ message: RESET_MESSAGE });
      return;
    }

    const since = new Date(Date.now() - 15 * 60 * 1000);
    const recent = await prisma.passwordResetToken.count({
      where: { userId: user.id, createdAt: { gte: since } },
    });
    if (recent >= 3) {
      res.json({ message: RESET_MESSAGE });
      return;
    }

    const token = createResetToken();
    const appUrl = (process.env.APP_URL || "http://localhost:8080").replace(/\/$/, "");
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashResetToken(token, JWT_SECRET),
        expiresAt: new Date(Date.now() + RESET_TTL_MS),
      },
    });

    try {
      await sendPasswordResetEmail(user.email, `${appUrl}/reset-password?token=${encodeURIComponent(token)}`);
    } catch (error) {
      await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null, tokenHash: hashResetToken(token, JWT_SECRET) } });
      console.error("Password reset email failed:", error instanceof Error ? error.message : error);
      res.status(503).json({ error: error instanceof Error ? error.message : "Could not send the reset email." });
      return;
    }

    res.json({ message: RESET_MESSAGE });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({ error: "Could not start a password reset." });
  }
});

router.post("/reset-password", async (req, res): Promise<void> => {
  try {
    const token = String(req.body?.token || "");
    const password = String(req.body?.password || "");
    if (token.length < 20) {
      res.status(400).json({ error: "This reset link is invalid or has expired." });
      return;
    }
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      res.status(400).json({ error: "Password does not meet security requirements", details: passwordValidation.errors });
      return;
    }

    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashResetToken(token, JWT_SECRET) },
    });
    if (!record || record.usedAt || isResetExpired(record.expiresAt)) {
      res.status(400).json({ error: "This reset link is invalid or has expired." });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const changedAt = new Date();
    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { password: hashedPassword, passwordChangedAt: changedAt },
      }),
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: changedAt },
      }),
      prisma.passwordResetToken.updateMany({
        where: { userId: record.userId, usedAt: null },
        data: { usedAt: changedAt },
      }),
    ]);

    res.json({ message: "Password updated. Sign in with the new password." });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({ error: "Could not reset the password." });
  }
});

export default router;
