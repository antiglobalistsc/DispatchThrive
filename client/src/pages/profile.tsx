import React, { useState, useEffect } from "react";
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
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { 
  User, 
  CreditCard,
  DollarSign,
  Settings,
  Package,
  Users as UsersIcon
} from "lucide-react";
import type { User as UserType, UserSubscription, ContactPurchase, LeadPage, InsertLeadPage } from "@shared/schema";
import { getSubscriptionStatus } from "@/lib/subscriptionUtils";
import { isUnauthorizedError } from "@/lib/authUtils";

interface ProfileData {
  user: UserType;
  subscriptions: UserSubscription[];
  contactPurchases: ContactPurchase[];
}

const profileFormSchema = z.object({
  businessName: z.string().optional(),
});

const leadPageFormSchema = z.object({
  companyName: z.string().min(2, "Company name must be at least 2 characters"),
  pageType: z.enum(["owner-operator", "carrier"]),
  customUrl: z.string().min(3, "URL must be at least 3 characters").regex(/^[a-zA-Z0-9-_]+$/, "URL can only contain letters, numbers, hyphens, and underscores"),
});

// Lead Generation Section Component
function LeadGenerationSection({ user }: { user?: UserType }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showCreateForm, setShowCreateForm] = useState(false);

  const { data: leadPages, isLoading } = useQuery<LeadPage[]>({
    queryKey: ["/api/lead-pages"],
  });

  const leadPageForm = useForm<z.infer<typeof leadPageFormSchema>>({
    resolver: zodResolver(leadPageFormSchema),
    defaultValues: {
      companyName: user?.businessName || "",
      pageType: "owner-operator",
      customUrl: "",
    },
  });

  const createLeadPageMutation = useMutation({
    mutationFn: async (data: z.infer<typeof leadPageFormSchema>) => {
      return await apiRequest("POST", "/api/lead-pages", data);
    },
    onSuccess: () => {
      toast({
        title: "Lead Page Created",
        description: "Your lead generation page has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/lead-pages"] });
      setShowCreateForm(false);
      leadPageForm.reset();
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const toggleLeadPageMutation = useMutation({
    mutationFn: async ({ pageId, isActive }: { pageId: string; isActive: boolean }) => {
      return await apiRequest("PATCH", `/api/lead-pages/${pageId}`, { isActive });
    },
    onSuccess: () => {
      toast({
        title: "Lead Page Updated",
        description: "Lead page status has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/lead-pages"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteLeadPageMutation = useMutation({
    mutationFn: async (pageId: string) => {
      return await apiRequest("DELETE", `/api/lead-pages/${pageId}`);
    },
    onSuccess: () => {
      toast({
        title: "Lead Page Deleted",
        description: "Lead page has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/lead-pages"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onCreateLeadPage = (data: z.infer<typeof leadPageFormSchema>) => {
    createLeadPageMutation.mutate(data);
  };

  const handleToggleActive = (pageId: string, isActive: boolean) => {
    toggleLeadPageMutation.mutate({ pageId, isActive });
  };

  const handleDeletePage = (pageId: string) => {
    if (confirm("Are you sure you want to delete this lead page? This action cannot be undone.")) {
      deleteLeadPageMutation.mutate(pageId);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <UsersIcon className="w-5 h-5" />
              <span>Lead Generation Pages</span>
            </div>
            <Button onClick={() => setShowCreateForm(!showCreateForm)} size="sm">
              {showCreateForm ? "Cancel" : "Create Page"}
            </Button>
          </CardTitle>
          <CardDescription>
            Create custom lead capture pages for owner operators and carriers. Share your custom links to generate leads.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {showCreateForm && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="text-lg">Create Lead Generation Page</CardTitle>
                <CardDescription>
                  Set up a custom page to capture leads from potential owner operators or carriers
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...leadPageForm}>
                  <form onSubmit={leadPageForm.handleSubmit(onCreateLeadPage)} className="space-y-4">
                    <FormField
                      control={leadPageForm.control}
                      name="companyName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter company name for the page" {...field} />
                          </FormControl>
                          <FormDescription>
                            This will be displayed on your lead generation page
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={leadPageForm.control}
                      name="pageType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Page Type</FormLabel>
                          <FormControl>
                            <div className="flex space-x-4">
                              <label className="flex items-center space-x-2">
                                <input
                                  type="radio"
                                  value="owner-operator"
                                  checked={field.value === "owner-operator"}
                                  onChange={() => field.onChange("owner-operator")}
                                />
                                <span>Owner Operator</span>
                              </label>
                              <label className="flex items-center space-x-2">
                                <input
                                  type="radio"
                                  value="carrier"
                                  checked={field.value === "carrier"}
                                  onChange={() => field.onChange("carrier")}
                                />
                                <span>Carrier</span>
                              </label>
                            </div>
                          </FormControl>
                          <FormDescription>
                            Choose whether this page is for owner operators or carriers
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={leadPageForm.control}
                      name="customUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Custom URL</FormLabel>
                          <FormControl>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm text-muted-foreground">
                                {window.location.origin}/lead/
                              </span>
                              <Input placeholder="your-custom-name" {...field} className="flex-1" />
                            </div>
                          </FormControl>
                          <FormDescription>
                            Choose a unique URL for your lead generation page
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button 
                      type="submit" 
                      disabled={createLeadPageMutation.isPending}
                      className="w-full"
                    >
                      {createLeadPageMutation.isPending ? "Creating..." : "Create Lead Page"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          )}

          {isLoading ? (
            <div className="text-center py-4">Loading lead pages...</div>
          ) : leadPages && leadPages.length > 0 ? (
            <div className="space-y-4">
              {leadPages.map((page) => (
                <Card key={page.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-2">
                        <h3 className="font-medium">{page.companyName}</h3>
                        <p className="text-sm text-muted-foreground capitalize">
                          {page.pageType.replace("-", " ")} Lead Page
                        </p>
                        <div className="flex items-center space-x-2">
                          <code className="text-xs bg-muted px-2 py-1 rounded">
                            {window.location.origin}/lead/{page.customUrl}
                          </code>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              navigator.clipboard.writeText(`${window.location.origin}/lead/${page.customUrl}`);
                              toast({ title: "Link copied to clipboard!" });
                            }}
                          >
                            Copy Link
                          </Button>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={page.isActive ? "default" : "secondary"}>
                          {page.isActive ? "Active" : "Inactive"}
                        </Badge>
                        <Button
                          size="sm"
                          variant={page.isActive ? "outline" : "default"}
                          onClick={() => handleToggleActive(page.id, !page.isActive)}
                          disabled={toggleLeadPageMutation.isPending}
                        >
                          {page.isActive ? "Deactivate" : "Activate"}
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeletePage(page.id)}
                          disabled={deleteLeadPageMutation.isPending}
                        >
                          Delete
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeletePage(page.id)}
                          disabled={deleteLeadPageMutation.isPending}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <UsersIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Lead Pages Yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first lead generation page to start capturing leads from potential owner operators or carriers.
              </p>
              <Button onClick={() => setShowCreateForm(true)}>
                Create Your First Lead Page
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function Profile() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, authLoading, toast]);
  
  const { data: profileData, isLoading, error } = useQuery<ProfileData>({
    queryKey: ["/api/profile"],
    retry: false,
    enabled: isAuthenticated && !authLoading,
  });

  // Handle query errors (e.g., unauthorized)
  useEffect(() => {
    if (error && isUnauthorizedError(error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [error, toast]);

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

  const updateProfileMutation = useMutation({
    mutationFn: async (data: z.infer<typeof profileFormSchema>) => {
      return await apiRequest("PATCH", "/api/profile", data);
    },
    onSuccess: () => {
      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createSubscriptionMutation = useMutation({
    mutationFn: async (subscriptionData: { subscriptionType: string; billingCycle: string }) => {
      return await apiRequest("POST", "/api/subscriptions", subscriptionData);
    },
    onSuccess: () => {
      toast({
        title: "Subscription Created",
        description: "Your subscription has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error", 
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const contactPurchaseMutation = useMutation({
    mutationFn: async ({ creditAmount }: { creditAmount: number }) => {
      return await apiRequest("POST", "/api/contact-credits", { creditAmount });
    },
    onSuccess: () => {
      toast({
        title: "Credits Purchased",
        description: "Contact credits have been added to your account.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Purchase Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });



  const onProfileSubmit = (data: z.infer<typeof profileFormSchema>) => {
    updateProfileMutation.mutate(data);
  };

  const handleSubscriptionPurchase = (subscriptionType: string, billingCycle: string) => {
    createSubscriptionMutation.mutate({ subscriptionType, billingCycle });
  };

  const handleContactPurchase = (creditAmount: number) => {
    contactPurchaseMutation.mutate({ creditAmount });
  };

  // Show loading while auth is loading or redirecting
  if (authLoading || (!authLoading && !isAuthenticated)) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <PageHeader />
        <main className="container mx-auto px-6 py-8">
          <div className="text-center">Loading...</div>
        </main>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <PageHeader />
        <main className="container mx-auto px-6 py-8">
          <div className="text-center">Loading profile...</div>
        </main>
      </div>
    );
  }

  const { hasDispatchAccess, hasCRMAccess } = getSubscriptionStatus(profileData?.subscriptions || []);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHeader />
      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Profile Settings</h1>
          <p className="text-muted-foreground mt-2">
            Manage your account, subscriptions, and preferences
          </p>
        </div>

        <Tabs defaultValue="account" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="account">Account</TabsTrigger>
            <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
            <TabsTrigger value="contacts">Contact Credits</TabsTrigger>
            <TabsTrigger value="lead-gen">Lead Generation</TabsTrigger>
          </TabsList>

          <TabsContent value="account" className="space-y-6">
            {/* User Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <User className="w-5 h-5" />
                  <span>User Information</span>
                </CardTitle>
                <CardDescription>
                  Your account details and membership information
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>First Name</Label>
                  <Input value={profileData?.user?.firstName || ""} disabled />
                </div>
                <div>
                  <Label>Last Name</Label>
                  <Input value={profileData?.user?.lastName || ""} disabled />
                </div>
                <div>
                  <Label>Email Address</Label>
                  <Input value={profileData?.user?.email || ""} disabled />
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
                        <Badge variant="outline">Active</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Available Plans */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Operations Plan */}
              <Card className={hasDispatchAccess ? "border-primary" : ""}>
                <CardHeader>
                  <CardTitle>Operations</CardTitle>
                  <CardDescription>
                    Complete dispatch management system
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold">$49</div>
                    <p className="text-sm text-muted-foreground">per month</p>
                  </div>
                  <ul className="space-y-2 text-sm">
                    <li>• Client Management</li>
                    <li>• Load Tracking</li>
                    <li>• Document Storage</li>
                    <li>• Revenue Reports</li>
                    <li>• Message System</li>
                  </ul>
                  <div className="space-y-2">
                    <Button 
                      className="w-full"
                      onClick={() => handleSubscriptionPurchase("operations", "monthly")}
                      disabled={hasDispatchAccess}
                    >
                      Subscribe Monthly
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={() => handleSubscriptionPurchase("operations", "yearly")}
                      disabled={hasDispatchAccess}
                    >
                      Subscribe Yearly
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* CRM Plan */}
              <Card className={hasCRMAccess ? "border-primary" : ""}>
                <CardHeader>
                  <CardTitle>CRM</CardTitle>
                  <CardDescription>
                    Customer relationship management
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold">$39</div>
                    <p className="text-sm text-muted-foreground">per month</p>
                  </div>
                  <ul className="space-y-2 text-sm">
                    <li>• Prospect Management</li>
                    <li>• Carrier Database</li>
                    <li>• Contact Marketplace</li>
                    <li>• Lead Tracking</li>
                    <li>• CRM Analytics</li>
                  </ul>
                  <div className="space-y-2">
                    <Button 
                      className="w-full"
                      onClick={() => handleSubscriptionPurchase("crm", "monthly")}
                      disabled={hasCRMAccess}
                    >
                      Subscribe Monthly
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
                </CardContent>
              </Card>

              {/* Complete Plan */}
              <Card className={hasDispatchAccess && hasCRMAccess ? "border-primary" : ""}>
                <CardHeader>
                  <CardTitle>Complete</CardTitle>
                  <CardDescription>
                    All features included
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold">$79</div>
                    <p className="text-sm text-muted-foreground">per month</p>
                    <p className="text-xs text-green-600">Save $9/month</p>
                  </div>
                  <ul className="space-y-2 text-sm">
                    <li>• All Operations features</li>
                    <li>• All CRM features</li>
                    <li>• Priority support</li>
                    <li>• Advanced analytics</li>
                    <li>• API access</li>
                  </ul>
                  <div className="space-y-2">
                    <Button 
                      className="w-full"
                      onClick={() => handleSubscriptionPurchase("both", "monthly")}
                      disabled={hasDispatchAccess && hasCRMAccess}
                    >
                      Subscribe Monthly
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
                </CardContent>
              </Card>
            </div>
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
                    <p className="text-xs text-muted-foreground mt-2">
                      Use credits to purchase contacts in the marketplace
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Credit Purchase History */}
              <Card>
                <CardHeader>
                  <CardTitle>Credit Purchase History</CardTitle>
                  <CardDescription>
                    Your recent credit purchases for contact access
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {profileData?.contactPurchases && profileData.contactPurchases.length > 0 ? (
                    <div className="space-y-3">
                      {profileData.contactPurchases.slice(0, 3).map((purchase: any) => (
                        <div key={purchase.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <DollarSign className="w-4 h-4" />
                              <span className="font-medium">{purchase.contactsAdded || purchase.quantity || 0} contacts</span>
                              <Badge variant="default">
                                Purchased
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {purchase.totalCost || purchase.amount || 0} credits spent
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {purchase.createdAt ? new Date(purchase.createdAt).toLocaleDateString() : 'N/A'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No credit purchases yet. Visit the Contact Marketplace to purchase credits.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="lead-gen" className="space-y-6">
            <LeadGenerationSection user={profileData?.user} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
