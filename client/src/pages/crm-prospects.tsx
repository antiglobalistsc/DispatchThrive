import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Users, UserPlus, Upload, Search, MoreHorizontal, MessageSquare, UserCheck, Trash2, Edit, FileText, MapPin, Phone, Mail, Truck, User, Building, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProspectSchema, insertClientSchema } from "@shared/schema";
import { z } from "zod";
import { ProspectNotesModal } from "@/components/modals/prospect-notes-modal";
import { StartFreshBanner } from "@/components/ui/start-fresh-banner";
import { useLocation } from "wouter";

type ProspectFormData = z.infer<typeof insertProspectSchema>;

export default function CRMProspects() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showAddProspect, setShowAddProspect] = useState(false);
  const [showUploadCSV, setShowUploadCSV] = useState(false);
  const [selectedProspect, setSelectedProspect] = useState<any>(null);
  const [showNotes, setShowNotes] = useState(false);
  const [showProspectDetails, setShowProspectDetails] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(100);

  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: prospectsResponse, isLoading, error } = useQuery({
    queryKey: ["/api/crm/prospects", currentPage, pageSize],
    queryFn: async () => {
      try {
        const response = await apiRequest("GET", `/api/crm/prospects?page=${currentPage}&limit=${pageSize}`);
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
  const pagination = prospectsResponse?.pagination;

  const form = useForm<ProspectFormData>({
    resolver: zodResolver(insertProspectSchema.extend({
      companyName: z.string().min(1, "Company name is required"),
    })),
    defaultValues: {
      companyName: "",
      contactName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      dotNumber: "",
      mcNumber: "",
      authority: "",
      equipmentType: "",
      status: "prospect",
      leadSource: "",
      estimatedValue: "",
      priority: "medium",
      assignedTo: "",
    },
  });

  const createProspectMutation = useMutation({
    mutationFn: async (data: ProspectFormData) => {
      await apiRequest("POST", "/api/crm/prospects", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/prospects"] });
      setCurrentPage(1); // Reset to first page when adding new prospect
      setShowAddProspect(false);
      form.reset();
      toast({
        title: "Success",
        description: "Prospect created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create prospect",
        variant: "destructive",
      });
    },
  });

  const convertToClientMutation = useMutation({
    mutationFn: async (prospectId: string) => {
      const prospect = prospects.find((p: any) => p.id === prospectId);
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

  const deleteProspectMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest(`/api/crm/prospects/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crm/prospects"] });
      toast({
        title: "Success",
        description: "Prospect deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete prospect",
        variant: "destructive",
      });
    },
  });

  const filteredProspects = (prospects as any[])?.filter((prospect: any) => {
    const matchesSearch = prospect.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         prospect.contactName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         prospect.email?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || prospect.status === statusFilter;
    return matchesSearch && matchesStatus;
  }) || [];

  const onSubmit = (data: ProspectFormData) => {
    createProspectMutation.mutate(data);
  };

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
    <div className="min-h-screen bg-background">
      <Header />
      <PageHeader />
      <main className="p-6">
        {/* Page Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Owner Operators
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Manage and track your owner operator prospects
            </p>
          </div>
          <div className="flex space-x-3">
            <Button variant="outline" onClick={() => setShowUploadCSV(true)}>
              <Upload className="h-4 w-4 mr-2" />
              Import CSV
            </Button>
            <Button onClick={() => setShowAddProspect(true)} className="bg-primary hover:bg-primary/90">
              <UserPlus className="h-4 w-4 mr-2" />
              Add Prospect
            </Button>
          </div>
        </div>

        {/* Start Fresh Banner for Trial Users */}
        <StartFreshBanner 
          section="CRM Prospects"
          description="Explore prospect management with sample owner operator data and notes."
        />

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Input
                    type="text"
                    placeholder="Search prospects..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                </div>
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="prospect">Prospect</SelectItem>
                  <SelectItem value="contacted">Contacted</SelectItem>
                  <SelectItem value="qualified">Qualified</SelectItem>
                  <SelectItem value="converted">Converted</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Prospects Table */}
        <Card>
          <CardHeader>
            <CardTitle>Prospects ({filteredProspects.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-gray-500">Loading prospects...</div>
              </div>
            ) : filteredProspects.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  {searchQuery || statusFilter !== "all" ? "No prospects match your filters" : "No prospects found"}
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Lead Source</TableHead>
                    <TableHead>Est. Value</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProspects.map((prospect: any) => (
                    <TableRow key={prospect.id} className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800" onClick={() => {
                      setSelectedProspect(prospect);
                      setShowProspectDetails(true);
                    }}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{prospect.companyName}</div>
                          <div className="text-sm text-gray-500">
                            {prospect.dotNumber && `DOT: ${prospect.dotNumber}`}
                            {prospect.mcNumber && ` • MC: ${prospect.mcNumber}`}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{prospect.contactName}</div>
                          <div className="text-sm text-gray-500">
                            {prospect.email && prospect.email}
                            {prospect.phone && ` • ${prospect.phone}`}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(prospect.status)}>
                          {prospect.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getPriorityColor(prospect.priority)}>
                          {prospect.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>{prospect.leadSource || "—"}</TableCell>
                      <TableCell>{prospect.estimatedValue || "—"}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedProspect(prospect);
                              setShowNotes(true);
                            }}
                          >
                            <MessageSquare className="h-3 w-3" />
                          </Button>
                          {prospect.status !== 'converted' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => convertToClientMutation.mutate(prospect.id)}
                              disabled={convertToClientMutation.isPending}
                            >
                              <UserCheck className="h-3 w-3" />
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => deleteProspectMutation.mutate(prospect.id)}
                            disabled={deleteProspectMutation.isPending}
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
            
            {/* Pagination Controls */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t">
                <div className="text-sm text-muted-foreground">
                  Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} prospects
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={pagination.page <= 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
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
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Add Prospect Modal */}
        <Dialog open={showAddProspect} onOpenChange={setShowAddProspect}>
          <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Prospect</DialogTitle>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="companyName">Company Name *</Label>
                  <Input
                    id="companyName"
                    {...form.register("companyName")}
                    placeholder="Enter company name"
                  />
                  {form.formState.errors.companyName && (
                    <p className="text-sm text-destructive mt-1">{form.formState.errors.companyName.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="contactName">Contact Name</Label>
                  <Input
                    id="contactName"
                    {...form.register("contactName")}
                    placeholder="Enter contact name"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    {...form.register("email")}
                    placeholder="Enter email address"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    {...form.register("phone")}
                    placeholder="Enter phone number"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  {...form.register("address")}
                  placeholder="Enter address"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    {...form.register("city")}
                    placeholder="Enter city"
                  />
                </div>
                <div>
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    {...form.register("state")}
                    placeholder="Enter state"
                  />
                </div>
                <div>
                  <Label htmlFor="zipCode">ZIP Code</Label>
                  <Input
                    id="zipCode"
                    {...form.register("zipCode")}
                    placeholder="Enter ZIP code"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="dotNumber">DOT Number</Label>
                  <Input
                    id="dotNumber"
                    {...form.register("dotNumber")}
                    placeholder="Enter DOT number"
                  />
                </div>
                <div>
                  <Label htmlFor="mcNumber">MC Number</Label>
                  <Input
                    id="mcNumber"
                    {...form.register("mcNumber")}
                    placeholder="Enter MC number"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="authority">Authority</Label>
                  <Input
                    id="authority"
                    {...form.register("authority")}
                    placeholder="Enter authority"
                  />
                </div>
                <div>
                  <Label htmlFor="equipmentType">Equipment Type</Label>
                  <Input
                    id="equipmentType"
                    {...form.register("equipmentType")}
                    placeholder="Enter equipment type"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="priority">Priority</Label>
                  <Select value={form.watch("priority") || "medium"} onValueChange={(value) => form.setValue("priority", value as any)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="leadSource">Lead Source</Label>
                  <Input
                    id="leadSource"
                    {...form.register("leadSource")}
                    placeholder="Enter lead source"
                  />
                </div>
                <div>
                  <Label htmlFor="estimatedValue">Estimated Value</Label>
                  <Input
                    id="estimatedValue"
                    {...form.register("estimatedValue")}
                    placeholder="Enter estimated value"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="assignedTo">Assigned To</Label>
                <Input
                  id="assignedTo"
                  {...form.register("assignedTo")}
                  placeholder="Enter assigned person"
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowAddProspect(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createProspectMutation.isPending}>
                  {createProspectMutation.isPending ? "Creating..." : "Create Prospect"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Prospect Notes Modal */}
        <ProspectNotesModal
          open={showNotes}
          onOpenChange={setShowNotes}
          prospect={selectedProspect}
        />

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
                    variant="outline"
                    onClick={() => {
                      setShowProspectDetails(false);
                      setShowNotes(true);
                    }}
                  >
                    <MessageSquare className="h-4 w-4 mr-2" />
                    View Notes
                  </Button>
                  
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
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* CSV Upload Modal */}
        <Dialog open={showUploadCSV} onOpenChange={setShowUploadCSV}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Import Prospects from CSV</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="csvFile">CSV File</Label>
                <Input
                  id="csvFile"
                  type="file"
                  accept=".csv"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const formData = new FormData();
                      formData.append('csvFile', file);
                      
                      fetch('/api/crm/import-csv', {
                        method: 'POST',
                        body: formData,
                      })
                      .then(response => response.json())
                      .then(data => {
                        queryClient.invalidateQueries({ queryKey: ["/api/crm/prospects"] });
                        setShowUploadCSV(false);
                        toast({
                          title: "Success",
                          description: data.message,
                        });
                      })
                      .catch(error => {
                        toast({
                          title: "Error",
                          description: "Failed to import CSV",
                          variant: "destructive",
                        });
                      });
                    }
                  }}
                />
              </div>
              <div className="text-sm text-gray-500">
                <p className="font-medium mb-2">CSV Format Requirements:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>First row should contain headers</li>
                  <li>Supported columns: Company Name, Contact Name, Email, Phone, Address, City, State, ZIP, DOT Number, MC Number, Authority, Equipment Type, Lead Source, Estimated Value, Priority, Assigned To</li>
                  <li>Company Name is required</li>
                </ul>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}