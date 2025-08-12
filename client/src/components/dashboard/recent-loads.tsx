import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight, CheckCircle, Truck, Search, Package } from "lucide-react";
import { Link } from "wouter";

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
  status: string;
  commissionAmount: string;
}

interface RecentLoadsProps {
  loads?: Load[];
  isLoading?: boolean;
}

export function RecentLoads({ loads, isLoading }: RecentLoadsProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "delivered":
        return CheckCircle;
      case "in_transit":
        return Truck;
      default:
        return Search;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "delivered":
        return "bg-success/10 text-success";
      case "in_transit":
        return "bg-warning/10 text-warning";
      default:
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
    }
  };

  const getClientInitials = (companyName: string) => {
    return companyName
      .split(" ")
      .map(word => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (isLoading) {
    return (
      <Card className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const recentLoads = loads?.slice(0, 3) || [];

  return (
    <Card className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Recent Loads</h2>
          <Link href="/loads">
            <Button variant="ghost" className="text-primary hover:text-primary/80 font-medium">
              View All <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </Link>
        </div>
        
        {recentLoads.length === 0 ? (
          <div className="text-center py-8">
            <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400">No loads found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 font-medium text-gray-600 dark:text-gray-400">Load ID</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600 dark:text-gray-400">Client</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600 dark:text-gray-400">Route</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600 dark:text-gray-400">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-600 dark:text-gray-400">Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {recentLoads.map((load) => {
                  const StatusIcon = getStatusIcon(load.status);
                  return (
                    <tr key={load.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="py-4 px-4">
                        <span className="font-mono text-sm">#{load.loadNumber}</span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white text-sm font-semibold">
                            <span>{getClientInitials(load.client.companyName)}</span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">
                              {load.client.companyName}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              DOT: {load.client.dotNumber}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-sm">
                          <p className="text-gray-900 dark:text-white">{load.pickupLocation}</p>
                          <p className="text-gray-600 dark:text-gray-400">→ {load.deliveryLocation}</p>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <Badge className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(load.status)}`}>
                          <StatusIcon className="mr-1 h-3 w-3" />
                          <span className="capitalize">{load.status.replace('_', ' ')}</span>
                        </Badge>
                      </td>
                      <td className="py-4 px-4">
                        <span className="font-semibold text-gray-900 dark:text-white">
                          ${parseFloat(load.commissionAmount || '0').toLocaleString()}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
