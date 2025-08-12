import React, { useState } from "react";
import { useAuth } from "@/hooks/useAuth";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Header } from "@/components/layout/header";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { 
  User, 
  Shield, 
  CreditCard, 
  Users as UsersIcon, 
  Crown,
  Plus,
  Calendar,
  DollarSign,
  Settings,
  Package,
  UserCog,
  Upload,
  Database,
  Search,
  Clock,
  Star,
  Building2,
  Truck
} from "lucide-react";
import type { User as UserType, UserSubscription, ContactPurchase } from "@shared/schema";

interface ProfileData {
  user: UserType;
  subscriptions: UserSubscription[];
  contactPurchases: ContactPurchase[];
  allUsers?: UserType[]; // Only for admins
}

const profileFormSchema = z.object({
  businessName: z.string().optional(),
});

export default function Profile() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  
  // Check for admin tab in URL params
  const urlParams = new URLSearchParams(window.location.search);
  const initialTab = urlParams.get('tab') || 'account';
  const [activeTab, setActiveTab] = useState(initialTab);

  // User search state
  const [userSearchEmail, setUserSearchEmail] = useState("");
  const [searchedUser, setSearchedUser] = useState<UserType | null>(null);

  const { data: profileData, isLoading } = useQuery<ProfileData>({
    queryKey: ["/api/profile"],
  });

  const form = useForm<z.infer<typeof profileFormSchema>>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      businessName: profileData?.user?.businessName || "",
    },
  });

  // Update form when data loads
  React.useEffect(() => {
    if (profileData?.user) {
      form.reset({
        businessName: profileData.user.businessName || "",
      });
    }
  }, [profileData, form]);

  const updateUserRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      await apiRequest("PATCH", `/api/admin/users/${userId}/role`, { role });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "User role updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createSubscriptionMutation = useMutation({
    mutationFn: async (subscriptionData: { subscriptionType: string; billingCycle: string }) => {
      const response = await apiRequest("POST", "/api/subscriptions", subscriptionData);
      return response.json();
    },
    onSuccess: (data) => {
      // Redirect to Stripe checkout
      window.location.href = data.checkoutUrl;
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const purchaseContactsMutation = useMutation({
    mutationFn: async ({ contactCount }: { contactCount: number }) => {
      const response = await apiRequest("POST", "/api/contacts/purchase", { contactCount });
      return response.json();
    },
    onSuccess: (data) => {
      // Redirect to Stripe checkout
      window.location.href = data.checkoutUrl;
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubscriptionPurchase = (subscriptionType: string, billingCycle: string) => {
    createSubscriptionMutation.mutate({ subscriptionType, billingCycle });
  };

  const handleContactPurchase = (contactCount: number) => {
    purchaseContactsMutation.mutate({ contactCount });
  };

  // Admin privilege mutations
  const grantSubscriptionMutation = useMutation({
    mutationFn: async ({ userId, subscriptionType }: { userId: string; subscriptionType: string }) => {
      await apiRequest("POST", "/api/admin/grant-subscription", { userId, subscriptionType });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Free subscription granted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });



  const toggleFullAccessMutation = useMutation({
    mutationFn: async ({ userId, fullAccess }: { userId: string; fullAccess: boolean }) => {
      await apiRequest("POST", "/api/admin/toggle-full-access", { userId, fullAccess });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Full access updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (profileData: z.infer<typeof profileFormSchema>) => {
      await apiRequest("PATCH", "/api/profile", profileData);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // User search mutation
  const searchUserMutation = useMutation({
    mutationFn: async (email: string) => {
      const response = await apiRequest("GET", `/api/admin/users/search?email=${encodeURIComponent(email)}`);
      return response.json();
    },
    onSuccess: (userData) => {
      setSearchedUser(userData);
      toast({
        title: "User Found",
        description: `Found user: ${userData.firstName} ${userData.lastName}`,
      });
    },
    onError: (error) => {
      setSearchedUser(null);
      toast({
        title: "User Not Found",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Grant temporary access mutation
  const grantTrialMutation = useMutation({
    mutationFn: async ({ userId, accessType, days }: { userId: string; accessType: string; days: number }) => {
      await apiRequest("POST", `/api/admin/users/${userId}/grant-trial`, { accessType, days });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Temporary access granted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      if (searchedUser) {
        searchUserMutation.mutate(searchedUser.email);
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Grant credits mutation
  const grantCreditsMutation = useMutation({
    mutationFn: async ({ userId, credits }: { userId: string; credits: number }) => {
      await apiRequest("POST", `/api/admin/users/${userId}/grant-credits`, { credits });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Credits granted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      if (searchedUser) {
        searchUserMutation.mutate(searchedUser.email);
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleRoleChange = (userId: string, role: string) => {
    updateUserRoleMutation.mutate({ userId, role });
  };

  const handleUserSearch = () => {
    if (userSearchEmail.trim()) {
      searchUserMutation.mutate(userSearchEmail.trim());
    }
  };

  const handleGrantCredits = (userId: string, credits: number) => {
    grantCreditsMutation.mutate({ userId, credits });
  };

  const handleGrantTrial = (userId: string, accessType: string, days: number) => {
    grantTrialMutation.mutate({ userId, accessType, days });
  };

  const handleRoleUpdate = (userId: string, role: string) => {
    updateUserRoleMutation.mutate({ userId, role });
  };

  const handleGrantOperations = (userId: string) => {
    grantTrialMutation.mutate({ userId, accessType: 'operations', days: 9999 }); // Permanent access
  };

  const handleGrantCRM = (userId: string) => {
    grantTrialMutation.mutate({ userId, accessType: 'crm', days: 9999 }); // Permanent access
  };

  const handleGrantComplete = (userId: string) => {
    grantTrialMutation.mutate({ userId, accessType: 'both', days: 9999 }); // Permanent complete access
  };

  const onProfileSubmit = (data: z.infer<typeof profileFormSchema>) => {
    updateProfileMutation.mutate(data);
  };

  const getInitials = (firstName?: string, lastName?: string) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase() || 'U';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <PageHeader />
        <main className="p-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-48 bg-gray-200 dark:bg-gray-700 rounded"></div>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  const isAdmin = profileData?.user?.role === "admin";
  const hasDispatchAccess = profileData?.subscriptions?.some(s => 
    s.status === "active" && (s.subscriptionType === "dispatch" || s.subscriptionType === "both")
  );
  const hasCRMAccess = profileData?.subscriptions?.some(s => 
    s.status === "active" && (s.subscriptionType === "crm" || s.subscriptionType === "both")
  );

  const subscriptionPricing = {
    dispatch: { monthly: 49.99, yearly: 499.99 },
    crm: { monthly: 39.99, yearly: 399.99 },
    both: { monthly: 79.99, yearly: 799.99 }, // 10% discount for both
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHeader />
      <main className="p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Profile</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage your account settings and subscriptions
            </p>
          </div>
          {isAdmin && (
            <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300">
              <Crown className="w-4 h-4 mr-1" />
              Admin
            </Badge>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className={`grid w-full ${isAdminAccount ? 'grid-cols-5' : 'grid-cols-3'}`}>
            <TabsTrigger value="account">Account</TabsTrigger>
            <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
            <TabsTrigger value="contacts">Contact Credits</TabsTrigger>
            {isAdminAccount && <TabsTrigger value="admin">Admin Panel</TabsTrigger>}
            {isAdminAccount && <TabsTrigger value="users">User Management</TabsTrigger>}
          </TabsList>

          <TabsContent value="account" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <User className="w-5 h-5" />
                  <span>Account Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>First Name</Label>
                    <Input value={profileData?.user?.firstName || ""} disabled />
                  </div>
                  <div>
                    <Label>Last Name</Label>
                    <Input value={profileData?.user?.lastName || ""} disabled />
                  </div>
                </div>
                <div>
                  <Label>Email</Label>
                  <Input value={profileData?.user?.email || ""} disabled />
                </div>
                <div>
                  <Label>Account Type</Label>
                  <div className="flex items-center space-x-2">
                    <Badge variant={isAdmin ? "default" : "secondary"}>
                      {isAdmin ? "Administrator" : "User"}
                    </Badge>
                    {isAdmin && <Crown className="w-4 h-4 text-yellow-500" />}
                  </div>
                </div>
                <div>
                  <Label>Member Since</Label>
                  <Input 
                    value={new Date(profileData?.user?.createdAt || "").toLocaleDateString()} 
                    disabled 
                  />
                </div>
              </CardContent>
            </Card>

            {/* Business Profile */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Settings className="w-5 h-5" />
                  <span>Business Profile</span>
                </CardTitle>
                <CardDescription>
                  Customize how your business appears in the application
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onProfileSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="businessName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Business Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter your business name" {...field} />
                          </FormControl>
                          <FormDescription>
                            This will appear prominently above the navigation and on all documents
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button 
                      type="submit" 
                      disabled={updateProfileMutation.isPending}
                      className="w-full sm:w-auto"
                    >
                      {updateProfileMutation.isPending ? "Updating..." : "Update Profile"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subscriptions" className="space-y-6">
            {/* Current Subscriptions */}
            {profileData?.subscriptions && profileData.subscriptions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Current Subscriptions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {profileData.subscriptions.map((subscription) => (
                      <div key={subscription.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <Package className="w-4 h-4" />
                            <span className="font-medium capitalize">{subscription.subscriptionType}</span>
                            <Badge variant={subscription.status === "active" ? "default" : "secondary"}>
                              {subscription.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            ${subscription.monthlyPrice} / {subscription.billingCycle}
                          </p>
                          {subscription.currentPeriodEnd && (
                            <p className="text-xs text-muted-foreground">
                              Next billing: {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <Button variant="outline" size="sm">
                          Manage
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Available Plans */}
            <Card>
              <CardHeader>
                <CardTitle>Available Plans</CardTitle>
                <CardDescription>
                  Choose the plan that best fits your business needs
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Dispatch Plan */}
                  <div className="border rounded-lg p-6 space-y-4">
                    <div className="text-center">
                      <h3 className="text-lg font-semibold">Dispatch Operations</h3>
                      <p className="text-sm text-muted-foreground">
                        Manage loads, clients, and dispatch operations
                      </p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">${subscriptionPricing.dispatch.monthly}</div>
                      <div className="text-sm text-muted-foreground">per month</div>
                      <div className="text-xs text-muted-foreground">
                        or ${subscriptionPricing.dispatch.yearly}/year (2 months free)
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Button 
                        className="w-full" 
                        onClick={() => handleSubscriptionPurchase("dispatch", "monthly")}
                        disabled={hasDispatchAccess}
                      >
                        {hasDispatchAccess ? "Active" : "Subscribe Monthly"}
                      </Button>
                      <Button 
                        variant="outline" 
                        className="w-full" 
                        onClick={() => handleSubscriptionPurchase("dispatch", "yearly")}
                        disabled={hasDispatchAccess}
                      >
                        Subscribe Yearly
                      </Button>
                    </div>
                  </div>

                  {/* CRM Plan */}
                  <div className="border rounded-lg p-6 space-y-4">
                    <div className="text-center">
                      <h3 className="text-lg font-semibold">CRM System</h3>
                      <p className="text-sm text-muted-foreground">
                        Manage prospects, carriers, and contacts
                      </p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">${subscriptionPricing.crm.monthly}</div>
                      <div className="text-sm text-muted-foreground">per month</div>
                      <div className="text-xs text-muted-foreground">
                        or ${subscriptionPricing.crm.yearly}/year (2 months free)
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Button 
                        className="w-full" 
                        onClick={() => handleSubscriptionPurchase("crm", "monthly")}
                        disabled={hasCRMAccess}
                      >
                        {hasCRMAccess ? "Active" : "Subscribe Monthly"}
                      </Button>
                      <Button 
                        variant="outline" 
                        className="w-full" 
                        onClick={() => handleSubscriptionPurchase("crm", "yearly")}
                        disabled={hasCRMAccess}
                      >
                        Subscribe Yearly
                      </Button>
                    </div>
                  </div>

                  {/* Both Plans */}
                  <div className="border rounded-lg p-6 space-y-4 bg-primary/5 border-primary">
                    <div className="text-center">
                      <div className="flex items-center justify-center space-x-1">
                        <h3 className="text-lg font-semibold">Complete Suite</h3>
                        <Badge>Best Value</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Full access to both Dispatch and CRM
                      </p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">${subscriptionPricing.both.monthly}</div>
                      <div className="text-sm text-muted-foreground">per month</div>
                      <div className="text-xs text-muted-foreground">
                        or ${subscriptionPricing.both.yearly}/year (2 months free)
                      </div>
                      <div className="text-xs text-green-600 font-medium">Save 10%</div>
                    </div>
                    <div className="space-y-2">
                      <Button 
                        className="w-full" 
                        onClick={() => handleSubscriptionPurchase("both", "monthly")}
                        disabled={hasDispatchAccess && hasCRMAccess}
                      >
                        {hasDispatchAccess && hasCRMAccess ? "Active" : "Subscribe Monthly"}
                      </Button>
                      <Button 
                        variant="outline" 
                        className="w-full" 
                        onClick={() => handleSubscriptionPurchase("both", "yearly")}
                        disabled={hasDispatchAccess && hasCRMAccess}
                      >
                        Subscribe Yearly
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="contacts" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Current Credits */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <UsersIcon className="w-5 h-5" />
                    <span>Contact Credits</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary">
                      {profileData?.user?.contactCredits || 0}
                    </div>
                    <p className="text-sm text-muted-foreground">Available Credits</p>
                  </div>
                </CardContent>
              </Card>

              {/* Purchase Credits */}
              <Card>
                <CardHeader>
                  <CardTitle>Purchase Contact Credits</CardTitle>
                  <CardDescription>
                    Access owner operator contact information at $0.10 per contact
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <Button 
                      variant="outline" 
                      onClick={() => handleContactPurchase(100)}
                      disabled={!hasCRMAccess}
                    >
                      100 Credits - $10
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => handleContactPurchase(500)}
                      disabled={!hasCRMAccess}
                    >
                      500 Credits - $50
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => handleContactPurchase(1000)}
                      disabled={!hasCRMAccess}
                    >
                      1,000 Credits - $100
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => handleContactPurchase(5000)}
                      disabled={!hasCRMAccess}
                    >
                      5,000 Credits - $500
                    </Button>
                  </div>
                  {!hasCRMAccess && (
                    <p className="text-sm text-muted-foreground text-center">
                      CRM subscription required to purchase contacts
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Purchase History */}
            {profileData?.contactPurchases && profileData.contactPurchases.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Purchase History</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {profileData.contactPurchases.map((purchase) => (
                      <div key={purchase.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <DollarSign className="w-4 h-4" />
                            <span className="font-medium">{purchase.contactCount} contacts</span>
                            <Badge variant={purchase.status === "completed" ? "default" : "secondary"}>
                              {purchase.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            ${purchase.totalAmount} at ${purchase.pricePerContact} each
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {purchase.createdAt ? new Date(purchase.createdAt).toLocaleDateString() : 'N/A'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>


            <TabsContent value="users" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Shield className="w-5 h-5" />
                    <span>User Management</span>
                  </CardTitle>
                  <CardDescription>
                    Search and manage user accounts with flexible access controls
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Search and Add User */}
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <Label htmlFor="userSearch">Search by Email</Label>
                      <div className="relative">
                        <Input
                          id="userSearch"
                          type="email"
                          placeholder="Enter user email address..."
                          value={userSearchEmail}
                          onChange={(e) => setUserSearchEmail(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && handleUserSearch()}
                        />
                        <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                    <div className="flex items-end">
                      <Button 
                        onClick={handleUserSearch} 
                        disabled={!userSearchEmail.trim() || searchUserMutation.isPending}
                      >
                        {searchUserMutation.isPending ? "Searching..." : "Search User"}
                      </Button>
                    </div>
                  </div>

                  {/* Search Results */}
                  {searchedUser && (
                    <Card className="border-2 border-primary/20">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg">User Found</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between mb-6">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-semibold">
                              {getInitials(searchedUser.firstName, searchedUser.lastName)}
                            </div>
                            <div>
                              <p className="font-medium text-lg">{searchedUser.firstName} {searchedUser.lastName}</p>
                              <p className="text-muted-foreground">{searchedUser.email}</p>
                              <div className="flex items-center gap-2 mt-2">
                                <Badge variant={searchedUser.role === 'admin' ? 'default' : 'secondary'}>
                                  {searchedUser.role}
                                </Badge>
                                <Badge variant={searchedUser.operationsAccess === 'active' ? 'default' : 'secondary'}>
                                  Ops: {searchedUser.operationsAccess || 'none'}
                                </Badge>
                                <Badge variant={searchedUser.crmAccess === 'active' ? 'default' : 'secondary'}>
                                  CRM: {searchedUser.crmAccess || 'none'}
                                </Badge>
                                <Badge variant="outline">
                                  Credits: {searchedUser.contactCredits || 0}
                                </Badge>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Access Grant Options */}
                        <div className="space-y-4">
                          <h4 className="font-medium">Grant Access</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {/* Role Management */}
                            <Button
                              variant="outline"
                              onClick={() => handleRoleUpdate(searchedUser.id, searchedUser.role === 'admin' ? 'user' : 'admin')}
                              className="justify-start"
                              disabled={updateUserRoleMutation.isPending}
                            >
                              <Shield className="h-4 w-4 mr-2" />
                              {searchedUser.role === 'admin' ? 'Remove Admin' : 'Make Admin'}
                            </Button>
                            
                            {/* Operations Access */}
                            <Button
                              variant="outline"
                              onClick={() => handleGrantOperations(searchedUser.id)}
                              className="justify-start"
                              disabled={grantTrialMutation.isPending}
                            >
                              <Truck className="h-4 w-4 mr-2" />
                              Grant Operations
                            </Button>
                            
                            {/* CRM Access */}
                            <Button
                              variant="outline"
                              onClick={() => handleGrantCRM(searchedUser.id)}
                              className="justify-start"
                              disabled={grantTrialMutation.isPending}
                            >
                              <Building2 className="h-4 w-4 mr-2" />
                              Grant CRM
                            </Button>
                            
                            {/* Credits Dropdown */}
                            <div className="relative">
                              <Button variant="outline" className="justify-start w-full" disabled={grantCreditsMutation.isPending}>
                                <CreditCard className="h-4 w-4 mr-2" />
                                Grant Credits
                              </Button>
                              <div className="absolute top-full left-0 w-full mt-1 bg-background border rounded-md shadow-lg z-10 hidden group-hover:block">
                                <Button
                                  variant="ghost"
                                  className="w-full justify-start"
                                  onClick={() => handleGrantCredits(searchedUser.id, 100)}
                                >
                                  100 Credits ($10)
                                </Button>
                                <Button
                                  variant="ghost"
                                  className="w-full justify-start"
                                  onClick={() => handleGrantCredits(searchedUser.id, 500)}
                                >
                                  500 Credits ($50)
                                </Button>
                                <Button
                                  variant="ghost"
                                  className="w-full justify-start"
                                  onClick={() => handleGrantCredits(searchedUser.id, 1000)}
                                >
                                  1,000 Credits ($100)
                                </Button>
                                <Button
                                  variant="ghost"
                                  className="w-full justify-start"
                                  onClick={() => handleGrantCredits(searchedUser.id, 2500)}
                                >
                                  2,500 Credits ($250)
                                </Button>
                                <Button
                                  variant="ghost"
                                  className="w-full justify-start"
                                  onClick={() => handleGrantCredits(searchedUser.id, 10000)}
                                >
                                  10,000 Credits ($1,000)
                                </Button>
                              </div>
                            </div>
                            
                            {/* Temporary Access Buttons */}
                            <Button
                              variant="outline"
                              onClick={() => handleGrantTrial(searchedUser.id, 'operations', 30)}
                              className="justify-start"
                              disabled={grantTrialMutation.isPending}
                            >
                              <Clock className="h-4 w-4 mr-2" />
                              Ops - 30 Days Free
                            </Button>
                            
                            <Button
                              variant="outline"
                              onClick={() => handleGrantTrial(searchedUser.id, 'crm', 30)}
                              className="justify-start"
                              disabled={grantTrialMutation.isPending}
                            >
                              <Clock className="h-4 w-4 mr-2" />
                              CRM - 30 Days Free
                            </Button>
                            
                            <Button
                              variant="outline"
                              onClick={() => handleGrantTrial(searchedUser.id, 'both', 30)}
                              className="justify-start"
                              disabled={grantTrialMutation.isPending}
                            >
                              <Clock className="h-4 w-4 mr-2" />
                              Both - 30 Days Free
                            </Button>
                            
                            <Button
                              variant="outline"
                              onClick={() => handleGrantTrial(searchedUser.id, 'operations', 60)}
                              className="justify-start"
                              disabled={grantTrialMutation.isPending}
                            >
                              <Clock className="h-4 w-4 mr-2" />
                              Ops - 60 Days Free
                            </Button>
                            
                            <Button
                              variant="outline"
                              onClick={() => handleGrantTrial(searchedUser.id, 'crm', 60)}
                              className="justify-start"
                              disabled={grantTrialMutation.isPending}
                            >
                              <Clock className="h-4 w-4 mr-2" />
                              CRM - 60 Days Free
                            </Button>
                            
                            <Button
                              variant="outline"
                              onClick={() => handleGrantTrial(searchedUser.id, 'both', 60)}
                              className="justify-start"
                              disabled={grantTrialMutation.isPending}
                            >
                              <Clock className="h-4 w-4 mr-2" />
                              Both - 60 Days Free
                            </Button>
                            
                            <Button
                              variant="outline"
                              onClick={() => handleGrantTrial(searchedUser.id, 'operations', 90)}
                              className="justify-start"
                              disabled={grantTrialMutation.isPending}
                            >
                              <Clock className="h-4 w-4 mr-2" />
                              Ops - 90 Days Free
                            </Button>
                            
                            <Button
                              variant="outline"
                              onClick={() => handleGrantTrial(searchedUser.id, 'crm', 90)}
                              className="justify-start"
                              disabled={grantTrialMutation.isPending}
                            >
                              <Clock className="h-4 w-4 mr-2" />
                              CRM - 90 Days Free
                            </Button>
                            
                            <Button
                              variant="outline"
                              onClick={() => handleGrantTrial(searchedUser.id, 'both', 90)}
                              className="justify-start"
                              disabled={grantTrialMutation.isPending}
                            >
                              <Clock className="h-4 w-4 mr-2" />
                              Both - 90 Days Free
                            </Button>
                            
                            {/* Complete Plan */}
                            <Button
                              variant="default"
                              onClick={() => handleGrantComplete(searchedUser.id)}
                              className="justify-start"
                              disabled={grantTrialMutation.isPending}
                            >
                              <Star className="h-4 w-4 mr-2" />
                              Grant Complete Plan
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* All Users List */}
                  <div className="border rounded-lg">
                    <div className="p-4 border-b bg-muted/50">
                      <h3 className="font-medium">All Users ({profileData?.allUsers?.length || 0})</h3>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      <div className="divide-y">
                        {profileData?.allUsers?.map((adminUser) => (
                          <div key={adminUser.id} className="p-4 flex items-center justify-between hover:bg-muted/30">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-semibold text-xs">
                                {getInitials(adminUser.firstName, adminUser.lastName)}
                              </div>
                              <div>
                                <p className="font-medium">{adminUser.firstName} {adminUser.lastName}</p>
                                <p className="text-sm text-muted-foreground">{adminUser.email}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge variant={adminUser.role === 'admin' ? 'default' : 'secondary'} className="text-xs">
                                    {adminUser.role}
                                  </Badge>
                                  <Badge variant={adminUser.operationsAccess === 'active' ? 'default' : 'secondary'} className="text-xs">
                                    Ops: {adminUser.operationsAccess || 'none'}
                                  </Badge>
                                  <Badge variant={adminUser.crmAccess === 'active' ? 'default' : 'secondary'} className="text-xs">
                                    CRM: {adminUser.crmAccess || 'none'}
                                  </Badge>
                                  <Badge variant="outline" className="text-xs">
                                    Credits: {adminUser.contactCredits || 0}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setUserSearchEmail(adminUser.email);
                                searchUserMutation.mutate(adminUser.email);
                              }}
                            >
                              <Search className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </main>
    </div>
  );
}