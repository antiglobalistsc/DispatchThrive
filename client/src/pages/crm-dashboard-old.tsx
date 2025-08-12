import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, UserPlus, Target, TrendingUp, FileText, Upload, User, Building, MapPin, Phone, Mail, Truck, MessageSquare, UserCheck, ShoppingCart, Download, CreditCard } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";


export default function CRMDashboard() {
  const [, setLocation] = useLocation();
  const [selectedProspect, setSelectedProspect] = useState<any>(null);
  const [showProspectDetails, setShowProspectDetails] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: prospectsResponse, isLoading, error } = useQuery({
    queryKey: ["/api/crm/prospects"],
    queryFn: async () => {
      try {
        const response = await apiRequest("GET", "/api/crm/prospects?limit=100");
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return await response.json();
      } catch (error) {
        console.error("Failed to fetch prospects:", error);
        return { data: [], pagination: { total: 0, page: 1, limit: 100, totalPages: 0 } };
      }
    }
  });

  const prospects = prospectsResponse?.data || [];

  const getProspectStats = () => {
    if (!prospects || !Array.isArray(prospects)) return { total: 0, contacted: 0, qualified: 0, converted: 0 };
    
    return {
      total: prospects.length,
      contacted: prospects.filter((p: any) => p.status === 'contacted').length,
      qualified: prospects.filter((p: any) => p.status === 'qualified').length,
      converted: prospects.filter((p: any) => p.status === 'converted').length,
    };
  };

  const stats = getProspectStats();

  const recentProspects = Array.isArray(prospects) ? prospects.slice(0, 5) : [];

  const convertToClientMutation = useMutation({
    mutationFn: async (prospectId: string) => {
      const prospect = Array.isArray(prospects) ? prospects.find((p: any) => p.id === prospectId) : null;
      if (!prospect) throw new Error("Prospect not found");

      const clientData = {
        dotNumber: prospect.dotNumber || `DOT-${Date.now()}`, // Generate fallback DOT if missing
        companyName: prospect.companyName,
        contactName: prospect.contactName,
        email: prospect.email,
        phone: prospect.phone,
        address: prospect.address,
        commissionRate: "10.00",
      };

      await apiRequest("POST", "/api/clients", clientData);
      await apiRequest("DELETE", `/api/crm/prospects/${prospectId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/prospects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setShowProspectDetails(false);
      toast({
        title: "Success",
        description: "Prospect converted to client and added to Operations successfully!",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to convert prospect to client",
        variant: "destructive",
      });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "prospect":
        return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
      case "contacted":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "qualified":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "converted":
        return "bg-success/10 text-success";
      case "rejected":
        return "bg-destructive/10 text-destructive";
      default:
        return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "low":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      default:
        return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
    }
  };

// Contact Marketplace Tab Component
function ContactMarketplaceTab() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [availableContacts, setAvailableContacts] = useState<number>(0);
  const [sampleContacts, setSampleContacts] = useState<any[]>([]);
  const [userCredits, setUserCredits] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [countResponse, sampleResponse, userResponse] = await Promise.all([
          fetch('/api/contacts/available-count'),
          fetch('/api/contacts/sample'),
          apiRequest('GET', '/api/auth/user')
        ]);

        if (countResponse.ok) {
          const countData = await countResponse.json();
          setAvailableContacts(countData.count || 0);
        }

        if (sampleResponse.ok) {
          const sampleData = await sampleResponse.json();
          setSampleContacts(sampleData.contacts || []);
        }

        if (userResponse.ok) {
          const userData = await userResponse.json();
          setUserCredits(userData.contactCredits || 0);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchData();
  }, []);

  const creditPackages = [
    { credits: 100, price: 10, popular: false },
    { credits: 500, price: 40, popular: false },
    { credits: 1000, price: 75, popular: true },
    { credits: 2500, price: 175, popular: false },
    { credits: 5000, price: 325, popular: false },
    { credits: 10000, price: 750, popular: false },
  ];

  const contactQuantities = [10, 25, 50, 100];

  const handlePurchaseCredits = async (credits: number, price: number) => {
    setIsLoading(true);
    try {
      const response = await apiRequest('POST', '/api/credits/purchase', { credits, price });
      if (response.ok) {
        const userData = await apiRequest('GET', '/api/auth/user');
        if (userData.ok) {
          const data = await userData.json();
          setUserCredits(data.contactCredits || 0);
        }
        toast({
          title: "Credits Purchased",
          description: `Successfully purchased ${credits} credits for $${price}`,
        });
      } else {
        throw new Error('Purchase failed');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to purchase credits",
        variant: "destructive",
      });
    }
    setIsLoading(false);
  };

  const handleBuyContacts = async (quantity: number) => {
    if (userCredits < quantity) {
      toast({
        title: "Insufficient Credits",
        description: `You need ${quantity} credits but only have ${userCredits}. Purchase more credits first.`,
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiRequest('POST', '/api/contacts/purchase', { quantity });
      if (response.ok) {
        const data = await response.json();
        
        // Update user credits
        const userData = await apiRequest('GET', '/api/auth/user');
        if (userData.ok) {
          const userInfo = await userData.json();
          setUserCredits(userInfo.contactCredits || 0);
        }

        toast({
          title: "Contacts Purchased",
          description: `Successfully purchased ${quantity} contacts. ${data.contacts.length} contacts added to your CRM.`,
        });
      } else {
        throw new Error('Purchase failed');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to purchase contacts",
        variant: "destructive",
      });
    }
    setIsLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Badge variant="outline" className="text-lg px-4 py-2">
            <Users className="w-4 h-4 mr-2" />
            {availableContacts.toLocaleString()} Available Contacts
          </Badge>
          <Badge variant="secondary" className="text-lg px-4 py-2">
            <CreditCard className="w-4 h-4 mr-2" />
            {userCredits} Credits
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Credit Packages */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Purchase Credits
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3">
              {creditPackages.map((pkg) => (
                <Button
                  key={pkg.credits}
                  variant={pkg.popular ? "default" : "outline"}
                  className="flex items-center justify-between p-4 h-auto"
                  onClick={() => handlePurchaseCredits(pkg.credits, pkg.price)}
                  disabled={isLoading}
                >
                  <div className="text-left">
                    <div className="font-medium">{pkg.credits} Credits</div>
                    <div className="text-sm text-muted-foreground">
                      ${(pkg.price / pkg.credits).toFixed(3)} per credit
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">${pkg.price}</div>
                    {pkg.popular && <div className="text-xs text-primary">Most Popular</div>}
                  </div>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Buy Contacts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="w-5 h-5" />
              Buy Contacts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {contactQuantities.map((quantity) => (
                <Button
                  key={quantity}
                  variant="outline"
                  className="flex flex-col items-center p-4 h-auto"
                  onClick={() => handleBuyContacts(quantity)}
                  disabled={isLoading || userCredits < quantity}
                >
                  <div className="font-medium">{quantity} Contacts</div>
                  <div className="text-sm text-muted-foreground">
                    {quantity} credits
                  </div>
                </Button>
              ))}
            </div>
            
            {userCredits === 0 && (
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  Purchase credits first to buy contacts
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Sample Contacts */}
      <Card>
        <CardHeader>
          <CardTitle>Sample Contacts Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {sampleContacts.map((contact, index) => (
              <div key={index} className="border rounded-lg p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold">{contact.companyName}</h3>
                    <p className="text-sm text-muted-foreground">DOT: {contact.dotNumber}</p>
                  </div>
                  <Badge variant="outline">{contact.equipmentType}</Badge>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    {contact.city}, {contact.state}
                  </div>
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4" />
                    {contact.fleetSize} trucks
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    {contact.phone?.slice(0, 8)}***
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    {contact.email?.replace(/(.{3}).*(@.*)/, '$1***$2')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function CRMDashboard() {
  const [, setLocation] = useLocation();
  const [selectedProspect, setSelectedProspect] = useState<any>(null);
  const [showProspectDetails, setShowProspectDetails] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: prospectsResponse, isLoading, error } = useQuery({
    queryKey: ["/api/crm/prospects"],
    queryFn: async () => {
      try {
        const response = await apiRequest("GET", "/api/crm/prospects?limit=100");
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return await response.json();
      } catch (error) {
        console.error("Failed to fetch prospects:", error);
        return { data: [], pagination: { total: 0, page: 1, limit: 100, totalPages: 0 } };
      }
    }
  });

  const prospects = prospectsResponse?.data || [];

  const getProspectStats = () => {
    if (!prospects || !Array.isArray(prospects)) return { total: 0, contacted: 0, qualified: 0, converted: 0 };
    
    return {
      total: prospects.length,
      contacted: prospects.filter((p: any) => p.status === 'contacted').length,
      qualified: prospects.filter((p: any) => p.status === 'qualified').length,
      converted: prospects.filter((p: any) => p.status === 'converted').length,
    };
  };

  const stats = getProspectStats();

  const recentProspects = Array.isArray(prospects) ? prospects.slice(0, 5) : [];

  const convertToClientMutation = useMutation({
    mutationFn: async (prospectId: string) => {
      const prospect = Array.isArray(prospects) ? prospects.find((p: any) => p.id === prospectId) : null;
      if (!prospect) throw new Error("Prospect not found");

      const clientData = {
        dotNumber: prospect.dotNumber || `DOT-${Date.now()}`, // Generate fallback DOT if missing
        companyName: prospect.companyName,
        contactName: prospect.contactName,
        email: prospect.email,
        phone: prospect.phone,
        address: prospect.address,
        commissionRate: "10.00",
      };

      await apiRequest("POST", "/api/clients", clientData);
      await apiRequest("DELETE", `/api/crm/prospects/${prospectId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/prospects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setShowProspectDetails(false);
      toast({
        title: "Success",
        description: "Prospect converted to client and added to Operations successfully!",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to convert prospect to client",
        variant: "destructive",
      });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "prospect":
        return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
      case "contacted":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "qualified":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "converted":
        return "bg-success/10 text-success";
      case "rejected":
        return "bg-destructive/10 text-destructive";
      default:
        return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "low":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      default:
        return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
    }
  };

  return (
    <>
      <PageHeader 
        title="CRM Dashboard" 
        description="Manage prospects, carriers, and client relationships"
      />
      
      <div className="space-y-6">

        {/* Tabs */}
        <Tabs defaultValue="dashboard" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="prospects">Prospects</TabsTrigger>
            <TabsTrigger value="marketplace">
              <ShoppingCart className="h-4 w-4 mr-2" />
              Contact Marketplace
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="dashboard" className="space-y-6">

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setLocation("/crm/prospects")}>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="bg-primary/10 p-3 rounded-lg">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Prospects</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {stats.total}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="bg-blue-100 dark:bg-blue-900 p-3 rounded-lg">
                  <Target className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Contacted</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {stats.contacted}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="bg-green-100 dark:bg-green-900 p-3 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Qualified</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {stats.qualified}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="bg-success/10 p-3 rounded-lg">
                  <FileText className="h-6 w-6 text-success" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Converted</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {stats.converted}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Prospects */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Prospects</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-gray-500">Loading prospects...</div>
                </div>
              ) : recentProspects.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">No prospects found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentProspects.map((prospect: any) => (
                    <div 
                      key={prospect.id} 
                      className="flex items-center justify-between p-4 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors"
                      onClick={() => {
                        setSelectedProspect(prospect);
                        setShowProspectDetails(true);
                      }}
                    >
                      <div>
                        <div className="font-medium">{prospect.companyName}</div>
                        <div className="text-sm text-gray-500">
                          {prospect.contactName} • {prospect.phone}
                        </div>
                      </div>
                      <Badge 
                        variant={prospect.status === 'converted' ? 'default' : 'secondary'}
                        className="capitalize"
                      >
                        {prospect.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button className="w-full justify-start" variant="outline">
                  <Upload className="h-4 w-4 mr-2" />
                  Import Prospects from CSV
                </Button>
                <Button className="w-full justify-start" variant="outline">
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add New Prospect
                </Button>
                <Button className="w-full justify-start" variant="outline">
                  <Target className="h-4 w-4 mr-2" />
                  View All Prospects
                </Button>
                <Button className="w-full justify-start" variant="outline">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Generate Reports
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
          </TabsContent>
          
          <TabsContent value="prospects" className="space-y-6">
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400">Prospects view - navigate to /crm/prospects for full management</p>
              <Button onClick={() => setLocation("/crm/prospects")} className="mt-4">
                View All Prospects
              </Button>
            </div>
          </TabsContent>
          
          <TabsContent value="marketplace" className="space-y-6">
            <ContactMarketplaceTab />
          </TabsContent>
        </Tabs>
      </div>

      {/* Prospect Details Modal */}
      <Dialog open={showProspectDetails} onOpenChange={setShowProspectDetails}>
        <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building className="h-5 w-5" />
              {selectedProspect?.companyName}
            </DialogTitle>
          </DialogHeader>
          
          {selectedProspect && (
            <div className="space-y-6">
              {/* Contact Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Contact Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {selectedProspect.contactName && (
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-gray-500" />
                        <span>{selectedProspect.contactName}</span>
                      </div>
                    )}
                    {selectedProspect.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-gray-500" />
                        <a href={`mailto:${selectedProspect.email}`} className="text-blue-600 hover:underline">
                          {selectedProspect.email}
                        </a>
                      </div>
                    )}
                    {selectedProspect.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-gray-500" />
                        <a href={`tel:${selectedProspect.phone}`} className="text-blue-600 hover:underline">
                          {selectedProspect.phone}
                        </a>
                      </div>
                    )}
                    {selectedProspect.address && (
                      <div className="flex items-start gap-2">
                        <MapPin className="h-4 w-4 text-gray-500 mt-0.5" />
                        <div>
                          <div>{selectedProspect.address}</div>
                          {(selectedProspect.city || selectedProspect.state) && (
                            <div className="text-sm text-gray-500">
                              {selectedProspect.city}{selectedProspect.city && selectedProspect.state && ', '}{selectedProspect.state}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Truck className="h-4 w-4" />
                      Business Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {selectedProspect.dotNumber && (
                      <div>
                        <span className="text-sm font-medium text-gray-500">DOT Number:</span>
                        <div>{selectedProspect.dotNumber}</div>
                      </div>
                    )}
                    {selectedProspect.mcNumber && (
                      <div>
                        <span className="text-sm font-medium text-gray-500">MC Number:</span>
                        <div>{selectedProspect.mcNumber}</div>
                      </div>
                    )}
                    {selectedProspect.authority && (
                      <div>
                        <span className="text-sm font-medium text-gray-500">Authority:</span>
                        <div>{selectedProspect.authority}</div>
                      </div>
                    )}
                    {selectedProspect.drivers && (
                      <div>
                        <span className="text-sm font-medium text-gray-500">Driver Count:</span>
                        <div className="flex items-center gap-1">
                          <Users className="h-4 w-4" />
                          {selectedProspect.drivers} driver{selectedProspect.drivers !== 1 ? 's' : ''}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Status and Priority */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <span className="text-sm font-medium text-gray-500">Status:</span>
                  <div className="mt-1">
                    <Badge className={getStatusColor(selectedProspect.status)}>
                      {selectedProspect.status}
                    </Badge>
                  </div>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-500">Priority:</span>
                  <div className="mt-1">
                    <Badge className={getPriorityColor(selectedProspect.priority)}>
                      {selectedProspect.priority}
                    </Badge>
                  </div>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-500">Lead Source:</span>
                  <div className="mt-1">{selectedProspect.leadSource || "—"}</div>
                </div>
              </div>

              {/* Notes Section */}
              {selectedProspect.notes && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Notes
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                      {selectedProspect.notes}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-4 border-t">
                <Button
                  className="bg-green-600 hover:bg-green-700 text-white"
                  onClick={() => {
                    if (selectedProspect?.id) {
                      convertToClientMutation.mutate(selectedProspect.id);
                    }
                  }}
                  disabled={convertToClientMutation.isPending}
                >
                  <UserCheck className="h-4 w-4 mr-2" />
                  {convertToClientMutation.isPending ? "Converting..." : "Add to Operations"}
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => {
                    if (selectedProspect?.email) {
                      window.location.href = `mailto:${selectedProspect.email}`;
                    }
                  }}
                  disabled={!selectedProspect?.email}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Send Email
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => {
                    if (selectedProspect?.phone) {
                      window.location.href = `tel:${selectedProspect.phone}`;
                    }
                  }}
                  disabled={!selectedProspect?.phone}
                >
                  <Phone className="h-4 w-4 mr-2" />
                  Call
                </Button>

                <Button
                  variant="outline"
                  onClick={() => setLocation("/crm/prospects")}
                >
                  <Users className="h-4 w-4 mr-2" />
                  View All Prospects
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}