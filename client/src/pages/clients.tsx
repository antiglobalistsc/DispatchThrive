import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { Header } from "@/components/layout/header";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { StartFreshBanner } from "@/components/ui/start-fresh-banner";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { isSubscriptionError, handleSubscriptionError } from "@/lib/subscriptionUtils";
import { AddClientModal } from "@/components/modals/add-client-modal";
import { Users, Search, UserPlus, ExternalLink, Phone, Mail, MapPin, Percent, Eye, Trash2, User, Building, FileText, Edit, Save, X } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface Client {
  id: string;
  dotNumber: string;
  companyName: string;
  contactName: string;
  email?: string;
  phone?: string;
  address?: string;
  commissionRate: string;
  status: string;
  portalToken: string;
  createdAt: string;
}

export default function Clients() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddClient, setShowAddClient] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showPortalModal, setShowPortalModal] = useState(false);
  const [showClientDetails, setShowClientDetails] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Client>>({});

  const { data: clients, isLoading, error } = useQuery({
    queryKey: ["/api/clients"],
  });

  const deleteClientMutation = useMutation({
    mutationFn: async (clientId: string) => {
      await apiRequest("DELETE", `/api/clients/${clientId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success", 
        description: "Client moved back to CRM prospects for future re-engagement",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete client",
        variant: "destructive",
      });
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: async ({ clientId, updates }: { clientId: string; updates: Partial<Client> }) => {
      await apiRequest("PUT", `/api/clients/${clientId}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setIsEditing(false);
      setEditForm({});
      toast({
        title: "Success",
        description: "Client updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update client",
        variant: "destructive",
      });
    },
  });

  // Handle unauthorized and subscription errors
  useEffect(() => {
    if (error) {
      const errorObj = error as Error;
      if (isUnauthorizedError(errorObj)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
      } else if (isSubscriptionError(errorObj)) {
        handleSubscriptionError();
      }
    }
  }, [error, toast]);

  const filteredClients = clients?.filter((client: Client) =>
    client.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.dotNumber.includes(searchQuery) ||
    client.contactName.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-success/10 text-success";
      case "inactive":
        return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
      case "suspended":
        return "bg-destructive/10 text-destructive";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const getPortalUrl = (client: Client) => {
    return `${window.location.origin}/portal/${client.dotNumber}`;
  };

  const copyPortalUrl = (client: Client) => {
    const url = getPortalUrl(client);
    navigator.clipboard.writeText(url);
    toast({
      title: "Success",
      description: "Portal URL copied to clipboard",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHeader />
      <main className="p-6">
          {/* Page Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Client Management
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Manage your owner-operators and their information
              </p>
            </div>
            <Button onClick={() => setShowAddClient(true)} className="bg-primary hover:bg-primary/90">
              <UserPlus className="h-4 w-4 mr-2" />
              Add Client
            </Button>
          </div>

          {/* Start Fresh Banner for Trial Users */}
          <StartFreshBanner 
            section="Client Management"
            description="See how easy it is to manage owner-operators with sample client data."
          />

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="bg-primary/10 p-3 rounded-lg">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Clients</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {clients?.length || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="bg-success/10 p-3 rounded-lg">
                    <Users className="h-6 w-6 text-success" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Clients</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {clients?.filter((c: Client) => c.status === 'active').length || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="bg-accent/10 p-3 rounded-lg">
                    <Percent className="h-6 w-6 text-accent" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Avg Commission</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {clients?.length > 0 
                        ? `${(clients.reduce((sum: number, c: Client) => sum + parseFloat(c.commissionRate), 0) / clients.length).toFixed(1)}%`
                        : "0%"
                      }
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="bg-warning/10 p-3 rounded-lg">
                    <Users className="h-6 w-6 text-warning" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">This Month</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      +{clients?.filter((c: Client) => {
                        const created = new Date(c.createdAt);
                        const now = new Date();
                        return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
                      }).length || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Search and Filters */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by company name, DOT number, or contact..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Clients Table */}
          <Card>
            <CardHeader>
              <CardTitle>Client Directory</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-gray-500">Loading clients...</div>
                </div>
              ) : filteredClients.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">
                    {searchQuery ? "No clients match your search" : "No clients found"}
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Company</TableHead>
                      <TableHead>DOT Number</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Commission</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Portal</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredClients.map((client: Client) => (
                      <TableRow 
                        key={client.id} 
                        className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                        onClick={() => {
                          setSelectedClient(client);
                          setShowClientDetails(true);
                          setIsEditing(false);
                          setEditForm({});
                        }}
                      >
                        <TableCell>
                          <div>
                            <div className="font-medium">{client.companyName}</div>
                            {client.address && (
                              <div className="text-sm text-gray-500 flex items-center mt-1">
                                <MapPin className="h-3 w-3 mr-1" />
                                {client.address.split(',').slice(0, 2).join(',')}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono">
                            {client.dotNumber}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{client.contactName}</div>
                            <div className="text-sm text-gray-500 space-y-1">
                              {client.email && (
                                <div className="flex items-center">
                                  <Mail className="h-3 w-3 mr-1" />
                                  {client.email}
                                </div>
                              )}
                              {client.phone && (
                                <div className="flex items-center">
                                  <Phone className="h-3 w-3 mr-1" />
                                  {client.phone}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {parseFloat(client.commissionRate).toFixed(1)}%
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(client.status)}>
                            {client.status.charAt(0).toUpperCase() + client.status.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyPortalUrl(client);
                            }}
                          >
                            <ExternalLink className="h-3 w-3 mr-1" />
                            Copy URL
                          </Button>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedClient(client);
                                setShowPortalModal(true);
                              }}
                            >
                              <Eye className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteClientMutation.mutate(client.id);
                              }}
                              disabled={deleteClientMutation.isPending}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
      </main>

      <AddClientModal open={showAddClient} onOpenChange={setShowAddClient} />

      {/* Client Details Modal */}
      <Dialog open={showClientDetails} onOpenChange={setShowClientDetails}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Client Profile
              </div>
              <div className="flex items-center gap-2">
                {!isEditing ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsEditing(true);
                      setEditForm(selectedClient || {});
                    }}
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setIsEditing(false);
                        setEditForm({});
                      }}
                    >
                      <X className="h-4 w-4 mr-1" />
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        if (selectedClient) {
                          updateClientMutation.mutate({
                            clientId: selectedClient.id,
                            updates: editForm
                          });
                        }
                      }}
                      disabled={updateClientMutation.isPending}
                    >
                      <Save className="h-4 w-4 mr-1" />
                      Save
                    </Button>
                  </>
                )}
              </div>
            </DialogTitle>
          </DialogHeader>
          {selectedClient && (
            <div className="space-y-6">
              {/* Company Information */}
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="flex items-center gap-2 text-lg font-semibold mb-3">
                      <Building className="h-4 w-4" />
                      Company Details
                    </h3>
                    <div className="space-y-2">
                      <div>
                        <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Company Name</label>
                        <p className="font-medium">{selectedClient.companyName}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600 dark:text-gray-400">DOT Number</label>
                        <p className="font-mono text-sm bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                          {selectedClient.dotNumber}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Status</label>
                        <div className="mt-1">
                          <Badge className={getStatusColor(selectedClient.status)}>
                            {selectedClient.status.charAt(0).toUpperCase() + selectedClient.status.slice(1)}
                          </Badge>
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Commission Rate</label>
                        <p className="text-lg font-semibold text-primary">
                          {parseFloat(selectedClient.commissionRate).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="flex items-center gap-2 text-lg font-semibold mb-3">
                      <User className="h-4 w-4" />
                      Contact Information
                    </h3>
                    <div className="space-y-2">
                      <div>
                        <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Contact Name</label>
                        {isEditing ? (
                          <Input
                            value={editForm.contactName || ''}
                            onChange={(e) => setEditForm(prev => ({ ...prev, contactName: e.target.value }))}
                            placeholder="Contact Name"
                            className="mt-1"
                          />
                        ) : (
                          <p className="font-medium">{selectedClient.contactName}</p>
                        )}
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Email</label>
                        {isEditing ? (
                          <Input
                            type="email"
                            value={editForm.email || ''}
                            onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                            placeholder="Email address"
                            className="mt-1"
                          />
                        ) : selectedClient.email ? (
                          <div className="flex items-center gap-2 mt-1">
                            <Mail className="h-4 w-4 text-gray-400" />
                            <p className="text-sm">{selectedClient.email}</p>
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500 italic">No email provided</p>
                        )}
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Phone</label>
                        {isEditing ? (
                          <Input
                            type="tel"
                            value={editForm.phone || ''}
                            onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                            placeholder="Phone number"
                            className="mt-1"
                          />
                        ) : selectedClient.phone ? (
                          <div className="flex items-center gap-2 mt-1">
                            <Phone className="h-4 w-4 text-gray-400" />
                            <p className="text-sm">{selectedClient.phone}</p>
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500 italic">No phone provided</p>
                        )}
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Address</label>
                        {isEditing ? (
                          <Input
                            value={editForm.address || ''}
                            onChange={(e) => setEditForm(prev => ({ ...prev, address: e.target.value }))}
                            placeholder="Business address"
                            className="mt-1"
                          />
                        ) : selectedClient.address ? (
                          <div className="flex items-start gap-2 mt-1">
                            <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
                            <p className="text-sm">{selectedClient.address}</p>
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500 italic">No address provided</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Client Portal Section */}
              <div className="border-t pt-4">
                <h3 className="flex items-center gap-2 text-lg font-semibold mb-3">
                  <ExternalLink className="h-4 w-4" />
                  Client Portal Access
                </h3>
                <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Input
                      value={getPortalUrl(selectedClient)}
                      readOnly
                      className="font-mono text-xs bg-white dark:bg-gray-700"
                    />
                    <Button
                      size="sm"
                      onClick={() => copyPortalUrl(selectedClient)}
                    >
                      Copy
                    </Button>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    Share this secure link with your client to access their portal
                  </p>
                </div>
              </div>

              {/* Client Stats */}
              <div className="border-t pt-4">
                <h3 className="flex items-center gap-2 text-lg font-semibold mb-3">
                  <FileText className="h-4 w-4" />
                  Account Summary
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="text-2xl font-bold text-primary">0</div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">Active Loads</div>
                  </div>
                  <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="text-2xl font-bold text-success">0</div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">Completed Loads</div>
                  </div>
                  <div className="text-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="text-2xl font-bold text-accent">$0</div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">Total Earnings</div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end pt-4 border-t">
                <Button variant="outline" onClick={() => setShowClientDetails(false)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Portal Details Modal */}
      <Dialog open={showPortalModal} onOpenChange={setShowPortalModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Client Portal Details</DialogTitle>
          </DialogHeader>
          {selectedClient && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">{selectedClient.companyName}</h3>
                <p className="text-sm text-gray-600">DOT: {selectedClient.dotNumber}</p>
              </div>
              
              <div>
                <label className="text-sm font-medium">Portal URL:</label>
                <div className="flex items-center space-x-2 mt-1">
                  <Input
                    value={getPortalUrl(selectedClient)}
                    readOnly
                    className="font-mono text-sm"
                  />
                  <Button
                    size="sm"
                    onClick={() => copyPortalUrl(selectedClient)}
                  >
                    Copy
                  </Button>
                </div>
              </div>

              <div className="bg-muted p-4 rounded-lg">
                <h4 className="font-medium mb-2">Portal Features:</h4>
                <ul className="text-sm space-y-1 text-gray-600">
                  <li>• View and download documents</li>
                  <li>• Track load status and history</li>
                  <li>• Access commission information</li>
                  <li>• Secure, private access only</li>
                </ul>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
