import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { PageHeader } from "@/components/layout/page-header";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { RecentLoads } from "@/components/dashboard/recent-loads";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { ClientActivity } from "@/components/dashboard/client-activity";
import { RecentMessages } from "@/components/dashboard/recent-messages";
import { DocumentPreview } from "@/components/dashboard/document-preview";
import { StartFreshBanner } from "@/components/ui/start-fresh-banner";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { isUnauthorizedError } from "@/lib/authUtils";

interface Stats {
  activeClients: number;
  activeLoads: number;
  monthlyRevenue: string;
  avgCommission: string;
}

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

interface Message {
  id: string;
  subject?: string;
  content: string;
  isRead: boolean;
  createdAt: string;
  toClient: {
    id: string;
    companyName: string;
    dotNumber: string;
  };
}

interface Document {
  id: string;
  fileName: string;
  originalName: string;
  category: string;
  fileSize: number;
  createdAt: string;
  client?: {
    id: string;
    companyName: string;
    dotNumber: string;
  };
}

export default function Dashboard() {
  const { toast } = useToast();

  const { data: stats, isLoading: statsLoading, error: statsError } = useQuery<Stats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: loads, isLoading: loadsLoading, error: loadsError } = useQuery<Load[]>({
    queryKey: ["/api/loads"],
  });

  const { data: messages, isLoading: messagesLoading, error: messagesError } = useQuery<Message[]>({
    queryKey: ["/api/messages"],
  });

  const { data: documents, isLoading: documentsLoading, error: documentsError } = useQuery<Document[]>({
    queryKey: ["/api/documents"],
  });

  // Handle unauthorized errors
  useEffect(() => {
    const errors = [statsError, loadsError, messagesError, documentsError].filter(Boolean);
    for (const error of errors) {
      if (error && isUnauthorizedError(error as Error)) {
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
  }, [statsError, loadsError, messagesError, documentsError, toast]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHeader />
      <main className="p-6">
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Dashboard Overview
            </h1>
            <p className="text-muted-foreground">
              Manage your dispatch operations efficiently
            </p>
          </div>

          {/* Start Fresh Banner for Trial Users */}
          <StartFreshBanner 
            section="Operations Dashboard"
            description="Explore dispatch management with sample clients, loads, and documents."
          />

          {/* Stats Cards */}
          <StatsCards stats={stats} isLoading={statsLoading} />

          {/* Main Dashboard Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Recent Activity & Quick Actions */}
            <div className="lg:col-span-2 space-y-8">
              <RecentLoads loads={loads} isLoading={loadsLoading} />
              <QuickActions />
            </div>

            {/* Right Column - Client Status & Messages */}
            <div className="space-y-8">
              <ClientActivity />
              <RecentMessages messages={messages} isLoading={messagesLoading} />
              <DocumentPreview documents={documents} isLoading={documentsLoading} />
            </div>
          </div>
      </main>
    </div>
  );
}
