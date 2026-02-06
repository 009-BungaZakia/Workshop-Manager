import { 
  users, employees, customers, items, services, serviceItems, transactions, approvals, pointsHistory,
  type User, type InsertUser, type Employee, type Customer, type Item, type Service, type ServiceItem, 
  type Transaction, type Approval, type ServiceWithDetails
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;

  // Employees & Customers
  createEmployee(userId: number, position: string): Promise<Employee>;
  createCustomer(userId: number): Promise<Customer>;
  getCustomerByUserId(userId: number): Promise<Customer | undefined>;
  getEmployeeByUserId(userId: number): Promise<Employee | undefined>;

  // Items
  getItems(): Promise<Item[]>;
  getItem(id: number): Promise<Item | undefined>;
  createItem(item: Omit<Item, "id">): Promise<Item>;
  updateItem(id: number, item: Partial<Item>): Promise<Item>;
  deleteItem(id: number): Promise<void>;

  // Services
  getServices(): Promise<ServiceWithDetails[]>;
  getService(id: number): Promise<ServiceWithDetails | undefined>;
  getServicesByCustomer(customerId: number): Promise<ServiceWithDetails[]>;
  getServicesByMontir(montirId: number): Promise<ServiceWithDetails[]>;
  createService(service: Omit<Service, "id" | "finalCost" | "createdAt" | "estimatedCost">): Promise<Service>;
  updateService(id: number, update: Partial<Service>): Promise<Service>;
  
  // Service Items
  addServiceItem(item: Omit<ServiceItem, "id">): Promise<ServiceItem>;
  getServiceItems(serviceId: number): Promise<ServiceItem[]>;

  // Transactions
  getTransactions(): Promise<Transaction[]>;
  createTransaction(transaction: Omit<Transaction, "id" | "createdAt">): Promise<Transaction>;
  
  // Points
  addPoints(customerId: number, points: number, transactionId: number): Promise<void>;
  
  // Approvals
  createApproval(approval: Omit<Approval, "id" | "createdAt">): Promise<Approval>;
  updateApproval(id: number, status: string, note?: string): Promise<Approval>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async createEmployee(userId: number, position: string): Promise<Employee> {
    const [employee] = await db.insert(employees).values({ userId, position }).returning();
    return employee;
  }

  async createCustomer(userId: number): Promise<Customer> {
    const [customer] = await db.insert(customers).values({ userId, totalPoints: 0 }).returning();
    return customer;
  }

  async getCustomerByUserId(userId: number): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.userId, userId));
    return customer;
  }

  async getEmployeeByUserId(userId: number): Promise<Employee | undefined> {
    const [employee] = await db.select().from(employees).where(eq(employees.userId, userId));
    return employee;
  }

  async getItems(): Promise<Item[]> {
    return await db.select().from(items).orderBy(items.name);
  }

  async getItem(id: number): Promise<Item | undefined> {
    const [item] = await db.select().from(items).where(eq(items.id, id));
    return item;
  }

  async createItem(item: Omit<Item, "id">): Promise<Item> {
    const [newItem] = await db.insert(items).values(item).returning();
    return newItem;
  }

  async updateItem(id: number, item: Partial<Item>): Promise<Item> {
    const [updated] = await db.update(items).set(item).where(eq(items.id, id)).returning();
    return updated;
  }

  async deleteItem(id: number): Promise<void> {
    await db.delete(items).where(eq(items.id, id));
  }

  async getServices(): Promise<ServiceWithDetails[]> {
    const allServices = await db.select().from(services).orderBy(desc(services.createdAt));
    return Promise.all(allServices.map(s => this.enrichService(s)));
  }

  async getService(id: number): Promise<ServiceWithDetails | undefined> {
    const [service] = await db.select().from(services).where(eq(services.id, id));
    if (!service) return undefined;
    return this.enrichService(service);
  }

  async getServicesByCustomer(customerId: number): Promise<ServiceWithDetails[]> {
    const customerServices = await db.select().from(services)
      .where(eq(services.customerId, customerId))
      .orderBy(desc(services.createdAt));
    return Promise.all(customerServices.map(s => this.enrichService(s)));
  }

  async getServicesByMontir(montirId: number): Promise<ServiceWithDetails[]> {
    const montirServices = await db.select().from(services)
      .where(eq(services.montirId, montirId))
      .orderBy(desc(services.createdAt));
    return Promise.all(montirServices.map(s => this.enrichService(s)));
  }

  private async enrichService(service: Service): Promise<ServiceWithDetails> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, service.customerId));
    const [user] = await db.select().from(users).where(eq(users.id, customer.userId));
    
    let montir = null;
    if (service.montirId) {
      const [emp] = await db.select().from(employees).where(eq(employees.id, service.montirId));
      if (emp) {
        const [empUser] = await db.select().from(users).where(eq(users.id, emp.userId));
        montir = { ...emp, user: empUser };
      }
    }

    const sItems = await db.select().from(serviceItems).where(eq(serviceItems.serviceId, service.id));
    const itemsWithDetails = await Promise.all(sItems.map(async (si) => {
      const [item] = await db.select().from(items).where(eq(items.id, si.itemId));
      return { ...si, item };
    }));

    const [transaction] = await db.select().from(transactions).where(eq(transactions.serviceId, service.id));
    const serviceApprovals = await db.select().from(approvals).where(eq(approvals.serviceId, service.id));

    return {
      ...service,
      customer: { ...customer, user },
      montir,
      items: itemsWithDetails,
      transaction: transaction || null,
      approvals: serviceApprovals,
    };
  }

  async createService(service: Omit<Service, "id" | "finalCost" | "createdAt" | "estimatedCost">): Promise<Service> {
    const [newService] = await db.insert(services).values(service).returning();
    return newService;
  }

  async updateService(id: number, update: Partial<Service>): Promise<Service> {
    const [updated] = await db.update(services).set(update).where(eq(services.id, id)).returning();
    return updated;
  }

  async addServiceItem(item: Omit<ServiceItem, "id">): Promise<ServiceItem> {
    const [newItem] = await db.insert(serviceItems).values(item).returning();
    return newItem;
  }

  async getServiceItems(serviceId: number): Promise<ServiceItem[]> {
    return await db.select().from(serviceItems).where(eq(serviceItems.serviceId, serviceId));
  }

  async getTransactions(): Promise<Transaction[]> {
    return await db.select().from(transactions).orderBy(desc(transactions.createdAt));
  }

  async createTransaction(transaction: Omit<Transaction, "id" | "createdAt">): Promise<Transaction> {
    const [newTx] = await db.insert(transactions).values(transaction).returning();
    return newTx;
  }

  async addPoints(customerId: number, points: number, transactionId: number): Promise<void> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, customerId));
    if (customer) {
      await db.update(customers)
        .set({ totalPoints: customer.totalPoints + points })
        .where(eq(customers.id, customerId));
      
      await db.insert(pointsHistory).values({
        customerId,
        transactionId,
        points,
      });
    }
  }

  async createApproval(approval: Omit<Approval, "id" | "createdAt">): Promise<Approval> {
    const [newApproval] = await db.insert(approvals).values(approval).returning();
    return newApproval;
  }

  async updateApproval(id: number, status: string, note?: string): Promise<Approval> {
    const [updated] = await db.update(approvals)
      .set({ status, note })
      .where(eq(approvals.id, id))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
