import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("client"),
  active: boolean("active").notNull().default(true),
});

export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  passwordHash: true,
  role: true,
  active: true,
});

export const createUserSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["admin", "client"]),
  active: z.boolean().default(true),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type CreateUser = z.infer<typeof createUserSchema>;
export type User = typeof users.$inferSelect;
export type SafeUser = Omit<User, "passwordHash">;

export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description").notNull(),
  active: boolean("active").notNull().default(true),
});

export const insertProductSchema = createInsertSchema(products).pick({
  name: true,
  description: true,
  active: true,
});

export const createProductSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  active: z.boolean().default(true),
});

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type CreateProduct = z.infer<typeof createProductSchema>;
export type Product = typeof products.$inferSelect;

export const licenses = pgTable("licenses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  userId: varchar("user_id").notNull(),
  productId: varchar("product_id").notNull(),
  expiresAt: timestamp("expires_at"),
  active: boolean("active").notNull().default(true),
});

export const insertLicenseSchema = createInsertSchema(licenses).pick({
  key: true,
  userId: true,
  productId: true,
  expiresAt: true,
  active: true,
});

export const createLicenseSchema = z.object({
  userId: z.string().min(1, "User is required"),
  productId: z.string().min(1, "Product is required"),
  expiresAt: z.string().nullable().optional(),
  active: z.boolean().default(true),
});

export type InsertLicense = z.infer<typeof insertLicenseSchema>;
export type CreateLicense = z.infer<typeof createLicenseSchema>;
export type License = typeof licenses.$inferSelect;

export type LicenseWithDetails = License & {
  user?: SafeUser;
  product?: Product;
};

export type AuthPayload = {
  userId: string;
  role: string;
  active: boolean;
};
