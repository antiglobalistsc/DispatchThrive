import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

import { Header } from "@/components/layout/header";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { 
  DollarSign, 
  TrendingUp, 
  Users, 
  Package, 
  Calendar,
  Download
} from "lucide-react";

interface Load {
  id: string;
  loadNumber: string;
  client: {
    id: string;
    companyName: string;
    dotNumber: string;
  };
  loadAmount: string;
  commissionAmount: string;
  status: string;
  createdAt: string;
}

export default function Revenue() {
  const { toast } = useToast();
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const { data: loads, isLoading, error } = useQuery({
    queryKey: ["/api/loads"],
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

  const filterLoadsByMonth = (loads: Load[], monthYear: string) => {
    const [year, month] = monthYear.split('-').map(Number);
    return loads?.filter((load: Load) => {
      const loadDate = new Date(load.createdAt);
      return loadDate.getFullYear() === year && 
             loadDate.getMonth() + 1 === month &&
             load.status === 'delivered';
    }) || [];
  };

  const getRevenueStats = (loads: Load[]) => {
    if (!loads) return { 
      totalCommission: 0, 
      totalLoads: 0, 
      avgCommission: 0, 
      clientCount: 0,
      byClient: new Map()
    };

    const deliveredLoads = loads.filter((load: Load) => load.status === 'delivered');
    const totalCommission = deliveredLoads.reduce((sum, load) => 
      sum + parseFloat(load.commissionAmount || '0'), 0
    );
    
    const clientRevenue = new Map();
    deliveredLoads.forEach(load => {
      const clientId = load.client.id;
      const existing = clientRevenue.get(clientId) || { 
        client: load.client, 
        commission: 0, 
        loads: 0 
      };
      existing.commission += parseFloat(load.commissionAmount || '0');
      existing.loads += 1;
      clientRevenue.set(clientId, existing);
    });

    return {
      totalCommission,
      totalLoads: deliveredLoads.length,
      avgCommission: deliveredLoads.length > 0 ? totalCommission / deliveredLoads.length : 0,
      clientCount: clientRevenue.size,
      byClient: clientRevenue
    };
  };

  const getAllTimeStats = () => getRevenueStats(loads);
  const getMonthlyStats = () => getRevenueStats(filterLoadsByMonth(loads, selectedMonth));

  const allTimeStats = getAllTimeStats();
  const monthlyStats = getMonthlyStats();
  const monthlyLoads = filterLoadsByMonth(loads, selectedMonth);

  const formatCurrency = (amount: number) => {
    return `$${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getMonthName = (monthYear: string) => {
    const [year, month] = monthYear.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const exportData = () => {
    const csvContent = [
      ['Load Number', 'Client', 'DOT Number', 'Load Amount', 'Commission', 'Date'].join(','),
      ...monthlyLoads.map(load => [
        load.loadNumber,
        `"${load.client.companyName}"`,
        load.client.dotNumber,
        load.loadAmount,
        load.commissionAmount,
        new Date(load.createdAt).toLocaleDateString()
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revenue-${selectedMonth}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  // Generate month options for the last 12 months
  const getMonthOptions = () => {
    const options = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const label = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      options.push({ value, label });
    }
    return options;
  };

  const monthOptions = getMonthOptions();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHeader />
      <main className="p-6">
          {/* Page Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Revenue Tracking
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Monitor your earnings and commission performance
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monthOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={exportData} variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
            </div>
          </div>

          {/* All-Time Stats */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">All-Time Performance</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="bg-success/10 p-3 rounded-lg">
                      <DollarSign className="h-6 w-6 text-success" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Earned</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {formatCurrency(allTimeStats.totalCommission)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="bg-primary/10 p-3 rounded-lg">
                      <Package className="h-6 w-6 text-primary" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Loads Delivered</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {allTimeStats.totalLoads}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="bg-accent/10 p-3 rounded-lg">
                      <TrendingUp className="h-6 w-6 text-accent" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Avg Commission</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {formatCurrency(allTimeStats.avgCommission)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="bg-secondary/10 p-3 rounded-lg">
                      <Users className="h-6 w-6 text-secondary" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Clients</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {allTimeStats.clientCount}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Monthly Stats */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {getMonthName(selectedMonth)} Performance
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="bg-success/10 p-3 rounded-lg">
                      <DollarSign className="h-6 w-6 text-success" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Monthly Revenue</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {formatCurrency(monthlyStats.totalCommission)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="bg-primary/10 p-3 rounded-lg">
                      <Package className="h-6 w-6 text-primary" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Loads This Month</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {monthlyStats.totalLoads}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="bg-accent/10 p-3 rounded-lg">
                      <TrendingUp className="h-6 w-6 text-accent" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Avg This Month</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {formatCurrency(monthlyStats.avgCommission)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="bg-warning/10 p-3 rounded-lg">
                      <Calendar className="h-6 w-6 text-warning" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Days in Month</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {new Date(parseInt(selectedMonth.split('-')[0]), parseInt(selectedMonth.split('-')[1]), 0).getDate()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Monthly Loads Table */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {getMonthName(selectedMonth)} Delivered Loads
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="text-gray-500">Loading revenue data...</div>
                  </div>
                ) : monthlyLoads.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 dark:text-gray-400">No delivered loads this month</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Load</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Commission</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {monthlyLoads.map((load: Load) => (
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
                            <span className="font-semibold text-success">
                              {formatCurrency(parseFloat(load.commissionAmount))}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">
                              {new Date(load.createdAt).toLocaleDateString()}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            {/* Client Revenue Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Client Revenue Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="text-gray-500">Loading client data...</div>
                  </div>
                ) : monthlyStats.byClient.size === 0 ? (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 dark:text-gray-400">No client revenue this month</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {Array.from(monthlyStats.byClient.values())
                      .sort((a, b) => b.commission - a.commission)
                      .map((clientData: any) => (
                        <div key={clientData.client.id} className="flex items-center justify-between p-4 bg-muted rounded-lg">
                          <div>
                            <div className="font-medium">{clientData.client.companyName}</div>
                            <div className="text-sm text-gray-500">
                              {clientData.loads} loads • DOT: {clientData.client.dotNumber}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold text-success">
                              {formatCurrency(clientData.commission)}
                            </div>
                            <div className="text-sm text-gray-500">
                              {formatCurrency(clientData.commission / clientData.loads)} avg
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
      </main>
    </div>
  );
}
