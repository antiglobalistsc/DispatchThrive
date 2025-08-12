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
import { DocumentUploadModal } from "@/components/modals/document-upload-modal";
import { 
  FileText, 
  Search, 
  Upload, 
  Download, 
  Trash2, 
  File, 
  Shield, 
  Tag, 
  Handshake,
  Calendar,
  User,
  Package
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface Document {
  id: string;
  fileName: string;
  originalName: string;
  fileSize: number;
  mimeType: string;
  category: string;
  expirationDate?: string;
  createdAt: string;
  client?: {
    id: string;
    companyName: string;
    dotNumber: string;
  };
  load?: {
    id: string;
    loadNumber: string;
  };
}

export default function Documents() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showUpload, setShowUpload] = useState(false);

  const { data: documents, isLoading, error } = useQuery({
    queryKey: ["/api/documents"],
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: async (documentId: string) => {
      await apiRequest("DELETE", `/api/documents/${documentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      toast({
        title: "Success",
        description: "Document deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete document",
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

  const filteredDocuments = documents?.filter((doc: Document) => {
    const matchesSearch = 
      doc.originalName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.client?.companyName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.load?.loadNumber?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = categoryFilter === "all" || doc.category === categoryFilter;
    
    return matchesSearch && matchesCategory;
  }) || [];

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "bol":
        return File;
      case "insurance":
        return Shield;
      case "permit":
        return Tag;
      case "contract":
        return Handshake;
      default:
        return FileText;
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const handleDownload = async (documentId: string, originalName: string) => {
    try {
      const response = await fetch(`/api/documents/${documentId}/download`, {
        credentials: 'include',
      });
      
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
      toast({
        title: "Error",
        description: "Failed to download document",
        variant: "destructive",
      });
    }
  };

  const isExpiringSoon = (expirationDate?: string) => {
    if (!expirationDate) return false;
    const expiry = new Date(expirationDate);
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000));
    return expiry <= thirtyDaysFromNow && expiry > now;
  };

  const isExpired = (expirationDate?: string) => {
    if (!expirationDate) return false;
    return new Date(expirationDate) <= new Date();
  };

  const getDocumentStats = () => {
    if (!documents) return { total: 0, bol: 0, insurance: 0, permit: 0, contract: 0, expiring: 0 };
    
    const stats = documents.reduce((acc: any, doc: Document) => {
      acc.total++;
      acc[doc.category] = (acc[doc.category] || 0) + 1;
      if (isExpiringSoon(doc.expirationDate) || isExpired(doc.expirationDate)) {
        acc.expiring++;
      }
      return acc;
    }, { total: 0, bol: 0, insurance: 0, permit: 0, contract: 0, expiring: 0 });

    return stats;
  };

  const stats = getDocumentStats();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHeader />
      <main className="p-6">
          {/* Page Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Document Management
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Organize and manage all client documents securely
              </p>
            </div>
            <Button onClick={() => setShowUpload(true)} className="bg-primary hover:bg-primary/90">
              <Upload className="h-4 w-4 mr-2" />
              Upload Document
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-6 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="bg-primary/10 p-3 rounded-lg">
                    <FileText className="h-6 w-6 text-primary" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total</p>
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
                  <div className="bg-accent/10 p-3 rounded-lg">
                    <File className="h-6 w-6 text-accent" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">BOLs</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {stats.bol}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="bg-success/10 p-3 rounded-lg">
                    <Shield className="h-6 w-6 text-success" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Insurance</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {stats.insurance}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="bg-warning/10 p-3 rounded-lg">
                    <Tag className="h-6 w-6 text-warning" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Permits</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {stats.permit}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="bg-primary/10 p-3 rounded-lg">
                    <Handshake className="h-6 w-6 text-primary" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Contracts</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {stats.contract}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="bg-destructive/10 p-3 rounded-lg">
                    <Calendar className="h-6 w-6 text-destructive" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Expiring</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {stats.expiring}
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
                    placeholder="Search by filename, client, or load..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Filter by category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="bol">Bills of Lading</SelectItem>
                    <SelectItem value="insurance">Insurance</SelectItem>
                    <SelectItem value="permit">Permits</SelectItem>
                    <SelectItem value="contract">Contracts</SelectItem>
                    <SelectItem value="invoice">Invoices</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Documents Table */}
          <Card>
            <CardHeader>
              <CardTitle>Document Library</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-gray-500">Loading documents...</div>
                </div>
              ) : filteredDocuments.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">
                    {searchQuery || categoryFilter !== "all" ? "No documents match your filters" : "No documents found"}
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Document</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Client/Load</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Uploaded</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredDocuments.map((doc: Document) => {
                      const CategoryIcon = getCategoryIcon(doc.category);
                      const expired = isExpired(doc.expirationDate);
                      const expiringSoon = isExpiringSoon(doc.expirationDate);
                      
                      return (
                        <TableRow key={doc.id}>
                          <TableCell>
                            <div className="flex items-center">
                              <CategoryIcon className="h-5 w-5 text-gray-400 mr-3" />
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
                            <div className="text-sm">
                              {doc.client && (
                                <div className="flex items-center mb-1">
                                  <User className="h-3 w-3 mr-1" />
                                  {doc.client.companyName}
                                </div>
                              )}
                              {doc.load && (
                                <div className="flex items-center">
                                  <Package className="h-3 w-3 mr-1" />
                                  #{doc.load.loadNumber}
                                </div>
                              )}
                              {!doc.client && !doc.load && (
                                <span className="text-gray-400">General</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{formatFileSize(doc.fileSize)}</span>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{formatDate(doc.createdAt)}</span>
                          </TableCell>
                          <TableCell>
                            {doc.expirationDate ? (
                              <div className="flex items-center">
                                <span className={`text-sm ${expired ? 'text-destructive' : expiringSoon ? 'text-warning' : 'text-gray-600'}`}>
                                  {formatDate(doc.expirationDate)}
                                </span>
                                {(expired || expiringSoon) && (
                                  <Calendar className={`h-3 w-3 ml-1 ${expired ? 'text-destructive' : 'text-warning'}`} />
                                )}
                              </div>
                            ) : (
                              <span className="text-gray-400 text-sm">No expiry</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDownload(doc.id, doc.originalName)}
                              >
                                <Download className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => deleteDocumentMutation.mutate(doc.id)}
                                disabled={deleteDocumentMutation.isPending}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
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
      </main>

      <DocumentUploadModal open={showUpload} onOpenChange={setShowUpload} />
    </div>
  );
}
