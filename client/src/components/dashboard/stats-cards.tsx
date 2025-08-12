import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Package, DollarSign, Percent, TrendingUp, Clock } from "lucide-react";

interface Stats {
  activeClients: number;
  activeLoads: number;
  monthlyRevenue: string;
  avgCommission: string;
}

interface StatsCardsProps {
  stats?: Stats;
  isLoading?: boolean;
}

export function StatsCards({ stats, isLoading }: StatsCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-16 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const statsData = [
    {
      title: "Active Clients",
      value: stats?.activeClients || 0,
      change: "+2 this month",
      icon: Users,
      iconColor: "text-primary",
      iconBg: "bg-primary/10",
      changeColor: "text-success",
      changeIcon: TrendingUp,
    },
    {
      title: "Active Loads",
      value: stats?.activeLoads || 0,
      change: `${Math.floor((stats?.activeLoads || 0) / 2)} in transit`,
      icon: Package,
      iconColor: "text-accent",
      iconBg: "bg-accent/10",
      changeColor: "text-accent",
      changeIcon: Clock,
    },
    {
      title: "This Month Revenue",
      value: `$${parseFloat(stats?.monthlyRevenue || '0').toLocaleString()}`,
      change: "+18% vs last month",
      icon: DollarSign,
      iconColor: "text-success",
      iconBg: "bg-success/10",
      changeColor: "text-success",
      changeIcon: TrendingUp,
    },
    {
      title: "Commission Rate",
      value: `${parseFloat(stats?.avgCommission || '0').toFixed(1)}%`,
      change: "Range: 5-8%",
      icon: Percent,
      iconColor: "text-secondary",
      iconBg: "bg-secondary/10",
      changeColor: "text-gray-500 dark:text-gray-400",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {statsData.map((stat, index) => (
        <Card key={index} className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  {stat.title}
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stat.value}
                </p>
                <p className={`text-sm mt-1 flex items-center ${stat.changeColor}`}>
                  {stat.changeIcon && <stat.changeIcon className="h-4 w-4 mr-1" />}
                  <span>{stat.change}</span>
                </p>
              </div>
              <div className={`p-3 rounded-lg ${stat.iconBg}`}>
                <stat.icon className={`text-xl h-6 w-6 ${stat.iconColor}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
