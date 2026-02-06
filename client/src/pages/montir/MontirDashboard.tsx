import { useServices, useUpdateService } from "@/hooks/use-services";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Wrench, CheckCircle, Clock } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function MontirDashboard() {
  const { user } = useAuth();
  const { data: services, isLoading } = useServices();
  const updateService = useUpdateService();
  const { toast } = useToast();

  // In real app, filter by assigned montir ID
  const myServices = services || [];

  const handleStatusUpdate = (id: number, status: string) => {
    updateService.mutate({ id, status: status as any }, {
      onSuccess: () => toast({ title: "Status Updated", description: `Service marked as ${status}` })
    });
  };

  const ServiceCard = ({ service }: { service: any }) => (
    <Card className="mb-4 hover:shadow-md transition-all">
      <CardContent className="pt-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="font-bold text-lg">{service.vehicleInfo}</h3>
            <p className="text-sm text-muted-foreground">{service.customer?.user?.name}</p>
          </div>
          <Badge variant={
            service.status === 'menunggu' ? 'secondary' : 
            service.status === 'dikerjakan' ? 'default' : 'outline'
          }>
            {service.status.toUpperCase()}
          </Badge>
        </div>
        
        <div className="bg-muted/30 p-3 rounded-lg mb-4 text-sm">
          <p className="font-medium mb-1 text-xs text-muted-foreground uppercase tracking-wider">Problem</p>
          <p>{service.problemDescription}</p>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-xs text-muted-foreground">
            {format(new Date(service.createdAt), 'MMM d, h:mm a')}
          </span>
          <div className="flex gap-2">
            {service.status === 'menunggu' && (
              <Button size="sm" onClick={() => handleStatusUpdate(service.id, 'dikerjakan')}>
                Start Work
              </Button>
            )}
            {service.status === 'dikerjakan' && (
              <Button size="sm" variant="outline" className="border-green-500 text-green-600 hover:bg-green-50" onClick={() => handleStatusUpdate(service.id, 'pending_approval')}>
                <CheckCircle className="w-4 h-4 mr-2" />
                Finish
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold font-display">Workshop Orders</h1>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Wrench className="w-4 h-4" />
          <span>Active Mechanic: {user?.name}</span>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Column 1: Queue */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            <Clock className="w-4 h-4" />
            Queue ({myServices.filter(s => s.status === 'menunggu').length})
          </div>
          {myServices.filter(s => s.status === 'menunggu').map(service => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>

        {/* Column 2: In Progress */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary uppercase tracking-wider">
            <Wrench className="w-4 h-4" />
            In Progress ({myServices.filter(s => s.status === 'dikerjakan').length})
          </div>
          {myServices.filter(s => s.status === 'dikerjakan').map(service => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>

        {/* Column 3: Pending Approval */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-green-600 uppercase tracking-wider">
            <CheckCircle className="w-4 h-4" />
            Done / Pending ({myServices.filter(s => s.status === 'pending_approval').length})
          </div>
          {myServices.filter(s => s.status === 'pending_approval').map(service => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>
      </div>
    </div>
  );
}
