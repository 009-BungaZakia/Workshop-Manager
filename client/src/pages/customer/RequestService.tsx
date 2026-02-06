import { useState } from "react";
import { useCreateService } from "@/hooks/use-services";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Wrench } from "lucide-react";

export default function RequestService() {
  const [, setLocation] = useLocation();
  const createService = useCreateService();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    vehicleInfo: "",
    problemDescription: ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // In a real app, customer ID would come from the session context handled by backend
    // Since our schema requires a customerId, but frontend auth context only has User info
    // We assume backend middleware attaches the correct customer record.
    // For this mock, we send the fields and let backend handle association.
    
    createService.mutate({
      ...formData,
      customerId: 1 // Mock ID since backend usually handles this from session
    }, {
      onSuccess: () => {
        toast({ title: "Request Sent", description: "A mechanic will be assigned shortly." });
        setLocation("/customer/dashboard");
      },
      onError: () => {
        toast({ title: "Error", description: "Could not submit request.", variant: "destructive" });
      }
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="space-y-2 text-center mb-8">
        <h1 className="text-3xl font-bold font-display">Request Service</h1>
        <p className="text-muted-foreground">
          Tell us about your vehicle issues and we'll fix them.
        </p>
      </div>

      <Card className="border-primary/10 shadow-xl shadow-primary/5">
        <CardHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <Wrench className="w-5 h-5" />
            </div>
            <CardTitle>Service Details</CardTitle>
          </div>
          <CardDescription>
            Please provide accurate information to help us estimate the cost and time.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="vehicle">Vehicle Information</Label>
              <Input
                id="vehicle"
                placeholder="e.g. Toyota Avanza 2020, Silver"
                value={formData.vehicleInfo}
                onChange={e => setFormData({...formData, vehicleInfo: e.target.value})}
                required
                className="h-11"
              />
              <p className="text-xs text-muted-foreground">Include make, model, year, and color.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="problem">Problem Description</Label>
              <Textarea
                id="problem"
                placeholder="Describe what issues you are facing..."
                className="min-h-[150px] resize-none"
                value={formData.problemDescription}
                onChange={e => setFormData({...formData, problemDescription: e.target.value})}
                required
              />
            </div>

            <Button 
              type="submit" 
              className="w-full h-11 text-base shadow-lg shadow-primary/25"
              disabled={createService.isPending}
            >
              {createService.isPending ? "Submitting..." : "Submit Request"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
