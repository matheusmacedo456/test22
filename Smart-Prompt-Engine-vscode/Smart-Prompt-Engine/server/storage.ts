import type { User, InsertUser, Product, InsertProduct, License, InsertLicense, SafeUser, LicenseWithDetails } from "@shared/schema";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  getAllUsers(): Promise<SafeUser[]>;

  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, updates: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;
  getAllProducts(): Promise<Product[]>;
  getActiveProducts(): Promise<Product[]>;

  getLicense(id: string): Promise<License | undefined>;
  getLicenseByKey(key: string): Promise<License | undefined>;
  createLicense(license: InsertLicense): Promise<License>;
  updateLicense(id: string, updates: Partial<InsertLicense>): Promise<License | undefined>;
  deleteLicense(id: string): Promise<boolean>;
  getAllLicenses(): Promise<LicenseWithDetails[]>;
  getLicensesByUserId(userId: string): Promise<LicenseWithDetails[]>;
  getActiveLicensesByUserId(userId: string): Promise<LicenseWithDetails[]>;

  getStats(): Promise<{
    totalUsers: number;
    activeUsers: number;
    totalProducts: number;
    activeProducts: number;
    totalLicenses: number;
    activeLicenses: number;
  }>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private products: Map<string, Product>;
  private licenses: Map<string, License>;

  constructor() {
    this.users = new Map();
    this.products = new Map();
    this.licenses = new Map();
    this.seedData();
  }

  private async seedData() {
    const adminPasswordHash = await bcrypt.hash("123456", 10);
    const adminUser: User = {
      id: randomUUID(),
      email: "admin@vip.com",
      passwordHash: adminPasswordHash,
      role: "admin",
      active: true,
    };
    this.users.set(adminUser.id, adminUser);

    const clientPasswordHash = await bcrypt.hash("client123", 10);
    const clientUser: User = {
      id: randomUUID(),
      email: "client@vip.com",
      passwordHash: clientPasswordHash,
      role: "client",
      active: true,
    };
    this.users.set(clientUser.id, clientUser);

    const product1: Product = {
      id: randomUUID(),
      name: "Premium Suite",
      description: "Full access to all premium features including advanced analytics, priority support, and exclusive tools.",
      active: true,
    };
    this.products.set(product1.id, product1);

    const product2: Product = {
      id: randomUUID(),
      name: "Developer Tools",
      description: "Professional development toolkit with API access, debugging tools, and code generators.",
      active: true,
    };
    this.products.set(product2.id, product2);

    const license1: License = {
      id: randomUUID(),
      key: this.generateLicenseKey(),
      userId: clientUser.id,
      productId: product1.id,
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      active: true,
    };
    this.licenses.set(license1.id, license1);
  }

  private generateLicenseKey(): string {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const segments = [];
    for (let i = 0; i < 4; i++) {
      let segment = "";
      for (let j = 0; j < 4; j++) {
        segment += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      segments.push(segment);
    }
    return segments.join("-");
  }

  private toSafeUser(user: User): SafeUser {
    const { passwordHash, ...safe } = user;
    return safe;
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email.toLowerCase() === email.toLowerCase()
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updated = { ...user, ...updates };
    this.users.set(id, updated);
    return updated;
  }

  async deleteUser(id: string): Promise<boolean> {
    return this.users.delete(id);
  }

  async getAllUsers(): Promise<SafeUser[]> {
    return Array.from(this.users.values()).map(this.toSafeUser);
  }

  async getProduct(id: string): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const id = randomUUID();
    const product: Product = { ...insertProduct, id };
    this.products.set(id, product);
    return product;
  }

  async updateProduct(id: string, updates: Partial<InsertProduct>): Promise<Product | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;
    const updated = { ...product, ...updates };
    this.products.set(id, updated);
    return updated;
  }

  async deleteProduct(id: string): Promise<boolean> {
    return this.products.delete(id);
  }

  async getAllProducts(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  async getActiveProducts(): Promise<Product[]> {
    return Array.from(this.products.values()).filter(p => p.active);
  }

  async getLicense(id: string): Promise<License | undefined> {
    return this.licenses.get(id);
  }

  async getLicenseByKey(key: string): Promise<License | undefined> {
    return Array.from(this.licenses.values()).find(l => l.key === key);
  }

  async createLicense(insertLicense: InsertLicense): Promise<License> {
    const id = randomUUID();
    const key = insertLicense.key || this.generateLicenseKey();
    const license: License = { ...insertLicense, id, key };
    this.licenses.set(id, license);
    return license;
  }

  async updateLicense(id: string, updates: Partial<InsertLicense>): Promise<License | undefined> {
    const license = this.licenses.get(id);
    if (!license) return undefined;
    const updated = { ...license, ...updates };
    this.licenses.set(id, updated);
    return updated;
  }

  async deleteLicense(id: string): Promise<boolean> {
    return this.licenses.delete(id);
  }

  async getAllLicenses(): Promise<LicenseWithDetails[]> {
    const licenses = Array.from(this.licenses.values());
    return licenses.map(license => ({
      ...license,
      user: this.users.get(license.userId) ? this.toSafeUser(this.users.get(license.userId)!) : undefined,
      product: this.products.get(license.productId),
    }));
  }

  async getLicensesByUserId(userId: string): Promise<LicenseWithDetails[]> {
    const licenses = Array.from(this.licenses.values()).filter(l => l.userId === userId);
    return licenses.map(license => ({
      ...license,
      user: this.users.get(license.userId) ? this.toSafeUser(this.users.get(license.userId)!) : undefined,
      product: this.products.get(license.productId),
    }));
  }

  async getActiveLicensesByUserId(userId: string): Promise<LicenseWithDetails[]> {
    const now = new Date();
    const licenses = Array.from(this.licenses.values()).filter(l => {
      if (l.userId !== userId) return false;
      if (!l.active) return false;
      if (l.expiresAt && new Date(l.expiresAt) < now) return false;
      const product = this.products.get(l.productId);
      if (!product || !product.active) return false;
      return true;
    });
    return licenses.map(license => ({
      ...license,
      user: this.users.get(license.userId) ? this.toSafeUser(this.users.get(license.userId)!) : undefined,
      product: this.products.get(license.productId),
    }));
  }

  async getStats() {
    const users = Array.from(this.users.values());
    const products = Array.from(this.products.values());
    const licenses = Array.from(this.licenses.values());
    const now = new Date();

    return {
      totalUsers: users.length,
      activeUsers: users.filter(u => u.active).length,
      totalProducts: products.length,
      activeProducts: products.filter(p => p.active).length,
      totalLicenses: licenses.length,
      activeLicenses: licenses.filter(l => l.active && (!l.expiresAt || new Date(l.expiresAt) >= now)).length,
    };
  }
}

export const storage = new MemStorage();
