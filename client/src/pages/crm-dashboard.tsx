import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Users, UserPlus, Target, TrendingUp, FileText, Building, MapPin, Phone, Mail, Truck, MessageSquare, UserCheck } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";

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
      const response = await apiRequest("POST", `/api/crm/prospects/${prospectId}/convert`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to convert prospect");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Prospect converted to client successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/crm/prospects"] });
      setShowProspectDetails(false);
    },
    onError: (error: Error) => {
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
        description: error.message || "Failed to convert prospect",
        variant: "destructive",
      });
    },
  });

  // Handle error with toast notification
  useEffect(() => {
    if (error && !isLoading) {
      if (isUnauthorizedError(error as Error)) {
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
    }
  }, [error, isLoading, toast]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "new":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "contacted":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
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

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHeader />
      <main className="p-6">
        {/* Page Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              CRM Dashboard
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Manage prospects, carriers, and client relationships
            </p>
          </div>
        </div>
        
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Prospects</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.total}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Contacted</CardTitle>
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.contacted}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Qualified</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.qualified}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Converted</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.converted}</div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Prospects */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="space-y-1.5">
                <CardTitle>Recent Prospects</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Latest prospects added to your CRM
                </p>
              </div>
              <Button onClick={() => setLocation("/crm/prospects")} size="sm">
                <UserPlus className="h-4 w-4 mr-2" />
                View All
              </Button>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
                        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4 animate-pulse"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : recentProspects.length > 0 ? (
                <div className="space-y-4">
                  {recentProspects.map((prospect: any) => (
                    <div 
                      key={prospect.id} 
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                      onClick={() => {
                        setSelectedProspect(prospect);
                        setShowProspectDetails(true);
                      }}
                    >
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                          <Building className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{prospect.companyName}</p>
                          <p className="text-xs text-gray-500">
                            DOT: {prospect.dotNumber} • {prospect.city}, {prospect.state}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Badge className={getStatusColor(prospect.status)}>
                          {prospect.status || 'new'}
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (prospect?.id) {
                              convertToClientMutation.mutate(prospect.id);
                            }
                          }}
                          disabled={convertToClientMutation.isPending}
                        >
                          {convertToClientMutation.isPending ? "Converting..." : "Convert"}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No prospects found</p>
                  <Button 
                    onClick={() => setLocation("/crm/prospects")} 
                    className="mt-4"
                    size="sm"
                  >
                    Add Your First Prospect
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>


        </div>
      </main>

      {/* Prospect Details Dialog */}
      <Dialog open={showProspectDetails} onOpenChange={setShowProspectDetails}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Prospect Details</DialogTitle>
          </DialogHeader>
          
          {selectedProspect && (
            <div className="space-y-6">
              {/* Company Info */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Building className="h-5 w-5" />
                    {selectedProspect.companyName}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">DOT Number:</span>
                      <p>{selectedProspect.dotNumber}</p>
                    </div>
                    <div>
                      <span className="font-medium">Status:</span>
                      <p>
                        <Badge className={getStatusColor(selectedProspect.status)}>
                          {selectedProspect.status || 'new'}
                        </Badge>
                      </p>
                    </div>
                  </div>

                  {/* Contact Information */}
                  {selectedProspect.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-gray-500" />
                      <span>{selectedProspect.phone}</span>
                    </div>
                  )}
                  
                  {selectedProspect.email && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 text-gray-500" />
                      <span>{selectedProspect.email}</span>
                    </div>
                  )}

                  {/* Address */}
                  {(selectedProspect.address || selectedProspect.city || selectedProspect.state) && (
                    <div className="flex items-start gap-2 text-sm">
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
    </div>
  );
}