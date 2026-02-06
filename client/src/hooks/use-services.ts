import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authFetch } from "./use-auth";
import type { Service, ServiceWithDetails, InsertItem, Item } from "@shared/schema";

export function useServices() {
  return useQuery({
    queryKey: ["/api/services"],
    queryFn: () => authFetch("/api/services") as Promise<ServiceWithDetails[]>,
  });
}

export function useService(id: number) {
  return useQuery({
    queryKey: ["/api/services", id],
    queryFn: () => authFetch(`/api/services/${id}`) as Promise<ServiceWithDetails>,
    enabled: !!id,
  });
}

export function useCreateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => 
      authFetch("/api/services", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/services"] }),
  });
}

export function useUpdateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number } & Partial<Service>) =>
      authFetch(`/api/services/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/services"] });
      queryClient.invalidateQueries({ queryKey: ["/api/services", variables.id] });
    },
  });
}

export function useAddServiceItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ serviceId, itemId, quantity }: { serviceId: number, itemId: number, quantity: number }) =>
      authFetch(`/api/services/${serviceId}/items`, {
        method: "POST",
        body: JSON.stringify({ itemId, quantity }),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/services", variables.serviceId] });
    },
  });
}

// === ITEMS (Spareparts) HOOKS ===

export function useItems() {
  return useQuery({
    queryKey: ["/api/items"],
    queryFn: () => authFetch("/api/items") as Promise<Item[]>,
  });
}

export function useCreateItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: InsertItem) =>
      authFetch("/api/items", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/items"] }),
  });
}

export function useDeleteItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      authFetch(`/api/items/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/items"] }),
  });
}

// === TRANSACTIONS HOOKS ===

export function useTransactions() {
  return useQuery({
    queryKey: ["/api/transactions"],
    queryFn: () => authFetch("/api/transactions"),
  });
}
