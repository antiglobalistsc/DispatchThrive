import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Header } from "@/components/layout/header";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { CreditCard, Filter, Search, MapPin, Users, Phone, Mail, Building, Star, ShoppingCart } from "lucide-react";

interface OwnerOperatorContact {
  id: string;
  dotNumber: string;
  legalName: string;
  dbaName?: string;
  phyCity: string;
  phyState: string;
  telephone?: string;
  emailAddress?: string;
  driverTotal: number;
  powerUnitTotal: number;
  purchasedBy?: string;
  purchasedAt?: string;
}

interface FilterOptions {
  state: string;
  minDrivers: string;
  maxDrivers: string;
  minPowerUnits: string;
  maxPowerUnits: string;
  hasEmail: boolean;
  hasPhone: boolean;
  searchQuery: string;
}

export default function ContactPurchase() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [filters, setFilters] = useState<FilterOptions>({
    state: "all",
    minDrivers: "",
    maxDrivers: "",
    minPowerUnits: "",
    maxPowerUnits: "",
    hasEmail: false,
    hasPhone: false,
    searchQuery: ""
  });
  
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(50);
  
  // Check if user has CRM access
  const hasCRMAccess = user?.crmAccess === 'active' || user?.crmAccess === 'trial' || user?.role === 'admin';
  
  // Fetch available contacts with filters
  const { data: contactsResponse, isLoading } = useQuery({
    queryKey: ["/api/contacts/marketplace", filters, currentPage, pageSize],
    queryFn: async () => {
      try {
        const params = new URLSearchParams({
          page: currentPage.toString(),
          limit: pageSize.toString(),
        });
        
        if (filters.state !== "all") params.append("state", filters.state);
        if (filters.minDrivers) params.append("minDrivers", filters.minDrivers);
        if (filters.maxDrivers) params.append("maxDrivers", filters.maxDrivers);
        if (filters.minPowerUnits) params.append("minPowerUnits", filters.minPowerUnits);
        if (filters.maxPowerUnits) params.append("maxPowerUnits", filters.maxPowerUnits);
        if (filters.hasEmail) params.append("hasEmail", "true");
        if (filters.hasPhone) params.append("hasPhone", "true");
        if (filters.searchQuery) params.append("search", filters.searchQuery);
        
        const response = await apiRequest("GET", `/api/contacts/marketplace?${params}`);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return await response.json();
      } catch (error) {
        console.error("Failed to fetch contacts:", error);
        return { data: [], pagination: { total: 0, page: 1, limit: 50, totalPages: 0 } };
      }
    },
    enabled: hasCRMAccess
  });
  
  const contacts = contactsResponse?.data || [];
  const pagination = contactsResponse?.pagination;
  
  // Purchase credits mutation
  const purchaseCreditsMutation = useMutation({
    mutationFn: async (creditAmount: number) => {
      const response = await apiRequest("POST", "/api/contacts/purchase-credits", { 
        creditAmount 
      });
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Success",
        description: `Successfully purchased ${data.creditsAdded} credits`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to purchase credits",
        variant: "destructive",
      });
    },
  });
  
  // Purchase contacts mutation
  const purchaseContactsMutation = useMutation({
    mutationFn: async (contactIds: string[]) => {
      const response = await apiRequest("POST", "/api/contacts/purchase-bulk", { 
        contactIds 
      });
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts/marketplace"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setSelectedContacts([]);
      setShowPurchaseModal(false);
      toast({
        title: "Success",
        description: `Successfully purchased ${data.purchasedCount} contacts`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to purchase contacts",
        variant: "destructive",
      });
    },
  });
  
  const handleFilterChange = (key: keyof FilterOptions, value: string | boolean) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
    setSelectedContacts([]);
  };
  
  const toggleContactSelection = (contactId: string) => {
    setSelectedContacts(prev => 
      prev.includes(contactId) 
        ? prev.filter(id => id !== contactId)
        : [...prev, contactId]
    );
  };
  
  const selectAllVisible = () => {
    const availableContacts = contacts.filter((contact: OwnerOperatorContact) => !contact.purchasedBy);
    const availableIds = availableContacts.map((contact: OwnerOperatorContact) => contact.id);
    setSelectedContacts(availableIds);
  };
  
  const clearSelection = () => {
    setSelectedContacts([]);
  };
  
  const creditCost = selectedContacts.length;
  const canPurchase = selectedContacts.length > 0 && (user?.contactCredits || 0) >= creditCost;
  
  if (!hasCRMAccess) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Contact Purchase
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground mb-4">
                CRM subscription required to access contact marketplace
              </p>
              <Button onClick={() => window.location.href = '/subscribe'}>
                Subscribe to CRM
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHeader
        title="Contact Purchase"
        description="Search and purchase verified owner operator contacts"
        icon={<CreditCard className="h-6 w-6" />}
      />
      
      <div className="container mx-auto px-4 py-8 space-y-6">
        {/* Credits and Purchase Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-primary" />
                <span className="text-sm text-muted-foreground">Available Credits</span>
              </div>
              <p className="text-2xl font-bold">{user?.contactCredits || 0}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-primary" />
                <span className="text-sm text-muted-foreground">Selected Contacts</span>
              </div>
              <p className="text-2xl font-bold">{selectedContacts.length}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-primary" />
                <span className="text-sm text-muted-foreground">Credit Cost</span>
              </div>
              <p className="text-2xl font-bold">{creditCost}</p>
            </CardContent>
          </Card>
        </div>
        
        {/* Purchase Credits Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Purchase Credits
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[100, 500, 1000, 2500].map((amount) => (
                <Button
                  key={amount}
                  variant="outline"
                  onClick={() => purchaseCreditsMutation.mutate(amount)}
                  disabled={purchaseCreditsMutation.isPending}
                  className="flex flex-col h-auto py-4"
                >
                  <span className="text-lg font-bold">{amount}</span>
                  <span className="text-sm text-muted-foreground">
                    ${(amount * 0.10).toFixed(2)}
                  </span>
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Credits cost $0.10 each • 1 credit = 1 contact
            </p>
          </CardContent>
        </Card>
        
        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Search Filters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search Bar */}
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  placeholder="Search by company name, DOT number..."
                  value={filters.searchQuery}
                  onChange={(e) => handleFilterChange("searchQuery", e.target.value)}
                />
              </div>
              <Button size="icon" variant="outline">
                <Search className="h-4 w-4" />
              </Button>
            </div>
            
            {/* Filter Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div>
                <Label htmlFor="state">State</Label>
                <Select value={filters.state} onValueChange={(value) => handleFilterChange("state", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="All States" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All States</SelectItem>
                    <SelectItem value="TX">Texas</SelectItem>
                    <SelectItem value="CA">California</SelectItem>
                    <SelectItem value="FL">Florida</SelectItem>
                    <SelectItem value="IL">Illinois</SelectItem>
                    <SelectItem value="PA">Pennsylvania</SelectItem>
                    <SelectItem value="OH">Ohio</SelectItem>
                    <SelectItem value="GA">Georgia</SelectItem>
                    <SelectItem value="NC">North Carolina</SelectItem>
                    <SelectItem value="MI">Michigan</SelectItem>
                    <SelectItem value="NJ">New Jersey</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="minDrivers">Min Drivers</Label>
                <Input
                  id="minDrivers"
                  type="number"
                  placeholder="Min"
                  value={filters.minDrivers}
                  onChange={(e) => handleFilterChange("minDrivers", e.target.value)}
                />
              </div>
              
              <div>
                <Label htmlFor="maxDrivers">Max Drivers</Label>
                <Input
                  id="maxDrivers"
                  type="number"
                  placeholder="Max"
                  value={filters.maxDrivers}
                  onChange={(e) => handleFilterChange("maxDrivers", e.target.value)}
                />
              </div>
              
              <div>
                <Label htmlFor="minPowerUnits">Min Trucks</Label>
                <Input
                  id="minPowerUnits"
                  type="number"
                  placeholder="Min"
                  value={filters.minPowerUnits}
                  onChange={(e) => handleFilterChange("minPowerUnits", e.target.value)}
                />
              </div>
              
              <div>
                <Label htmlFor="maxPowerUnits">Max Trucks</Label>
                <Input
                  id="maxPowerUnits"
                  type="number"
                  placeholder="Max"
                  value={filters.maxPowerUnits}
                  onChange={(e) => handleFilterChange("maxPowerUnits", e.target.value)}
                />
              </div>
            </div>
            
            {/* Contact Info Filters */}
            <div className="flex gap-4">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.hasEmail}
                  onChange={(e) => handleFilterChange("hasEmail", e.target.checked)}
                />
                <span className="text-sm">Has Email</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.hasPhone}
                  onChange={(e) => handleFilterChange("hasPhone", e.target.checked)}
                />
                <span className="text-sm">Has Phone</span>
              </label>
            </div>
          </CardContent>
        </Card>
        
        {/* Results */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Available Contacts</CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={selectAllVisible}
                  disabled={contacts.filter((c: OwnerOperatorContact) => !c.purchasedBy).length === 0}
                >
                  Select All Visible
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearSelection}
                  disabled={selectedContacts.length === 0}
                >
                  Clear Selection
                </Button>
                <Dialog open={showPurchaseModal} onOpenChange={setShowPurchaseModal}>
                  <DialogTrigger asChild>
                    <Button
                      disabled={!canPurchase}
                      className="flex items-center gap-2"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      Purchase Selected ({selectedContacts.length})
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Confirm Purchase</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <p>
                        You are about to purchase <strong>{selectedContacts.length}</strong> contacts
                        for <strong>{creditCost}</strong> credits.
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Your remaining credits after purchase: {(user?.contactCredits || 0) - creditCost}
                      </p>
                      <div className="flex gap-2 justify-end">
                        <Button variant="outline" onClick={() => setShowPurchaseModal(false)}>
                          Cancel
                        </Button>
                        <Button
                          onClick={() => purchaseContactsMutation.mutate(selectedContacts)}
                          disabled={purchaseContactsMutation.isPending}
                        >
                          Confirm Purchase
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">Select</TableHead>
                        <TableHead>Company</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>DOT #</TableHead>
                        <TableHead>Drivers</TableHead>
                        <TableHead>Trucks</TableHead>
                        <TableHead>Contact Info</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {contacts.map((contact: OwnerOperatorContact) => (
                        <TableRow key={contact.id}>
                          <TableCell>
                            {!contact.purchasedBy && (
                              <input
                                type="checkbox"
                                checked={selectedContacts.includes(contact.id)}
                                onChange={() => toggleContactSelection(contact.id)}
                              />
                            )}
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{contact.legalName}</p>
                              {contact.dbaName && (
                                <p className="text-sm text-muted-foreground">DBA: {contact.dbaName}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-muted-foreground" />
                              {contact.phyCity}, {contact.phyState}
                            </div>
                          </TableCell>
                          <TableCell>{contact.dotNumber}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Users className="h-3 w-3 text-muted-foreground" />
                              {contact.driverTotal}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Building className="h-3 w-3 text-muted-foreground" />
                              {contact.powerUnitTotal}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {contact.emailAddress && (
                                <Mail className="h-3 w-3 text-green-600" />
                              )}
                              {contact.telephone && (
                                <Phone className="h-3 w-3 text-blue-600" />
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {contact.purchasedBy ? (
                              <Badge variant="secondary">Purchased</Badge>
                            ) : (
                              <Badge variant="default">Available</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                
                {/* Pagination */}
                {pagination && pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between mt-6">
                    <div className="text-sm text-muted-foreground">
                      Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} contacts
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={pagination.page <= 1}
                      >
                        Previous
                      </Button>
                      <span className="text-sm">
                        Page {pagination.page} of {pagination.totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.min(pagination.totalPages, prev + 1))}
                        disabled={pagination.page >= pagination.totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}