import { pgTable, text, serial, integer, boolean, timestamp, decimal } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === ENUMS ===
export const userRoleEnum = ["admin", "montir", "customer"] as const;
export const serviceStatusEnum = ["menunggu", "dikerjakan", "selesai", "pending_approval", "approved", "rejected"] as const;
export const paymentStatusEnum = ["pending", "paid", "cancelled"] as const;
export const approvalStatusEnum = ["pending", "approved", "rejected"] as const;

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role", { enum: userRoleEnum }).notNull().default("customer"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const employees = pgTable("employees", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  position: text("position").notNull(),
  status: text("status").notNull().default("active"),
});

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  totalPoints: integer("total_points").notNull().default(0),
});

export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  stock: integer("stock").notNull().default(0),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
});

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => customers.id),
  montirId: integer("montir_id").references(() => employees.id),
  status: text("status", { enum: serviceStatusEnum }).notNull().default("menunggu"),
  vehicleInfo: text("vehicle_info").notNull().default(""), // Added for context
  problemDescription: text("problem_description").notNull().default(""), // Added for context
  estimatedCost: decimal("estimated_cost", { precision: 10, scale: 2 }).default("0"),
  finalCost: decimal("final_cost", { precision: 10, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const serviceItems = pgTable("service_items", {
  id: serial("id").primaryKey(),
  serviceId: integer("service_id").notNull().references(() => services.id),
  itemId: integer("item_id").notNull().references(() => items.id),
  quantity: integer("quantity").notNull(),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  serviceId: integer("service_id").notNull().references(() => services.id),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  paymentStatus: text("payment_status", { enum: paymentStatusEnum }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const approvals = pgTable("approvals", {
  id: serial("id").primaryKey(),
  serviceId: integer("service_id").notNull().references(() => services.id),
  approvedBy: integer("approved_by").references(() => users.id),
  status: text("status", { enum: approvalStatusEnum }).notNull().default("pending"),
  note: text("note"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const pointsHistory = pgTable("points_history", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => customers.id),
  transactionId: integer("transaction_id").references(() => transactions.id),
  points: integer("points").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELATIONS ===

export const usersRelations = relations(users, ({ one }) => ({
  employee: one(employees, {
    fields: [users.id],
    references: [employees.userId],
  }),
  customer: one(customers, {
    fields: [users.id],
    references: [customers.userId],
  }),
}));

export const employeesRelations = relations(employees, ({ one, many }) => ({
  user: one(users, {
    fields: [employees.userId],
    references: [users.id],
  }),
  services: many(services),
}));

export const customersRelations = relations(customers, ({ one, many }) => ({
  user: one(users, {
    fields: [customers.userId],
    references: [users.id],
  }),
  services: many(services),
  pointsHistory: many(pointsHistory),
}));

export const servicesRelations = relations(services, ({ one, many }) => ({
  customer: one(customers, {
    fields: [services.customerId],
    references: [customers.id],
  }),
  montir: one(employees, {
    fields: [services.montirId],
    references: [employees.id],
  }),
  items: many(serviceItems),
  transaction: one(transactions, {
    fields: [services.id],
    references: [transactions.serviceId],
  }),
  approvals: many(approvals),
}));

export const serviceItemsRelations = relations(serviceItems, ({ one }) => ({
  service: one(services, {
    fields: [serviceItems.serviceId],
    references: [services.id],
  }),
  item: one(items, {
    fields: [serviceItems.itemId],
    references: [items.id],
  }),
}));

// === SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertItemSchema = createInsertSchema(items).omit({ id: true });
export const insertServiceSchema = createInsertSchema(services).omit({ id: true, createdAt: true, finalCost: true });
export const insertServiceItemSchema = createInsertSchema(serviceItems).omit({ id: true });
export const insertTransactionSchema = createInsertSchema(transactions).omit({ id: true, createdAt: true });
export const insertApprovalSchema = createInsertSchema(approvals).omit({ id: true, createdAt: true });

// === TYPES ===
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Employee = typeof employees.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Item = typeof items.$inferSelect;
export type Service = typeof services.$inferSelect;
export type ServiceItem = typeof serviceItems.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type Approval = typeof approvals.$inferSelect;

// Special Types
export type UserRole = typeof userRoleEnum[number];
export type ServiceStatus = typeof serviceStatusEnum[number];

export type LoginRequest = z.infer<typeof loginSchema>;
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export type RegisterRequest = z.infer<typeof registerSchema>;
export const registerSchema = insertUserSchema.extend({
  role: z.enum(["customer"]), // Only customers can register themselves
});

export type AuthResponse = {
  token: string;
  user: {
    id: number;
    email: string;
    name: string;
    role: UserRole;
  };
};

export type ServiceWithDetails = Service & {
  customer: Customer & { user: User };
  montir: (Employee & { user: User }) | null;
  items: (ServiceItem & { item: Item })[];
  transaction: Transaction | null;
  approvals: Approval[];
};
