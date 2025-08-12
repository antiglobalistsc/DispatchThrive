import { useStripe, Elements, PaymentElement, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useEffect, useState } from 'react';
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, CreditCard } from "lucide-react";

// Make sure to call `loadStripe` outside of a component's render to avoid
// recreating the `Stripe` object on every render.
if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
  throw new Error('Missing required Stripe key: VITE_STRIPE_PUBLIC_KEY');
}
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

const SubscribeForm = ({ plan }: { plan: string }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    if (!stripe || !elements) {
      setIsProcessing(false);
      return;
    }

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: window.location.origin,
      },
    });

    if (error) {
      toast({
        title: "Payment Failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Payment Successful",
        description: "Your subscription is now active!",
      });
    }
    
    setIsProcessing(false);
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          <CardTitle>Subscribe to {plan}</CardTitle>
        </div>
        <CardDescription>Complete your subscription to continue using DispatchThrive</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <PaymentElement />
          <Button 
            type="submit" 
            className="w-full" 
            disabled={!stripe || isProcessing}
          >
            {isProcessing ? "Processing..." : `Subscribe to ${plan}`}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

const PlanCard = ({ 
  title, 
  price, 
  description, 
  features, 
  planType, 
  onSelect,
  isPopular = false 
}: {
  title: string;
  price: string;
  description: string;
  features: string[];
  planType: string;
  onSelect: (plan: string) => void;
  isPopular?: boolean;
}) => (
  <Card className={`relative ${isPopular ? 'border-primary shadow-lg' : ''}`}>
    {isPopular && (
      <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2">
        Most Popular
      </Badge>
    )}
    <CardHeader>
      <CardTitle className="text-xl">{title}</CardTitle>
      <div className="text-3xl font-bold">${price}<span className="text-sm text-muted-foreground">/month</span></div>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
    <CardContent className="space-y-4">
      <ul className="space-y-2">
        {features.map((feature, index) => (
          <li key={index} className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            <span className="text-sm">{feature}</span>
          </li>
        ))}
      </ul>
      <Button 
        onClick={() => onSelect(planType)} 
        className="w-full"
        variant={isPopular ? "default" : "outline"}
      >
        Select {title}
      </Button>
    </CardContent>
  </Card>
);

export default function Subscribe() {
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState("");

  const plans = [
    {
      title: "Operations",
      price: "49",
      description: "Perfect for dispatch operations",
      features: [
        "Manage unlimited owner operators",
        "Track loads and documents",
        "Client portal access",
        "Revenue reporting",
        "SMS messaging"
      ],
      planType: "operations"
    },
    {
      title: "CRM",
      price: "39", 
      description: "Build your carrier network",
      features: [
        "Prospect management",
        "Carrier database",
        "Contact marketplace access",
        "Lead tracking",
        "Communication tools"
      ],
      planType: "crm"
    },
    {
      title: "Complete",
      price: "79",
      description: "Full platform access",
      features: [
        "All Operations features",
        "All CRM features", 
        "Priority support",
        "Advanced analytics",
        "Custom integrations"
      ],
      planType: "complete",
      isPopular: true
    }
  ];

  const handlePlanSelect = async (planType: string) => {
    setSelectedPlan(planType);
    
    try {
      const response = await apiRequest("POST", "/api/create-subscription", { plan: planType });
      const data = await response.json();
      setClientSecret(data.clientSecret);
    } catch (error) {
      console.error("Error creating subscription:", error);
    }
  };

  if (selectedPlan && !clientSecret) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (selectedPlan && clientSecret) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Elements stripe={stripePromise} options={{ clientSecret }}>
          <SubscribeForm plan={selectedPlan} />
        </Elements>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted p-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-4">Choose Your Plan</h1>
          <p className="text-xl text-muted-foreground">
            Select the perfect plan for your dispatch business
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-6">
          {plans.map((plan, index) => (
            <PlanCard
              key={index}
              {...plan}
              onSelect={handlePlanSelect}
            />
          ))}
        </div>
        
        <div className="text-center mt-8 text-sm text-muted-foreground">
          <p>All plans include 30-day free trial • Cancel anytime • No setup fees</p>
        </div>
      </div>
    </div>
  );
}