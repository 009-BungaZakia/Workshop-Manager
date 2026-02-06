import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Sidebar } from "@/components/layout/Sidebar";
import { useAuth } from "@/hooks/use-auth";
import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import Inventory from "@/pages/admin/Inventory";
import MontirDashboard from "@/pages/montir/MontirDashboard";
import CustomerDashboard from "@/pages/customer/CustomerDashboard";
import RequestService from "@/pages/customer/RequestService";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ component: Component, allowedRoles }: { component: any, allowedRoles: string[] }) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) return <Redirect to="/login" />;
  if (user && !allowedRoles.includes(user.role)) {
    // Redirect to their appropriate dashboard if unauthorized
    if (user.role === 'admin') return <Redirect to="/admin/dashboard" />;
    if (user.role === 'montir') return <Redirect to="/montir/dashboard" />;
    return <Redirect to="/customer/dashboard" />;
  }

  return (
    <div className="flex min-h-screen bg-muted/20">
      <Sidebar />
      <main className="flex-1 ml-64 p-8">
        <Component />
      </main>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />

      {/* Admin Routes */}
      <Route path="/admin/dashboard">
        <ProtectedRoute component={AdminDashboard} allowedRoles={['admin']} />
      </Route>
      <Route path="/admin/items">
        <ProtectedRoute component={Inventory} allowedRoles={['admin']} />
      </Route>

      {/* Montir Routes */}
      <Route path="/montir/dashboard">
        <ProtectedRoute component={MontirDashboard} allowedRoles={['montir']} />
      </Route>

      {/* Customer Routes */}
      <Route path="/customer/dashboard">
        <ProtectedRoute component={CustomerDashboard} allowedRoles={['customer']} />
      </Route>
      <Route path="/customer/request-service">
        <ProtectedRoute component={RequestService} allowedRoles={['customer']} />
      </Route>

      <Route path="/">
        <Redirect to="/login" />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <Router />
    </QueryClientProvider>
  );
}

export default App;
