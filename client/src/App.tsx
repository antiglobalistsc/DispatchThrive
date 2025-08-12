import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ChatWidget } from "@/components/ui/chat-widget";
import { useAuth } from "@/hooks/useAuth";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Clients from "@/pages/clients";
import Loads from "@/pages/loads";
import Documents from "@/pages/documents";
import Revenue from "@/pages/revenue";
import Messages from "@/pages/messages";
import ClientPortal from "@/pages/client-portal";
import NotFound from "@/pages/not-found";
import CRMDashboard from "@/pages/crm-dashboard";
import CRMProspects from "@/pages/crm-prospects";
import CRMCarriers from "@/pages/crm-carriers";
import Profile from "@/pages/profile";
import AdminUpload from "@/pages/admin-upload";
import ContactPurchase from "@/pages/contact-purchase";
import ContactMarketplace from "@/pages/contact-marketplace";
import SubscriptionRequired from "@/pages/subscription-required";
import Subscribe from "@/pages/subscribe";
import LeadCapture from "@/pages/lead-capture";
import AuthPage from "@/pages/auth-page";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <>
          <Route path="/" component={Landing} />
          <Route path="/auth" component={AuthPage} />
        </>
      ) : (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/clients" component={Clients} />
          <Route path="/loads" component={Loads} />
          <Route path="/documents" component={Documents} />
          <Route path="/revenue" component={Revenue} />
          <Route path="/messages" component={Messages} />
          <Route path="/crm" component={CRMDashboard} />
          <Route path="/crm/prospects" component={CRMProspects} />
          <Route path="/crm/owner-operators" component={CRMProspects} />
          <Route path="/crm/carriers" component={CRMCarriers} />
          <Route path="/crm/marketplace" component={ContactMarketplace} />
          <Route path="/profile" component={Profile} />
          <Route path="/admin/upload" component={AdminUpload} />
          <Route path="/subscription" component={SubscriptionRequired} />
          <Route path="/subscribe" component={Subscribe} />
        </>
      )}
      <Route path="/portal/:token" component={ClientPortal} />
      <Route path="/lead/:customUrl" component={LeadCapture} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="dark" storageKey="dispatch-theme">
        <TooltipProvider>
          <Toaster />
          <Router />
          <ChatWidget companyName="DispatchThrive" />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
