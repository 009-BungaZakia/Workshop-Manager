import { create } from 'zustand';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type LoginRequest, type RegisterRequest, type AuthResponse } from '@shared/schema';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';

// Custom fetch wrapper to handle auth headers
const authFetch = async (url: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(error.message || 'Request failed');
  }
  return res.json();
};

type AuthState = {
  user: AuthResponse['user'] | null;
  token: string | null;
  setAuth: (data: AuthResponse) => void;
  logout: () => void;
};

// Simple state store for auth
export const useAuthStore = create<AuthState>((set) => ({
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  token: localStorage.getItem('token'),
  setAuth: (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    set({ token: data.token, user: data.user });
  },
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ token: null, user: null });
  },
}));

export function useAuth() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const { setAuth, logout, user } = useAuthStore();
  const queryClient = useQueryClient();

  const loginMutation = useMutation({
    mutationFn: async (data: LoginRequest) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Login failed');
      }
      return res.json() as Promise<AuthResponse>;
    },
    onSuccess: (data) => {
      setAuth(data);
      toast({ title: 'Welcome back!', description: `Logged in as ${data.user.name}` });
      
      // Redirect based on role
      if (data.user.role === 'admin') setLocation('/admin/dashboard');
      else if (data.user.role === 'montir') setLocation('/montir/dashboard');
      else setLocation('/customer/dashboard');
    },
    onError: (error: Error) => {
      toast({ title: 'Login Failed', description: error.message, variant: 'destructive' });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterRequest) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Registration failed');
      }
      return res.json() as Promise<AuthResponse>;
    },
    onSuccess: (data) => {
      setAuth(data);
      toast({ title: 'Welcome!', description: 'Account created successfully.' });
      setLocation('/customer/dashboard');
    },
    onError: (error: Error) => {
      toast({ title: 'Registration Failed', description: error.message, variant: 'destructive' });
    },
  });

  const handleLogout = () => {
    logout();
    queryClient.clear();
    setLocation('/login');
    toast({ title: 'Logged out', description: 'See you next time!' });
  };

  return {
    user,
    isAuthenticated: !!user,
    login: loginMutation.mutate,
    isLoggingIn: loginMutation.isPending,
    register: registerMutation.mutate,
    isRegistering: registerMutation.isPending,
    logout: handleLogout,
  };
}

// Export custom fetch for other hooks to use
export { authFetch };
