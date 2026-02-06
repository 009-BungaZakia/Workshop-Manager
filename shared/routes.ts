import { z } from "zod";
import { 
  insertUserSchema, 
  insertItemSchema, 
  insertServiceSchema, 
  insertServiceItemSchema,
  insertApprovalSchema,
  loginSchema,
  registerSchema,
  users,
  items,
  services,
  transactions,
  serviceItems
} from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
  forbidden: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    register: {
      method: "POST" as const,
      path: "/api/auth/register",
      input: registerSchema,
      responses: {
        201: z.object({
          token: z.string(),
          user: z.custom<typeof users.$inferSelect>(),
        }),
        400: errorSchemas.validation,
      },
    },
    login: {
      method: "POST" as const,
      path: "/api/auth/login",
      input: loginSchema,
      responses: {
        200: z.object({
          token: z.string(),
          user: z.custom<typeof users.$inferSelect>(),
        }),
        401: errorSchemas.unauthorized,
      },
    },
    me: {
      method: "GET" as const,
      path: "/api/auth/me",
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
  },
  users: {
    list: {
      method: "GET" as const,
      path: "/api/users",
      responses: {
        200: z.array(z.custom<typeof users.$inferSelect>()),
      },
    },
  },
  items: {
    list: {
      method: "GET" as const,
      path: "/api/items",
      responses: {
        200: z.array(z.custom<typeof items.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/items",
      input: insertItemSchema,
      responses: {
        201: z.custom<typeof items.$inferSelect>(),
      },
    },
    update: {
      method: "PUT" as const,
      path: "/api/items/:id",
      input: insertItemSchema.partial(),
      responses: {
        200: z.custom<typeof items.$inferSelect>(),
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/items/:id",
      responses: {
        204: z.void(),
      },
    },
  },
  services: {
    list: {
      method: "GET" as const,
      path: "/api/services",
      responses: {
        200: z.array(z.any()), // Complex type with relations
      },
    },
    get: {
      method: "GET" as const,
      path: "/api/services/:id",
      responses: {
        200: z.any(), // Complex type with relations
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/services",
      input: insertServiceSchema.extend({
        vehicleInfo: z.string(),
        problemDescription: z.string(),
      }),
      responses: {
        201: z.custom<typeof services.$inferSelect>(),
      },
    },
    update: {
      method: "PATCH" as const,
      path: "/api/services/:id",
      input: insertServiceSchema.partial(),
      responses: {
        200: z.custom<typeof services.$inferSelect>(),
      },
    },
    addItem: {
      method: "POST" as const,
      path: "/api/services/:id/items",
      input: z.object({
        itemId: z.number(),
        quantity: z.number(),
      }),
      responses: {
        201: z.custom<typeof serviceItems.$inferSelect>(),
      },
    },
  },
  transactions: {
    list: {
      method: "GET" as const,
      path: "/api/transactions",
      responses: {
        200: z.array(z.custom<typeof transactions.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/transactions",
      input: z.object({
        serviceId: z.number(),
      }),
      responses: {
        201: z.custom<typeof transactions.$inferSelect>(),
      },
    },
  },
  reports: {
    transactions: {
      method: "GET" as const,
      path: "/api/reports/transactions",
      responses: {
        200: z.any(), // PDF stream
      },
    },
    invoice: {
      method: "GET" as const,
      path: "/api/reports/invoice/:id",
      responses: {
        200: z.any(), // PDF stream
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
