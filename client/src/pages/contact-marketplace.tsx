import React, { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Header } from "@/components/layout/header";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  CreditCard, 
  ShoppingCart, 
  Truck, 
  Phone, 
  Mail, 
  MapPin,
  Check,
  Star,
  Users,
  DollarSign,
  Shield
} from "lucide-react";
import { getSubscriptionStatus } from "@/lib/subscriptionUtils";

interface CreditPackage {
  credits: number;
  pricePerCredit: number;
  totalPrice: number;
  savings?: string;
  popular?: boolean;
}

interface ContactSample {
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  state: string;
  drivers: number;
  powerUnits: number;
}

interface ProfileData {
  user: {
    contactCredits?: number;
    [key: string]: any;
  };
  subscriptions: any[];
}

interface MarketplaceStats {
  totalContacts: number;
}

interface PurchaseContactsResponse {
  contactsAdded: number;
  message: string;
}

const creditPackages: CreditPackage[] = [
  { credits: 100, pricePerCredit: 0.10, totalPrice: 10.00 },
  { credits: 1000, pricePerCredit: 0.09, totalPrice: 90.00, savings: "Save $10", popular: true },
  { credits: 2500, pricePerCredit: 0.08, totalPrice: 200.00, savings: "Save $50" },
  { credits: 5000, pricePerCredit: 0.07, totalPrice: 350.00, savings: "Save $150" },
  { credits: 10000, pricePerCredit: 0.06, totalPrice: 600.00, savings: "Save $400" }
];

const US_STATES = [
  { code: "AL", name: "Alabama" },
  { code: "AK", name: "Alaska" },
  { code: "AZ", name: "Arizona" },
  { code: "AR", name: "Arkansas" },
  { code: "CA", name: "California" },
  { code: "CO", name: "Colorado" },
  { code: "CT", name: "Connecticut" },
  { code: "DE", name: "Delaware" },
  { code: "FL", name: "Florida" },
  { code: "GA", name: "Georgia" },
  { code: "HI", name: "Hawaii" },
  { code: "ID", name: "Idaho" },
  { code: "IL", name: "Illinois" },
  { code: "IN", name: "Indiana" },
  { code: "IA", name: "Iowa" },
  { code: "KS", name: "Kansas" },
  { code: "KY", name: "Kentucky" },
  { code: "LA", name: "Louisiana" },
  { code: "ME", name: "Maine" },
  { code: "MD", name: "Maryland" },
  { code: "MA", name: "Massachusetts" },
  { code: "MI", name: "Michigan" },
  { code: "MN", name: "Minnesota" },
  { code: "MS", name: "Mississippi" },
  { code: "MO", name: "Missouri" },
  { code: "MT", name: "Montana" },
  { code: "NE", name: "Nebraska" },
  { code: "NV", name: "Nevada" },
  { code: "NH", name: "New Hampshire" },
  { code: "NJ", name: "New Jersey" },
  { code: "NM", name: "New Mexico" },
  { code: "NY", name: "New York" },
  { code: "NC", name: "North Carolina" },
  { code: "ND", name: "North Dakota" },
  { code: "OH", name: "Ohio" },
  { code: "OK", name: "Oklahoma" },
  { code: "OR", name: "Oregon" },
  { code: "PA", name: "Pennsylvania" },
  { code: "RI", name: "Rhode Island" },
  { code: "SC", name: "South Carolina" },
  { code: "SD", name: "South Dakota" },
  { code: "TN", name: "Tennessee" },
  { code: "TX", name: "Texas" },
  { code: "UT", name: "Utah" },
  { code: "VT", name: "Vermont" },
  { code: "VA", name: "Virginia" },
  { code: "WA", name: "Washington" },
  { code: "WV", name: "West Virginia" },
  { code: "WI", name: "Wisconsin" },
  { code: "WY", name: "Wyoming" }
];

const sampleContacts: ContactSample[] = [
  {
    companyName: "Midwest Freight Solutions",
    contactName: "John Smith",
    phone: "(555) 123-4567",
    email: "john@midwestfreight.com",
    state: "IL",
    drivers: 5,
    powerUnits: 8
  },
  {
    companyName: "Texas Express Hauling",
    contactName: "Maria Rodriguez",
    phone: "(555) 987-6543",
    email: "maria@texasexpress.com",
    state: "TX",
    drivers: 12,
    powerUnits: 15
  },
  {
    companyName: "Pacific Coast Transport",
    contactName: "David Chen",
    phone: "(555) 456-7890",
    email: "david@pacificcoast.com",
    state: "CA",
    drivers: 8,
    powerUnits: 10
  }
];

export default function ContactMarketplace() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedCredits, setSelectedCredits] = useState<number | null>(null);
  const [contactFilters, setContactFilters] = useState({
    phoneGuarantee: false,
    emailGuarantee: false,
    stateSpecific: "",
    quantity: 10
  });

  const { data: profileData } = useQuery<ProfileData>({
    queryKey: ["/api/profile"],
  });

  const { data: marketplaceStats } = useQuery<MarketplaceStats>({
    queryKey: ["/api/marketplace/stats"],
  });

  const purchaseCreditsMutation = useMutation({
    mutationFn: async ({ credits }: { credits: number }) => {
      return await apiRequest("POST", "/api/marketplace/purchase-credits", { credits });
    },
    onSuccess: () => {
      toast({
        title: "Credits Purchased",
        description: "Credits have been added to your account successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      setSelectedCredits(null);
    },
    onError: (error) => {
      toast({
        title: "Purchase Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const purchaseContactsMutation = useMutation({
    mutationFn: async (purchaseData: any) => {
      return await apiRequest("POST", "/api/marketplace/purchase-contacts", purchaseData);
    },
    onSuccess: (data: PurchaseContactsResponse) => {
      toast({
        title: "Contacts Purchased",
        description: `${data.contactsAdded} new contacts have been added to your CRM prospects.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/prospects"] });
    },
    onError: (error) => {
      toast({
        title: "Purchase Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const { hasDispatchAccess, hasCRMAccess } = getSubscriptionStatus(profileData?.subscriptions || []);

  // Allow admin users to access marketplace regardless of subscription
  const isAdmin = user?.role === 'admin';
  const canAccessMarketplace = hasCRMAccess || isAdmin;

  if (!canAccessMarketplace) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <PageHeader />
        <main className="container mx-auto px-6 py-8">
          <Card className="max-w-2xl mx-auto text-center">
            <CardHeader>
              <CardTitle>CRM Access Required</CardTitle>
              <CardDescription>
                The Contact Marketplace requires an active CRM subscription to purchase contacts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => window.location.href = '/subscribe'}>
                Upgrade to CRM
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const calculateContactCost = () => {
    let baseCost = contactFilters.quantity * 0.10; // Base price per contact
    let additionalCosts = 0;
    
    if (contactFilters.phoneGuarantee) additionalCosts += contactFilters.quantity * 0.05;
    if (contactFilters.emailGuarantee) additionalCosts += contactFilters.quantity * 0.05;
    if (contactFilters.stateSpecific && contactFilters.stateSpecific !== "ENABLED") additionalCosts += contactFilters.quantity * 0.05;
    
    return baseCost + additionalCosts;
  };

  const handlePurchaseCredits = (credits: number) => {
    purchaseCreditsMutation.mutate({ credits });
  };

  const handlePurchaseContacts = () => {
    const totalCost = calculateContactCost();
    const creditsNeeded = Math.ceil(totalCost * 10); // Convert dollars to credits (10 credits = $1)
    
    if ((profileData?.user?.contactCredits || 0) < creditsNeeded) {
      toast({
        title: "Insufficient Credits",
        description: `You need ${creditsNeeded} credits but only have ${profileData?.user?.contactCredits || 0} credits.`,
        variant: "destructive",
      });
      return;
    }

    purchaseContactsMutation.mutate({
      quantity: contactFilters.quantity,
      phoneGuarantee: contactFilters.phoneGuarantee,
      emailGuarantee: contactFilters.emailGuarantee,
      stateSpecific: contactFilters.stateSpecific || null,
      totalCost: creditsNeeded
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHeader />
      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Contact Marketplace</h1>
          <p className="text-muted-foreground mt-2">
            Purchase verified owner operator contacts for your CRM
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Your Credits</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {profileData?.user?.contactCredits || 0}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Available Contacts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {marketplaceStats?.totalContacts?.toLocaleString() || "469,527+"}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">States Covered</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">50</div>
              <p className="text-xs text-muted-foreground">US states</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Small Fleets</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">&lt;5</div>
              <p className="text-xs text-muted-foreground">drivers each</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="purchase-credits" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="purchase-credits">Purchase Credits</TabsTrigger>
            <TabsTrigger value="buy-contacts">Buy Contacts</TabsTrigger>
            <TabsTrigger value="samples">Sample Data</TabsTrigger>
          </TabsList>

          {/* Purchase Credits Tab */}
          <TabsContent value="purchase-credits" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {creditPackages.map((pkg, index) => (
                <Card 
                  key={index} 
                  className={`relative cursor-pointer transition-all hover:shadow-lg ${
                    pkg.popular ? 'ring-2 ring-primary border-primary' : ''
                  } ${selectedCredits === pkg.credits ? 'bg-primary/5' : ''}`}
                  onClick={() => setSelectedCredits(pkg.credits)}
                >
                  {pkg.popular && (
                    <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2">
                      Most Popular
                    </Badge>
                  )}
                  <CardHeader className="text-center pb-2">
                    <CardTitle className="text-lg">{pkg.credits.toLocaleString()}</CardTitle>
                    <CardDescription>Credits</CardDescription>
                  </CardHeader>
                  <CardContent className="text-center space-y-2">
                    <div className="text-2xl font-bold">${pkg.totalPrice.toFixed(2)}</div>
                    <div className="text-sm text-muted-foreground">
                      ${pkg.pricePerCredit.toFixed(2)} per credit
                    </div>
                    {pkg.savings && (
                      <Badge variant="secondary" className="text-xs">
                        {pkg.savings}
                      </Badge>
                    )}
                    <Button 
                      className="w-full mt-4" 
                      variant={selectedCredits === pkg.credits ? "default" : "outline"}
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePurchaseCredits(pkg.credits);
                      }}
                      disabled={purchaseCreditsMutation.isPending}
                    >
                      {purchaseCreditsMutation.isPending ? "Processing..." : "Purchase"}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Buy Contacts Tab */}
          <TabsContent value="buy-contacts" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Contact Selection */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <ShoppingCart className="w-5 h-5" />
                    <span>Select Contacts</span>
                  </CardTitle>
                  <CardDescription>
                    Choose quantity and optional filters for your contact purchase
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <Label htmlFor="quantity">Number of Contacts</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min="1"
                      max="1000"
                      value={contactFilters.quantity}
                      onChange={(e) => setContactFilters(prev => ({
                        ...prev,
                        quantity: parseInt(e.target.value) || 1
                      }))}
                      className="mt-1"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Base cost: $0.10 per contact
                    </p>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-medium">Optional Filters (+$0.05 each)</h4>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="phone-guarantee"
                        checked={contactFilters.phoneGuarantee}
                        onCheckedChange={(checked) => setContactFilters(prev => ({
                          ...prev,
                          phoneGuarantee: checked as boolean
                        }))}
                      />
                      <Label htmlFor="phone-guarantee" className="flex items-center space-x-2">
                        <Phone className="w-4 h-4" />
                        <span>Phone Number Guarantee</span>
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="email-guarantee"
                        checked={contactFilters.emailGuarantee}
                        onCheckedChange={(checked) => setContactFilters(prev => ({
                          ...prev,
                          emailGuarantee: checked as boolean
                        }))}
                      />
                      <Label htmlFor="email-guarantee" className="flex items-center space-x-2">
                        <Mail className="w-4 h-4" />
                        <span>Email Address Guarantee</span>
                      </Label>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="state-specific"
                          checked={!!contactFilters.stateSpecific}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              // When checking the box, show the dropdown but don't set a value yet
                              setContactFilters(prev => ({ ...prev, stateSpecific: "ENABLED" }));
                            } else {
                              // When unchecking, clear the selection
                              setContactFilters(prev => ({ ...prev, stateSpecific: "" }));
                            }
                          }}
                        />
                        <Label htmlFor="state-specific" className="flex items-center space-x-2">
                          <MapPin className="w-4 h-4" />
                          <span>State Specific</span>
                        </Label>
                      </div>
                      {contactFilters.stateSpecific && (
                        <div className="ml-6">
                          <Select
                            value={contactFilters.stateSpecific === "ENABLED" ? "" : contactFilters.stateSpecific}
                            onValueChange={(value) => setContactFilters(prev => ({
                              ...prev,
                              stateSpecific: value
                            }))}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select a state" />
                            </SelectTrigger>
                            <SelectContent className="max-h-60">
                              {US_STATES.map((state) => (
                                <SelectItem key={state.code} value={state.code}>
                                  {state.name} ({state.code})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Purchase Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <CreditCard className="w-5 h-5" />
                    <span>Purchase Summary</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>{contactFilters.quantity} contacts</span>
                      <span>${(contactFilters.quantity * 0.10).toFixed(2)}</span>
                    </div>
                    
                    {contactFilters.phoneGuarantee && (
                      <div className="flex justify-between text-sm">
                        <span>Phone guarantee</span>
                        <span>+${(contactFilters.quantity * 0.05).toFixed(2)}</span>
                      </div>
                    )}
                    
                    {contactFilters.emailGuarantee && (
                      <div className="flex justify-between text-sm">
                        <span>Email guarantee</span>
                        <span>+${(contactFilters.quantity * 0.05).toFixed(2)}</span>
                      </div>
                    )}
                    
                    {contactFilters.stateSpecific && contactFilters.stateSpecific !== "ENABLED" && (
                      <div className="flex justify-between text-sm">
                        <span>State specific ({contactFilters.stateSpecific})</span>
                        <span>+${(contactFilters.quantity * 0.05).toFixed(2)}</span>
                      </div>
                    )}
                    
                    <hr />
                    <div className="flex justify-between font-semibold">
                      <span>Total Cost</span>
                      <span>${calculateContactCost().toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>Credits needed</span>
                      <span>{Math.ceil(calculateContactCost() * 10)} credits</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Your credits</span>
                      <span className={
                        (profileData?.user?.contactCredits || 0) >= Math.ceil(calculateContactCost() * 10)
                          ? "text-green-600"
                          : "text-red-600"
                      }>
                        {profileData?.user?.contactCredits || 0} credits
                      </span>
                    </div>
                  </div>

                  <Button 
                    className="w-full" 
                    onClick={handlePurchaseContacts}
                    disabled={
                      purchaseContactsMutation.isPending || 
                      (profileData?.user?.contactCredits || 0) < Math.ceil(calculateContactCost() * 10)
                    }
                  >
                    {purchaseContactsMutation.isPending ? "Processing..." : "Purchase Contacts"}
                  </Button>

                  {(profileData?.user?.contactCredits || 0) < Math.ceil(calculateContactCost() * 10) && (
                    <p className="text-sm text-red-600 text-center">
                      Insufficient credits. Purchase more credits first.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Sample Data Tab */}
          <TabsContent value="samples" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Users className="w-5 h-5" />
                  <span>Sample Owner Operator Contacts</span>
                </CardTitle>
                <CardDescription>
                  Here's what you can expect from our verified contact database
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  {sampleContacts.map((contact, index) => (
                    <Card key={index} className="border-muted">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg flex items-center space-x-2">
                          <Truck className="w-4 h-4" />
                          <span>{contact.companyName}</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <Users className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">{contact.contactName}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Phone className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">{contact.phone}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Mail className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">{contact.email}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <MapPin className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">{contact.state} • {contact.drivers} Drivers • {contact.powerUnits} Trucks</span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="text-center">
                    <CardHeader>
                      <Check className="w-8 h-8 text-green-600 mx-auto" />
                      <CardTitle className="text-lg">Verified Data</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">
                        All contacts are verified for accuracy and active status
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="text-center">
                    <CardHeader>
                      <Shield className="w-8 h-8 text-blue-600 mx-auto" />
                      <CardTitle className="text-lg">No Duplicates</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">
                        Smart filtering ensures you never receive duplicate contacts
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="text-center">
                    <CardHeader>
                      <Star className="w-8 h-8 text-yellow-600 mx-auto" />
                      <CardTitle className="text-lg">Fresh Leads</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">
                        Regularly updated database with fresh opportunities
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}