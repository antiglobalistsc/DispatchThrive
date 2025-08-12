import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Truck, 
  FileText, 
  Package, 
  Download, 
  Shield, 
  CheckCircle,
  Clock,
  AlertCircle,
  Building,
  Phone,
  Mail,
  MapPin,
  Calendar,
  DollarSign
} from "lucide-react";

interface Client {
  id: string;
  dotNumber: string;
  companyName: string;
  contactName: string;
  email?: string;
  phone?: string;
  address?: string;
}

interface Load {
  id: string;
  loadNumber: string;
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

interface Document {
  id: string;
  fileName: string;
  originalName: string;
  fileSize: number;
  mimeType: string;
  category: string;
  expirationDate?: string;
  createdAt: string;
}

export default function ClientPortal() {
  const [, params] = useRoute("/portal/:token");
  const token = params?.token;

  const { data: client, isLoading: clientLoading, error: clientError } = useQuery({
    queryKey: [`/api/portal/${token}`],
    enabled: !!token,
    retry: false,
  });

  const { data: loads, isLoading: loadsLoading } = useQuery({
    queryKey: [`/api/portal/${token}/loads`],
    enabled: !!token && !!client,
    retry: false,
  });

  const { data: documents, isLoading: documentsLoading } = useQuery({
    queryKey: [`/api/portal/${token}/documents`],
    enabled: !!token && !!client,
    retry: false,
  });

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

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "bol":
        return "bg-accent/10 text-accent";
      case "insurance":
        return "bg-success/10 text-success";
      case "permit":
        return "bg-warning/10 text-warning";
      case "contract":
        return "bg-primary/10 text-primary";
      default:
        return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
    }
  };

  const getCategoryName = (category: string) => {
    switch (category) {
      case "bol":
        return "Bill of Lading";
      case "insurance":
        return "Insurance";
      case "permit":
        return "Permit";
      case "contract":
        return "Contract";
      case "invoice":
        return "Invoice";
      default:
        return category.charAt(0).toUpperCase() + category.slice(1);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "Not set";
    return new Date(dateString).toLocaleDateString();
  };

  const formatCurrency = (amount: string) => {
    return `$${parseFloat(amount).toLocaleString()}`;
  };

  const handleDownload = async (documentId: string, originalName: string) => {
    try {
      const response = await fetch(`/api/documents/${documentId}/download`);
      
      if (!response.ok) {
        throw new Error('Download failed');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = originalName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  if (clientError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6">
            <div className="text-center">
              <Shield className="h-12 w-12 text-destructive mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Portal Not Found
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                The client portal you're looking for doesn't exist or has been disabled.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (clientLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading portal...</p>
        </div>
      </div>
    );
  }

  const getLoadStats = () => {
    if (!loads) return { total: 0, active: 0, delivered: 0, totalCommission: 0 };
    
    return {
      total: loads.length,
      active: loads.filter((l: Load) => ['posted', 'assigned', 'in_transit'].includes(l.status)).length,
      delivered: loads.filter((l: Load) => l.status === 'delivered').length,
      totalCommission: loads
        .filter((l: Load) => l.status === 'delivered')
        .reduce((sum: number, l: Load) => sum + parseFloat(l.commissionAmount || '0'), 0),
    };
  };

  const loadStats = getLoadStats();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <header className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-accent p-2 rounded-lg">
                <Truck className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                  Dispatch<span className="text-blue-600 dark:text-blue-400">Thrive</span>
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">Client Portal</p>
              </div>
            </div>
            <Badge variant="secondary" className="bg-primary/10 text-primary">
              <Shield className="h-3 w-3 mr-1" />
              Secure Portal
            </Badge>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Client Info Header */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center text-white text-2xl font-bold">
                  {client?.companyName?.charAt(0)}
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {client.companyName}
                  </h1>
                  <p className="text-gray-600 dark:text-gray-400">
                    DOT Number: {client.dotNumber}
                  </p>
                  <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                    <div className="flex items-center">
                      <Building className="h-4 w-4 mr-1" />
                      {client.contactName}
                    </div>
                    {client.phone && (
                      <div className="flex items-center">
                        <Phone className="h-4 w-4 mr-1" />
                        {client.phone}
                      </div>
                    )}
                    {client.email && (
                      <div className="flex items-center">
                        <Mail className="h-4 w-4 mr-1" />
                        {client.email}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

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
                    {loadStats.total}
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
                    {loadStats.active}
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
                    {loadStats.delivered}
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
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Documents</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {documents?.length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="loads" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="loads">Load History</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
          </TabsList>

          <TabsContent value="loads">
            <Card>
              <CardHeader>
                <CardTitle>Your Loads</CardTitle>
              </CardHeader>
              <CardContent>
                {loadsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="text-gray-500">Loading loads...</div>
                  </div>
                ) : !loads || loads.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 dark:text-gray-400">No loads found</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Load ID</TableHead>
                        <TableHead>Route</TableHead>
                        <TableHead>Dates</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loads.map((load: Load) => {
                        const StatusIcon = getStatusIcon(load.status);
                        return (
                          <TableRow key={load.id}>
                            <TableCell>
                              <Badge variant="outline" className="font-mono">
                                #{load.loadNumber}
                              </Badge>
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
                              <Badge className={`inline-flex items-center ${getStatusColor(load.status)}`}>
                                <StatusIcon className="mr-1 h-3 w-3" />
                                <span className="capitalize">{load.status.replace('_', ' ')}</span>
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center text-sm text-gray-500">
                                <Calendar className="h-3 w-3 mr-1" />
                                {formatDate(load.createdAt)}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents">
            <Card>
              <CardHeader>
                <CardTitle>Your Documents</CardTitle>
              </CardHeader>
              <CardContent>
                {documentsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="text-gray-500">Loading documents...</div>
                  </div>
                ) : !documents || documents.length === 0 ? (
                  <div className="text-center py-8">
                    <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 dark:text-gray-400">No documents found</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Document</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Size</TableHead>
                        <TableHead>Uploaded</TableHead>
                        <TableHead>Expires</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {documents.map((doc: Document) => (
                        <TableRow key={doc.id}>
                          <TableCell>
                            <div className="flex items-center">
                              <FileText className="h-5 w-5 text-gray-400 mr-3" />
                              <div>
                                <div className="font-medium">{doc.originalName}</div>
                                <div className="text-sm text-gray-500">{doc.mimeType}</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={getCategoryColor(doc.category)}>
                              {getCategoryName(doc.category)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{formatFileSize(doc.fileSize)}</span>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{formatDate(doc.createdAt)}</span>
                          </TableCell>
                          <TableCell>
                            {doc.expirationDate ? (
                              <span className="text-sm">{formatDate(doc.expirationDate)}</span>
                            ) : (
                              <span className="text-gray-400 text-sm">No expiry</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDownload(doc.id, doc.originalName)}
                            >
                              <Download className="h-3 w-3 mr-1" />
                              Download
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-accent p-2 rounded-lg">
                <Truck className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white">
                  Dispatch<span className="text-blue-600 dark:text-blue-400">Thrive</span>
                </h3>
                <p className="text-sm text-gray-400">Dispatch tools that make dispatchers thrive</p>
              </div>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <Shield className="h-4 w-4" />
              <span>Secure Client Portal</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
