import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import cookieParser from "cookie-parser";
import type { AuthPayload, SafeUser } from "@shared/schema";

const JWT_SECRET = process.env.JWT_SECRET || process.env.SESSION_SECRET || "vip-platform-secret-key";
const COOKIE_NAME = "vip_token";

declare global {
  namespace Express {
    interface Request {
      user?: SafeUser;
    }
  }
}

function generateToken(payload: AuthPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "2h" });
}

function verifyToken(token: string): AuthPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthPayload;
  } catch {
    return null;
  }
}

function setAuthCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 2 * 60 * 60 * 1000,
  });
}

function clearAuthCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, { path: "/" });
}

async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies[COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  const payload = verifyToken(token);
  if (!payload) {
    clearAuthCookie(res);
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  const user = await storage.getUser(payload.userId);
  if (!user || !user.active) {
    clearAuthCookie(res);
    return res.status(401).json({ message: "User not found or inactive" });
  }

  const { passwordHash, ...safeUser } = user;
  req.user = safeUser;
  next();
}

function adminMiddleware(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
}

function clientMiddleware(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== "client") {
    return res.status(403).json({ message: "Client access required" });
  }
  next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.use(cookieParser());

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await storage.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.active) {
      return res.status(401).json({ message: "Account is inactive" });
    }

    const token = generateToken({
      userId: user.id,
      role: user.role,
      active: user.active,
    });

    setAuthCookie(res, token);

    const { passwordHash, ...safeUser } = user;
    res.json({ user: safeUser });
  });

  app.post("/api/auth/logout", (req, res) => {
    clearAuthCookie(res);
    res.json({ message: "Logged out successfully" });
  });

  app.get("/api/auth/me", authMiddleware, (req, res) => {
    res.json({ user: req.user });
  });

  app.get("/api/admin/stats", authMiddleware, adminMiddleware, async (req, res) => {
    const stats = await storage.getStats();
    res.json(stats);
  });

  app.get("/api/admin/users", authMiddleware, adminMiddleware, async (req, res) => {
    const users = await storage.getAllUsers();
    res.json(users);
  });

  app.get("/api/admin/users/recent", authMiddleware, adminMiddleware, async (req, res) => {
    const users = await storage.getAllUsers();
    res.json(users.slice(-5).reverse());
  });

  app.post("/api/admin/users", authMiddleware, adminMiddleware, async (req, res) => {
    const { email, password, role, active } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const existing = await storage.getUserByEmail(email);
    if (existing) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await storage.createUser({
      email,
      passwordHash,
      role: role || "client",
      active: active !== false,
    });

    const { passwordHash: _, ...safeUser } = user;
    res.status(201).json(safeUser);
  });

  app.patch("/api/admin/users/:id", authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    const { email, password, role, active } = req.body;

    const updates: any = {};
    if (email) updates.email = email;
    if (password) updates.passwordHash = await bcrypt.hash(password, 10);
    if (role) updates.role = role;
    if (typeof active === "boolean") updates.active = active;

    const user = await storage.updateUser(id, updates);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { passwordHash, ...safeUser } = user;
    res.json(safeUser);
  });

  app.patch("/api/admin/users/:id/status", authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    const { active } = req.body;

    const user = await storage.updateUser(id, { active });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { passwordHash, ...safeUser } = user;
    res.json(safeUser);
  });

  app.delete("/api/admin/users/:id", authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    const deleted = await storage.deleteUser(id);
    if (!deleted) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ message: "User deleted" });
  });

  app.get("/api/admin/products", authMiddleware, adminMiddleware, async (req, res) => {
    const products = await storage.getAllProducts();
    res.json(products);
  });

  app.post("/api/admin/products", authMiddleware, adminMiddleware, async (req, res) => {
    const { name, description, active } = req.body;

    if (!name || !description) {
      return res.status(400).json({ message: "Name and description are required" });
    }

    const product = await storage.createProduct({
      name,
      description,
      active: active !== false,
    });

    res.status(201).json(product);
  });

  app.patch("/api/admin/products/:id", authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    const { name, description, active } = req.body;

    const updates: any = {};
    if (name) updates.name = name;
    if (description) updates.description = description;
    if (typeof active === "boolean") updates.active = active;

    const product = await storage.updateProduct(id, updates);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(product);
  });

  app.patch("/api/admin/products/:id/status", authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    const { active } = req.body;

    const product = await storage.updateProduct(id, { active });
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(product);
  });

  app.delete("/api/admin/products/:id", authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    const deleted = await storage.deleteProduct(id);
    if (!deleted) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({ message: "Product deleted" });
  });

  app.get("/api/admin/licenses", authMiddleware, adminMiddleware, async (req, res) => {
    const licenses = await storage.getAllLicenses();
    res.json(licenses);
  });

  app.get("/api/admin/licenses/recent", authMiddleware, adminMiddleware, async (req, res) => {
    const licenses = await storage.getAllLicenses();
    res.json(licenses.slice(-5).reverse());
  });

  app.post("/api/admin/licenses", authMiddleware, adminMiddleware, async (req, res) => {
    const { userId, productId, expiresAt, active } = req.body;

    if (!userId || !productId) {
      return res.status(400).json({ message: "User and product are required" });
    }

    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const product = await storage.getProduct(productId);
    if (!product) {
      return res.status(400).json({ message: "Product not found" });
    }

    const license = await storage.createLicense({
      key: "",
      userId,
      productId,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      active: active !== false,
    });

    res.status(201).json(license);
  });

  app.patch("/api/admin/licenses/:id", authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    const { userId, productId, expiresAt, active } = req.body;

    const updates: any = {};
    if (userId) updates.userId = userId;
    if (productId) updates.productId = productId;
    if (expiresAt !== undefined) updates.expiresAt = expiresAt ? new Date(expiresAt) : null;
    if (typeof active === "boolean") updates.active = active;

    const license = await storage.updateLicense(id, updates);
    if (!license) {
      return res.status(404).json({ message: "License not found" });
    }

    res.json(license);
  });

  app.patch("/api/admin/licenses/:id/status", authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    const { active } = req.body;

    const license = await storage.updateLicense(id, { active });
    if (!license) {
      return res.status(404).json({ message: "License not found" });
    }

    res.json(license);
  });

  app.delete("/api/admin/licenses/:id", authMiddleware, adminMiddleware, async (req, res) => {
    const { id } = req.params;
    const deleted = await storage.deleteLicense(id);
    if (!deleted) {
      return res.status(404).json({ message: "License not found" });
    }
    res.json({ message: "License deleted" });
  });

  app.get("/api/client/products", authMiddleware, clientMiddleware, async (req, res) => {
    const userId = req.user!.id;
    const licenses = await storage.getActiveLicensesByUserId(userId);
    
    const products = licenses.map(license => ({
      ...license.product,
      license: {
        id: license.id,
        key: license.key,
        expiresAt: license.expiresAt,
        active: license.active,
      },
    })).filter(p => p.id);

    res.json(products);
  });

  return httpServer;
}
