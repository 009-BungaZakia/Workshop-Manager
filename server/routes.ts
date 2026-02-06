import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import PDFDocument from "pdfkit";
import { userRoleEnum } from "@shared/schema";

const JWT_SECRET = process.env.SESSION_SECRET || "secret_key_change_this";

// Auth Middleware
const authenticateToken = (roles: string[] = []) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ message: "No token provided" });

    jwt.verify(token, JWT_SECRET, async (err: any, user: any) => {
      if (err) return res.status(403).json({ message: "Invalid token" });
      
      const dbUser = await storage.getUser(user.id);
      if (!dbUser) return res.status(403).json({ message: "User not found" });

      if (roles.length > 0 && !roles.includes(dbUser.role)) {
        return res.status(403).json({ message: "Forbidden: Insufficient privileges" });
      }

      (req as any).user = dbUser;
      next();
    });
  };
};

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  
  // === AUTH ===
  app.post(api.auth.register.path, async (req, res) => {
    try {
      const input = api.auth.register.input.parse(req.body);
      const existingUser = await storage.getUserByEmail(input.email);
      
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const hashedPassword = await bcrypt.hash(input.password, 10);
      const user = await storage.createUser({ ...input, password: hashedPassword });
      
      // Create customer profile automatically
      await storage.createCustomer(user.id);

      const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: "24h" });
      res.status(201).json({ token, user });
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.post(api.auth.login.path, async (req, res) => {
    try {
      const input = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByEmail(input.email);
      
      if (!user || !(await bcrypt.compare(input.password, user.password))) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: "24h" });
      res.json({ token, user });
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.get(api.auth.me.path, authenticateToken(), (req, res) => {
    res.json((req as any).user);
  });

  // === ITEMS ===
  app.get(api.items.list.path, authenticateToken(), async (req, res) => {
    const items = await storage.getItems();
    res.json(items);
  });

  app.post(api.items.create.path, authenticateToken(["admin"]), async (req, res) => {
    const input = api.items.create.input.parse(req.body);
    const item = await storage.createItem(input);
    res.status(201).json(item);
  });

  app.put(api.items.update.path, authenticateToken(["admin"]), async (req, res) => {
    const input = api.items.update.input.parse(req.body);
    const item = await storage.updateItem(Number(req.params.id), input);
    res.json(item);
  });

  app.delete(api.items.delete.path, authenticateToken(["admin"]), async (req, res) => {
    await storage.deleteItem(Number(req.params.id));
    res.status(204).send();
  });

  // === SERVICES ===
  app.get(api.services.list.path, authenticateToken(), async (req, res) => {
    const user = (req as any).user;
    if (user.role === "customer") {
      const customer = await storage.getCustomerByUserId(user.id);
      if (!customer) return res.json([]);
      const services = await storage.getServicesByCustomer(customer.id);
      return res.json(services);
    } else if (user.role === "montir") {
      const montir = await storage.getEmployeeByUserId(user.id);
      if (!montir) return res.json([]);
      // Montirs can see their own services OR all services that are waiting (to pick up)
      // For simplicity, let's just show all services for now or specific ones. 
      // Requirement: "Lihat servis masuk".
      const services = await storage.getServices();
      return res.json(services);
    } else {
      // Admin
      const services = await storage.getServices();
      res.json(services);
    }
  });

  app.post(api.services.create.path, authenticateToken(["customer"]), async (req, res) => {
    const user = (req as any).user;
    const customer = await storage.getCustomerByUserId(user.id);
    if (!customer) return res.status(400).json({ message: "Customer profile not found" });

    const input = api.services.create.input.parse(req.body);
    const service = await storage.createService({ ...input, customerId: customer.id });
    res.status(201).json(service);
  });

  app.patch(api.services.update.path, authenticateToken(["admin", "montir"]), async (req, res) => {
    const input = api.services.update.input.parse(req.body);
    const service = await storage.updateService(Number(req.params.id), input);
    
    // If status is 'pending_approval', create an approval record?
    // Requirement: "Montir ajukan approval" -> status pending_approval.
    // Logic for approval flow can be enhanced here.

    res.json(service);
  });

  app.post(api.services.addItem.path, authenticateToken(["montir", "admin"]), async (req, res) => {
    const input = api.services.addItem.input.parse(req.body);
    const serviceId = Number(req.params.id);
    const item = await storage.getItem(input.itemId);
    
    if (!item) return res.status(404).json({ message: "Item not found" });
    if (item.stock < input.quantity) return res.status(400).json({ message: "Insufficient stock" });

    const subtotal = Number(item.price) * input.quantity;
    const serviceItem = await storage.addServiceItem({
      serviceId,
      itemId: input.itemId,
      quantity: input.quantity,
      subtotal: subtotal.toString()
    });

    // Update item stock
    await storage.updateItem(item.id, { stock: item.stock - input.quantity });

    // Update estimated cost of service
    const service = await storage.getService(serviceId);
    if (service) {
      const currentCost = Number(service.estimatedCost || 0);
      await storage.updateService(serviceId, { 
        estimatedCost: (currentCost + subtotal).toString() 
      });
    }

    res.status(201).json(serviceItem);
  });

  // === USERS ===
  app.get(api.users.list.path, authenticateToken(["admin"]), async (req, res) => {
    const users = await storage.getAllUsers();
    res.json(users);
  });

  // === TRANSACTIONS ===
  app.get(api.transactions.list.path, authenticateToken(), async (req, res) => {
    const transactions = await storage.getTransactions();
    res.json(transactions);
  });

  app.post(api.transactions.create.path, authenticateToken(["admin"]), async (req, res) => {
    const input = api.transactions.create.input.parse(req.body);
    const service = await storage.getService(input.serviceId);
    
    if (!service) return res.status(404).json({ message: "Service not found" });

    // Calculate total price based on service items + service fee (optional, assuming just items for now)
    const total = Number(service.estimatedCost);

    const transaction = await storage.createTransaction({
      serviceId: input.serviceId,
      totalPrice: total.toString(),
      paymentStatus: "paid"
    });

    // Update service status to completed/selesai
    await storage.updateService(service.id, { status: "selesai", finalCost: total.toString() });

    // Add points to customer
    await storage.addPoints(service.customerId, 10, transaction.id);

    res.status(201).json(transaction);
  });

  // === REPORTS (PDF) ===
  app.get(api.reports.invoice.path, authenticateToken(), async (req, res) => {
    const serviceId = Number(req.params.id);
    const service = await storage.getService(serviceId);
    
    if (!service) return res.status(404).json({ message: "Service not found" });

    const doc = new PDFDocument();
    
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=invoice-${serviceId}.pdf`);

    doc.pipe(res);

    doc.fontSize(25).text("INVOICE", { align: "center" });
    doc.moveDown();
    doc.fontSize(12).text(`Service ID: ${service.id}`);
    doc.text(`Date: ${new Date().toLocaleDateString()}`);
    doc.text(`Customer: ${service.customer.user.name}`);
    doc.text(`Vehicle: ${service.vehicleInfo}`);
    doc.moveDown();
    
    doc.text("Items:");
    service.items.forEach(item => {
      doc.text(`- ${item.item.name} x${item.quantity}: $${item.subtotal}`);
    });
    
    doc.moveDown();
    doc.fontSize(16).text(`Total: $${service.finalCost || service.estimatedCost}`, { align: "right" });

    doc.end();
  });

  app.get(api.reports.transactions.path, authenticateToken(["admin"]), async (req, res) => {
    const transactions = await storage.getTransactions();

    const doc = new PDFDocument();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=transactions-report.pdf`);

    doc.pipe(res);

    doc.fontSize(20).text("Transactions Report", { align: "center" });
    doc.moveDown();

    transactions.forEach(tx => {
      doc.fontSize(12).text(`ID: ${tx.id} | Date: ${tx.createdAt?.toLocaleDateString()} | Amount: $${tx.totalPrice} | Status: ${tx.paymentStatus}`);
    });

    doc.end();
  });

  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const users = await storage.getAllUsers();
  if (users.length === 0) {
    const hashedPassword = await bcrypt.hash("password123", 10);

    // Admin
    const admin = await storage.createUser({
      name: "Admin User",
      email: "admin@bengkel.com",
      password: hashedPassword,
      role: "admin"
    });

    // Montir
    const montirUser = await storage.createUser({
      name: "Montir Budi",
      email: "budi@bengkel.com",
      password: hashedPassword,
      role: "montir"
    });
    await storage.createEmployee(montirUser.id, "Senior Mechanic");

    // Customer
    const customerUser = await storage.createUser({
      name: "Customer Ali",
      email: "ali@customer.com",
      password: hashedPassword,
      role: "customer"
    });
    await storage.createCustomer(customerUser.id);

    // Items
    await storage.createItem({ name: "Oli Mesin", stock: 100, price: "50000" });
    await storage.createItem({ name: "Kampas Rem", stock: 50, price: "75000" });
    await storage.createItem({ name: "Busi", stock: 200, price: "25000" });

    console.log("Database seeded successfully");
  }
}
