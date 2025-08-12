import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { Header } from "@/components/layout/header";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { AddLoadModal } from "@/components/modals/add-load-modal";
import { Package, Search, Plus, Truck, CheckCircle, Clock, AlertCircle, DollarSign } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface Load {
  id: string;
  loadNumber: string;
  client: {
    id: string;
    companyName: string;
    dotNumber: string;
  };
  pickupLocation: string;
  deliveryLocation: string;
  pickupDate?: string;
  deliveryDate?: string;
  loadAmount: string;
  commissionAmount?: string;
  status: string;
  notes?: string;
  createdAt: string;
}

export default function Loads() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showAddLoad, setShowAddLoad] = useState(false);

  const { data: loads, isLoading, error } = useQuery({
    queryKey: ["/api/loads"],
  });

  const updateLoadMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const response = await apiRequest("PUT", `/api/loads/${id}`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/loads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success",
        description: "Load status updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update load status",
        variant: "destructive",
      });
    },
  });

  // Handle unauthorized errors
  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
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

  const filteredLoads = loads?.filter((load: Load) => {
    const matchesSearch = 
      load.loadNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      load.client.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      load.pickupLocation.toLowerCase().includes(searchQuery.toLowerCase()) ||
      load.deliveryLocation.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || load.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  }) || [];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "delivered":
        return CheckCircle;
      case "in_transit":
        return Truck;
      case "assigned":
        return Clock;
      case "cancelled":
        return AlertCircle;
      default:
        return Package;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "delivered":
        return "bg-success/10 text-success";
      case "in_transit":
        return "bg-warning/10 text-warning";
      case "assigned":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "cancelled":
        return "bg-destructive/10 text-destructive";
      default:
        return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "Not set";
    return new Date(dateString).toLocaleDateString();
  };

  const formatCurrency = (amount: string) => {
    return `$${parseFloat(amount).toLocaleString()}`;
  };

  const getLoadStats = () => {
    if (!loads) return { total: 0, active: 0, delivered: 0, revenue: 0 };
    
    return {
      total: loads.length,
      active: loads.filter((l: Load) => ['posted', 'assigned', 'in_transit'].includes(l.status)).length,
      delivered: loads.filter((l: Load) => l.status === 'delivered').length,
      revenue: loads
        .filter((l: Load) => l.status === 'delivered')
        .reduce((sum: number, l: Load) => sum + parseFloat(l.commissionAmount || '0'), 0),
    };
  };

  const stats = getLoadStats();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHeader />
      <main className="p-6">
          {/* Page Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Load Management
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Track and manage loads from posting to delivery
              </p>
            </div>
            <Button onClick={() => setShowAddLoad(true)} className="bg-primary hover:bg-primary/90">
              <Plus className="h-4 w-4 mr-2" />
              Post Load
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="bg-primary/10 p-3 rounded-lg">
                    <Package className="h-6 w-6 text-primary" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Loads</p>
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
                  <div className="bg-warning/10 p-3 rounded-lg">
                    <Truck className="h-6 w-6 text-warning" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Loads</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {stats.active}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="bg-success/10 p-3 rounded-lg">
                    <CheckCircle className="h-6 w-6 text-success" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Delivered</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {stats.delivered}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="bg-accent/10 p-3 rounded-lg">
                    <DollarSign className="h-6 w-6 text-accent" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Commission Earned</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      ${stats.revenue.toLocaleString()}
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
                    placeholder="Search by load number, client, or location..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="posted">Posted</SelectItem>
                    <SelectItem value="assigned">Assigned</SelectItem>
                    <SelectItem value="in_transit">In Transit</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Loads Table */}
          <Card>
            <CardHeader>
              <CardTitle>Load Directory</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-gray-500">Loading loads...</div>
                </div>
              ) : filteredLoads.length === 0 ? (
                <div className="text-center py-8">
                  <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">
                    {searchQuery || statusFilter !== "all" ? "No loads match your filters" : "No loads found"}
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Load ID</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Route</TableHead>
                      <TableHead>Dates</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Commission</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLoads.map((load: Load) => {
                      const StatusIcon = getStatusIcon(load.status);
                      return (
                        <TableRow key={load.id}>
                          <TableCell>
                            <Badge variant="outline" className="font-mono">
                              #{load.loadNumber}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{load.client.companyName}</div>
                              <div className="text-sm text-gray-500">
                                DOT: {load.client.dotNumber}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <div className="font-medium">{load.pickupLocation}</div>
                              <div className="text-gray-500">→ {load.deliveryLocation}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <div>Pickup: {formatDate(load.pickupDate)}</div>
                              <div>Delivery: {formatDate(load.deliveryDate)}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-semibold">
                              {formatCurrency(load.loadAmount)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-semibold text-success">
                              {load.commissionAmount 
                                ? formatCurrency(load.commissionAmount)
                                : "TBD"
                              }
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={`inline-flex items-center ${getStatusColor(load.status)}`}>
                              <StatusIcon className="mr-1 h-3 w-3" />
                              <span className="capitalize">{load.status.replace('_', ' ')}</span>
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Select
                              value={load.status}
                              onValueChange={(status) => updateLoadMutation.mutate({ id: load.id, status })}
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="posted">Posted</SelectItem>
                                <SelectItem value="assigned">Assigned</SelectItem>
                                <SelectItem value="in_transit">In Transit</SelectItem>
                                <SelectItem value="delivered">Delivered</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
      </main>

      <AddLoadModal open={showAddLoad} onOpenChange={setShowAddLoad} />
    </div>
  );
}
