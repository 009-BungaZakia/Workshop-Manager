import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md mx-auto shadow-xl">
        <CardContent className="pt-6 text-center space-y-6">
          <div className="flex justify-center">
            <AlertCircle className="h-12 w-12 text-destructive" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-2xl font-bold font-display text-gray-900">
              Page Not Found
            </h1>
            <p className="text-gray-500">
              The page you are looking for doesn't exist or has been moved.
            </p>
          </div>

          <Link href="/login">
            <Button className="w-full">
              Return to Login
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
