import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, MessageSquare, FileText } from "lucide-react";
import { Link } from "wouter";

export function ClientActivity() {
  // This would normally come from an API call
  const activities = [
    {
      id: "1",
      client: {
        name: "Mike's Transport",
        initials: "MT",
      },
      action: "Load delivered - $4,000",
      time: "2 hours ago",
      type: "delivery",
      icon: CheckCircle,
      iconColor: "text-success",
      bgColor: "bg-success",
    },
    {
      id: "2",
      client: {
        name: "Southwest Freight",
        initials: "SF",
      },
      action: "New message received",
      time: "4 hours ago",
      type: "message",
      icon: MessageSquare,
      iconColor: "text-accent",
      bgColor: "bg-warning",
    },
    {
      id: "3",
      client: {
        name: "Eagle Hauling",
        initials: "EH",
      },
      action: "Documents uploaded",
      time: "6 hours ago",
      type: "document",
      icon: FileText,
      iconColor: "text-primary",
      bgColor: "bg-primary",
    },
  ];

  return (
    <Card className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Client Activity</h2>
          <Link href="/clients">
            <Button variant="ghost" className="text-primary hover:text-primary/80 font-medium">
              View All
            </Button>
          </Link>
        </div>

        <div className="space-y-4">
          {activities.map((activity) => (
            <div
              key={activity.id}
              className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <div className={`w-10 h-10 ${activity.bgColor} rounded-full flex items-center justify-center text-white text-sm font-semibold`}>
                <span>{activity.client.initials}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {activity.client.name}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {activity.action}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-500">
                  {activity.time}
                </p>
              </div>
              <div className={activity.iconColor}>
                <activity.icon className="h-5 w-5" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
