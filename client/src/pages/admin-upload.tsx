import React, { useState, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Header } from "@/components/layout/header";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  Upload, 
  FileText, 
  CheckCircle, 
  AlertCircle, 
  Database,
  Users as UsersIcon,
  DollarSign,
  Settings,
  Package,
  Shield,
  UserPlus,
  UserCheck,
  UserX,
  Coins,
  Search,
  Calendar,
  Clock
} from "lucide-react";
import type { User as UserType } from "@shared/schema";

interface UploadResult {
  success: boolean;
  processedCount: number;
  skippedCount: number;
  errors: string[];
}

interface AdminData {
  allUsers: UserType[];
}

export default function AdminUpload() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [userSearch, setUserSearch] = useState("");

  // Fetch admin data
  const { data: adminData, isLoading } = useQuery<AdminData>({
    queryKey: ["/api/profile"],
  });

  // Redirect if not admin
  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <PageHeader />
        <main className="p-6">
          <Card>
            <CardContent className="text-center py-8">
              <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
              <h3 className="text-lg font-semibold">Administrator Access Required</h3>
              <p className="text-muted-foreground">You need admin privileges to access the admin panel.</p>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('csvFile', file);
      
      const response = await fetch('/api/admin/upload-owner-operators', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      return response.json() as Promise<UploadResult>;
    },
    onSuccess: (result) => {
      toast({
        title: "Upload Complete",
        description: `Processed ${result.processedCount} contacts, skipped ${result.skippedCount}`,
      });
      setSelectedFile(null);
      setUploadProgress(0);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/owner-operators"] });
    },
    onError: (error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive",
      });
      setUploadProgress(0);
    },
  });

  const updateUserRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      return await apiRequest("PATCH", `/api/admin/users/${userId}/role`, { role });
    },
    onSuccess: () => {
      toast({
        title: "Role Updated",
        description: "User role has been updated successfully.",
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

  const grantUserCreditsMutation = useMutation({
    mutationFn: async ({ userId, credits }: { userId: string; credits: number }) => {
      return await apiRequest("POST", `/api/admin/users/${userId}/credits`, { credits });
    },
    onSuccess: () => {
      toast({
        title: "Credits Granted",
        description: "Contact credits have been granted successfully.",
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

  const grantUserAccessMutation = useMutation({
    mutationFn: async ({ userId, accessType, duration }: { userId: string; accessType: string; duration?: number }) => {
      return await apiRequest("POST", `/api/admin/users/${userId}/access`, { accessType, duration });
    },
    onSuccess: () => {
      toast({
        title: "Access Granted",
        description: "User access has been granted successfully.",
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

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        toast({
          title: "Invalid File Type",
          description: "Please select a CSV file",
          variant: "destructive",
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUpload = () => {
    if (!selectedFile) return;
    
    setUploadProgress(10);
    uploadMutation.mutate(selectedFile);
  };

  React.useEffect(() => {
    if (uploadMutation.isPending) {
      const interval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) return prev;
          return prev + 10;
        });
      }, 500);

      return () => clearInterval(interval);
    }
  }, [uploadMutation.isPending]);

  // Filter users based on search
  const filteredUsers = useMemo(() => {
    if (!adminData?.allUsers) return [];
    if (!userSearch.trim()) return adminData.allUsers;
    
    const searchTerm = userSearch.toLowerCase();
    return adminData.allUsers.filter(user => 
      user.firstName?.toLowerCase().includes(searchTerm) ||
      user.lastName?.toLowerCase().includes(searchTerm) ||
      user.email?.toLowerCase().includes(searchTerm) ||
      user.businessName?.toLowerCase().includes(searchTerm)
    );
  }, [adminData?.allUsers, userSearch]);

  const expectedColumns = [
    'DOT_NUMBER', 'LEGAL_NAME', 'DBA_NAME', 'PHY_STREET', 'PHY_CITY', 
    'PHY_STATE', 'PHY_ZIP', 'MAILING_STREET', 'MAILING_CITY', 'MAILING_STATE', 
    'MAILING_ZIP', 'TELEPHONE', 'FAX', 'EMAIL_ADDRESS', 'DRIVER_TOTAL'
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <PageHeader />
        <main className="p-6">
          <div className="text-center">Loading...</div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHeader />
      <main className="p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Admin Panel</h1>
          <p className="text-muted-foreground mt-2">
            Manage users, upload data, and configure system settings
          </p>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="users">User Management</TabsTrigger>
            <TabsTrigger value="upload">CSV Upload</TabsTrigger>
            <TabsTrigger value="system">System Actions</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Platform Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{adminData?.allUsers?.length || 0}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Admin Users</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {adminData?.allUsers?.filter(u => u.role === 'admin').length || 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Total Credits Granted</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {adminData?.allUsers?.reduce((sum, u) => sum + (u.adminGrantedCredits || 0), 0) || 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {adminData?.allUsers?.filter(u => u.operationsAccess === 'active' || u.crmAccess === 'active').length || 0}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            {/* User Management */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Shield className="w-5 h-5" />
                  <span>User Management</span>
                </CardTitle>
                <CardDescription>
                  Manage user roles, access permissions, and credit allocations
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Search Controls */}
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                      <Label htmlFor="user-search" className="text-sm font-medium">Search Users</Label>
                      <div className="relative mt-1">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="user-search"
                          placeholder="Search by name or email..."
                          value={userSearch}
                          onChange={(e) => setUserSearch(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Results Count */}
                  <div className="text-sm text-muted-foreground">
                    Showing {filteredUsers.length} of {adminData?.allUsers?.length || 0} users
                  </div>

                  {filteredUsers && filteredUsers.length > 0 ? (
                    <div className="space-y-4">
                      {filteredUsers.map((adminUser) => (
                        <div key={adminUser.id} className="p-4 border rounded-lg space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="space-y-1">
                              <div className="flex items-center space-x-2">
                                <span className="font-medium">
                                  {adminUser.firstName} {adminUser.lastName}
                                </span>
                                <Badge 
                                  variant={adminUser.role === 'admin' ? 'default' : 'secondary'}
                                >
                                  {adminUser.role || 'user'}
                                </Badge>
                                {adminUser.adminGrantedFullAccess && (
                                  <Badge variant="outline">Full Access</Badge>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {adminUser.email}
                              </p>
                              <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                                <span>Credits: {adminUser.contactCredits || 0}</span>
                                <span>Granted Credits: {adminUser.adminGrantedCredits || 0}</span>
                                <span>Operations: {adminUser.operationsAccess || 'none'}</span>
                                <span>CRM: {adminUser.crmAccess || 'none'}</span>
                              </div>
                              {adminUser.grantedBy && (
                                <p className="text-xs text-muted-foreground">
                                  Access granted by admin • {adminUser.grantedAt ? new Date(adminUser.grantedAt).toLocaleDateString() : 'Unknown date'}
                                </p>
                              )}
                            </div>
                            {adminUser.id !== user?.id && (
                              <div className="flex items-center space-x-2">
                                <Button
                                  size="sm"
                                  variant={adminUser.role === 'admin' ? 'destructive' : 'default'}
                                  onClick={() => updateUserRoleMutation.mutate({
                                    userId: adminUser.id,
                                    role: adminUser.role === 'admin' ? 'user' : 'admin'
                                  })}
                                >
                                  {adminUser.role === 'admin' ? (
                                    <>
                                      <UserX className="w-4 h-4 mr-1" />
                                      Remove Admin
                                    </>
                                  ) : (
                                    <>
                                      <UserPlus className="w-4 h-4 mr-1" />
                                      Make Admin
                                    </>
                                  )}
                                </Button>
                              </div>
                            )}
                          </div>
                          
                          {adminUser.id !== user?.id && (
                            <div className="space-y-3">
                              {/* Credit Management */}
                              <div>
                                <h4 className="text-sm font-medium mb-2">Credit Management</h4>
                                <div className="flex flex-wrap gap-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => grantUserCreditsMutation.mutate({
                                      userId: adminUser.id,
                                      credits: 100
                                    })}
                                  >
                                    <Coins className="w-4 h-4 mr-1" />
                                    +100
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => grantUserCreditsMutation.mutate({
                                      userId: adminUser.id,
                                      credits: 1000
                                    })}
                                  >
                                    <Coins className="w-4 h-4 mr-1" />
                                    +1,000
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => grantUserCreditsMutation.mutate({
                                      userId: adminUser.id,
                                      credits: 10000
                                    })}
                                  >
                                    <Coins className="w-4 h-4 mr-1" />
                                    +10,000
                                  </Button>
                                </div>
                              </div>

                              {/* Access Management */}
                              <div>
                                <h4 className="text-sm font-medium mb-3">Access Management</h4>
                                
                                {/* Permanent Access Options */}
                                <div className="space-y-3">
                                  <div>
                                    <h5 className="text-xs font-medium text-muted-foreground mb-2">Permanent Access</h5>
                                    <div className="flex flex-wrap gap-2">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => grantUserAccessMutation.mutate({
                                          userId: adminUser.id,
                                          accessType: 'operations'
                                        })}
                                      >
                                        <UserCheck className="w-4 h-4 mr-1" />
                                        Operations
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => grantUserAccessMutation.mutate({
                                          userId: adminUser.id,
                                          accessType: 'crm'
                                        })}
                                      >
                                        <UserCheck className="w-4 h-4 mr-1" />
                                        CRM
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => grantUserAccessMutation.mutate({
                                          userId: adminUser.id,
                                          accessType: 'full'
                                        })}
                                      >
                                        <UserCheck className="w-4 h-4 mr-1" />
                                        Full Access
                                      </Button>
                                    </div>
                                  </div>

                                  {/* Monthly Access Options */}
                                  <div>
                                    <h5 className="text-xs font-medium text-muted-foreground mb-2">Monthly Access</h5>
                                    <div className="grid grid-cols-3 gap-2">
                                      {/* Operations Monthly */}
                                      <div className="space-y-1">
                                        <p className="text-xs text-muted-foreground">Operations</p>
                                        <div className="flex flex-col gap-1">
                                          {[1, 3, 6, 12].map(months => (
                                            <Button
                                              key={`ops-${months}`}
                                              size="sm"
                                              variant="secondary"
                                              className="h-7 text-xs"
                                              onClick={() => grantUserAccessMutation.mutate({
                                                userId: adminUser.id,
                                                accessType: 'operations',
                                                duration: months
                                              })}
                                            >
                                              {months}mo
                                            </Button>
                                          ))}
                                        </div>
                                      </div>

                                      {/* CRM Monthly */}
                                      <div className="space-y-1">
                                        <p className="text-xs text-muted-foreground">CRM</p>
                                        <div className="flex flex-col gap-1">
                                          {[1, 3, 6, 12].map(months => (
                                            <Button
                                              key={`crm-${months}`}
                                              size="sm"
                                              variant="secondary"
                                              className="h-7 text-xs"
                                              onClick={() => grantUserAccessMutation.mutate({
                                                userId: adminUser.id,
                                                accessType: 'crm',
                                                duration: months
                                              })}
                                            >
                                              {months}mo
                                            </Button>
                                          ))}
                                        </div>
                                      </div>

                                      {/* Full Access Monthly */}
                                      <div className="space-y-1">
                                        <p className="text-xs text-muted-foreground">Full Access</p>
                                        <div className="flex flex-col gap-1">
                                          {[1, 3, 6, 12].map(months => (
                                            <Button
                                              key={`full-${months}`}
                                              size="sm"
                                              variant="secondary"
                                              className="h-7 text-xs"
                                              onClick={() => grantUserAccessMutation.mutate({
                                                userId: adminUser.id,
                                                accessType: 'full',
                                                duration: months
                                              })}
                                            >
                                              {months}mo
                                            </Button>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : userSearch.trim() ? (
                    <div className="text-center text-muted-foreground py-8">
                      <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <h3 className="text-lg font-semibold">No users found</h3>
                      <p>Try adjusting your search terms</p>
                    </div>
                  ) : (
                    <div className="text-center text-muted-foreground">
                      No users to manage
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="upload" className="space-y-6">
            {/* CSV Upload Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Upload className="w-5 h-5" />
                  <span>CSV Data Upload</span>
                </CardTitle>
                <CardDescription>
                  Upload owner operator contact data to the marketplace
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-muted/50 p-4 rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Expected CSV Format
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-muted-foreground">
                    {expectedColumns.map((column, index) => (
                      <div key={index} className="font-mono bg-background px-2 py-1 rounded">
                        {column}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <Input
                    type="file"
                    accept=".csv"
                    onChange={handleFileSelect}
                    className="flex-1"
                  />
                  <Button
                    onClick={handleUpload}
                    disabled={!selectedFile || uploadMutation.isPending}
                    className="min-w-[120px]"
                  >
                    {uploadMutation.isPending ? (
                      <>
                        <Upload className="w-4 h-4 mr-2 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Upload
                      </>
                    )}
                  </Button>
                </div>

                {selectedFile && (
                  <div className="text-sm text-muted-foreground">
                    Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </div>
                )}

                {uploadMutation.isPending && (
                  <div className="space-y-2">
                    <Progress value={uploadProgress} className="w-full" />
                    <p className="text-sm text-muted-foreground text-center">
                      Processing upload... {uploadProgress}%
                    </p>
                  </div>
                )}

                {uploadMutation.isSuccess && (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-medium">Upload completed successfully!</span>
                  </div>
                )}

                {uploadMutation.isError && (
                  <div className="flex items-center gap-2 text-red-600">
                    <AlertCircle className="w-5 h-5" />
                    <span className="font-medium">Upload failed. Please try again.</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="system" className="space-y-6">
            {/* System Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Settings className="w-5 h-5" />
                  <span>System Actions</span>
                </CardTitle>
                <CardDescription>
                  Administrative tools and system-wide operations
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Button variant="outline" className="justify-start">
                    <Package className="w-4 h-4 mr-2" />
                    Bulk User Operations
                  </Button>
                  <Button variant="outline" className="justify-start">
                    <DollarSign className="w-4 h-4 mr-2" />
                    Credit Reports
                  </Button>
                  <Button variant="outline" className="justify-start">
                    <UsersIcon className="w-4 h-4 mr-2" />
                    Export User Data
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}