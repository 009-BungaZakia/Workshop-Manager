import { useServices } from "@/hooks/use-services";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Car, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function CustomerDashboard() {
  const { user } = useAuth();
  const { data: services, isLoading } = useServices();

  // Filter services for this customer (in a real app, backend would filter)
  const myServices = services?.filter(s => s.customer.userId === user?.id) || [];
  const activeService = myServices.find(s => !['selesai', 'rejected'].includes(s.status));
  const history = myServices.filter(s => ['selesai', 'rejected'].includes(s.status));

  // Mock points
  const points = 120;

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'selesai': return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'dikerjakan': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'menunggu': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      default: return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-display">My Dashboard</h1>
          <p className="text-muted-foreground">Manage your vehicle services and points</p>
        </div>
        <div className="flex items-center gap-4 bg-primary/5 px-4 py-2 rounded-xl border border-primary/10">
          <div className="text-sm font-medium text-muted-foreground">Your Points</div>
          <div className="text-2xl font-bold text-primary">{points} pts</div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Active Service Card */}
        <Card className="border-primary/20 shadow-lg shadow-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Car className="w-5 h-5 text-primary" />
              Current Service Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activeService ? (
              <div className="space-y-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-lg">{activeService.vehicleInfo}</h3>
                    <p className="text-sm text-muted-foreground">{activeService.problemDescription}</p>
                  </div>
                  <Badge variant="outline" className={getStatusColor(activeService.status)}>
                    {activeService.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Estimated Cost</span>
                    <span className="font-medium">Rp {Number(activeService.estimatedCost).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Started Date</span>
                    <span className="font-medium">
                      {activeService.createdAt && format(new Date(activeService.createdAt), 'PP')}
                    </span>
                  </div>
                </div>

                {/* Progress Indicator */}
                <div className="relative pt-4">
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary transition-all duration-500"
                      style={{ 
                        width: activeService.status === 'menunggu' ? '10%' :
                               activeService.status === 'dikerjakan' ? '50%' :
                               activeService.status === 'pending_approval' ? '80%' : '100%'
                      }}
                    />
                  </div>
                  <p className="text-xs text-center mt-2 text-muted-foreground">
                    {activeService.status === 'menunggu' ? 'Mechanic assigned, waiting to start.' :
                     activeService.status === 'dikerjakan' ? 'Work in progress.' :
                     activeService.status === 'pending_approval' ? 'Waiting for final check.' : 'Completed'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 space-y-4">
                <div className="p-4 bg-muted rounded-full w-16 h-16 mx-auto flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-muted-foreground" />
                </div>
                <div>
                  <h3 className="font-medium">No active services</h3>
                  <p className="text-sm text-muted-foreground">Your vehicle is running smoothly!</p>
                </div>
                <Link href="/customer/request-service">
                  <Button>Request Service</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-muted-foreground" />
              Service History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {history.length > 0 ? (
              <div className="space-y-4">
                {history.map(item => (
                  <div key={item.id} className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
                    <div>
                      <p className="font-medium text-sm">{item.vehicleInfo}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.createdAt && format(new Date(item.createdAt), 'PP')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-sm">Rp {Number(item.finalCost).toLocaleString()}</p>
                      <Badge variant="secondary" className="text-[10px] h-5">Completed</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground text-sm">
                No service history available
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
