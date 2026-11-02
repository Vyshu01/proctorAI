import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../prisma.js";

const JWT_SECRET = process.env.JWT_SECRET || "proctor_ai_secure_jwt_secret_key_2026_x99";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: "student" | "admin";
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export const authenticateToken = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    res.status(401).json({ error: "Access token required" });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthUser & { iat?: number };
    const account = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { passwordChangedAt: true },
    });
    if (!account) {
      res.status(401).json({ error: "Access token required" });
      return;
    }
    if (
      account.passwordChangedAt &&
      decoded.iat &&
      decoded.iat * 1000 < account.passwordChangedAt.getTime()
    ) {
      res.status(403).json({ error: "Your session ended because the password was changed. Please sign in again." });
      return;
    }
    req.user = decoded;
    next();
  } catch (error) {
    res.status(403).json({ error: "Invalid or expired token" });
  }
};

export const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (!req.user || req.user.role !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  next();
};
