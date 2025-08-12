import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Send, MessageSquare } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";

interface Message {
  id: string;
  subject?: string;
  content: string;
  isRead: boolean;
  createdAt: string;
  toClient: {
    id: string;
    companyName: string;
  };
}

interface RecentMessagesProps {
  messages?: Message[];
  isLoading?: boolean;
}

export function RecentMessages({ messages, isLoading }: RecentMessagesProps) {
  const [quickMessage, setQuickMessage] = useState("");

  const getClientInitials = (companyName: string) => {
    return companyName
      .split(" ")
      .map(word => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes}m ago`;
    } else if (diffInMinutes < 1440) {
      return `${Math.floor(diffInMinutes / 60)}h ago`;
    } else {
      return `${Math.floor(diffInMinutes / 1440)}d ago`;
    }
  };

  const handleSendMessage = () => {
    if (quickMessage.trim()) {
      // TODO: Implement send message functionality
      console.log("Sending message:", quickMessage);
      setQuickMessage("");
    }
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
            {[...Array(2)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const recentMessages = messages?.slice(0, 2) || [];

  return (
    <Card className="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Recent Messages</h2>
          <Link href="/messages">
            <Button variant="ghost" className="text-primary hover:text-primary/80 font-medium">
              View All
            </Button>
          </Link>
        </div>

        <div className="space-y-4">
          {recentMessages.length === 0 ? (
            <div className="text-center py-8">
              <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400">No messages found</p>
            </div>
          ) : (
            recentMessages.map((message) => (
              <div
                key={message.id}
                className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                  <span>{getClientInitials(message.toClient.companyName)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {message.toClient.companyName}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-500">
                      {formatTime(message.createdAt)}
                    </p>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                    {message.content}
                  </p>
                  <div className="flex items-center mt-1">
                    <Badge 
                      variant={message.isRead ? "secondary" : "destructive"}
                      className="text-xs"
                    >
                      {message.isRead ? "Read" : "Unread"}
                    </Badge>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Quick Message Input */}
        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex space-x-2">
            <Input
              type="text"
              placeholder="Quick message to all clients..."
              value={quickMessage}
              onChange={(e) => setQuickMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              className="flex-1"
            />
            <Button 
              onClick={handleSendMessage}
              disabled={!quickMessage.trim()}
              className="px-4 py-2 bg-primary text-white hover:bg-primary/90 transition-colors"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
