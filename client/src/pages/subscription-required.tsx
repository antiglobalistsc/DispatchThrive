import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, CreditCard, CheckCircle } from "lucide-react";
import { useLocation } from "wouter";

export default function SubscriptionRequired() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  if (!user) {
    return null;
  }

  const now = new Date();
  const operationsTrialExpired = user.operationsTrialEnds && now > new Date(user.operationsTrialEnds);
  const crmTrialExpired = user.crmTrialEnds && now > new Date(user.crmTrialEnds);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getDaysRemaining = (dateString: string) => {
    const end = new Date(dateString);
    const diff = end.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 3600 * 24));
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">
            Manage Your Dispatch<span className="text-primary">Thrive</span> Subscription
          </h1>
          <p className="text-gray-600">Choose the features you need to grow your dispatch business</p>
        </div>

        {/* Trial Status Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Operations Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Operations Mode
                {user.operationsAccess === 'active' && (
                  <Badge variant="default" className="bg-green-500">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Active
                  </Badge>
                )}
                {user.operationsAccess === 'trial' && !operationsTrialExpired && (
                  <Badge variant="secondary">
                    <Clock className="w-3 h-3 mr-1" />
                    Trial
                  </Badge>
                )}
                {(user.operationsAccess === 'expired' || operationsTrialExpired) && (
                  <Badge variant="destructive">Expired</Badge>
                )}
              </CardTitle>
              <CardDescription>
                Manage clients, loads, documents, and revenue tracking
              </CardDescription>
            </CardHeader>
            <CardContent>
              {user.operationsAccess === 'trial' && user.operationsTrialEnds && !operationsTrialExpired && (
                <div className="text-sm text-gray-600 mb-4">
                  <p>Trial ends: {formatDate(user.operationsTrialEnds)}</p>
                  <p className="font-medium text-orange-600">
                    {getDaysRemaining(user.operationsTrialEnds)} days remaining
                  </p>
                </div>
              )}
              
              {user.operationsAccess === 'active' && (
                <p className="text-sm text-green-600 mb-4">
                  Your Operations subscription is active
                </p>
              )}

              {(user.operationsAccess === 'expired' || operationsTrialExpired) && (
                <div className="text-sm text-red-600 mb-4">
                  <p>Your Operations trial has expired</p>
                  <p>Subscribe to continue using Operations features</p>
                </div>
              )}

              <ul className="text-sm space-y-2 mb-4">
                <li>• Client management and communication</li>
                <li>• Load tracking and status updates</li>
                <li>• Document storage and sharing</li>
                <li>• Revenue and commission tracking</li>
                <li>• Client portal access</li>
              </ul>

              {user.operationsAccess !== 'active' && (
                <Button 
                  className="w-full"
                  onClick={() => window.open('/api/subscribe/operations', '_blank')}
                >
                  <CreditCard className="w-4 h-4 mr-2" />
                  Subscribe to Operations - $49/month
                </Button>
              )}
            </CardContent>
          </Card>

          {/* CRM Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                CRM Mode
                {user.crmAccess === 'active' && (
                  <Badge variant="default" className="bg-green-500">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Active
                  </Badge>
                )}
                {user.crmAccess === 'trial' && !crmTrialExpired && (
                  <Badge variant="secondary">
                    <Clock className="w-3 h-3 mr-1" />
                    Trial
                  </Badge>
                )}
                {(user.crmAccess === 'expired' || crmTrialExpired) && (
                  <Badge variant="destructive">Expired</Badge>
                )}
              </CardTitle>
              <CardDescription>
                Prospect management and contact marketplace
              </CardDescription>
            </CardHeader>
            <CardContent>
              {user.crmAccess === 'trial' && user.crmTrialEnds && !crmTrialExpired && (
                <div className="text-sm text-gray-600 mb-4">
                  <p>Trial ends: {formatDate(user.crmTrialEnds)}</p>
                  <p className="font-medium text-orange-600">
                    {getDaysRemaining(user.crmTrialEnds)} days remaining
                  </p>
                </div>
              )}
              
              {user.crmAccess === 'active' && (
                <p className="text-sm text-green-600 mb-4">
                  Your CRM subscription is active
                </p>
              )}

              {(user.crmAccess === 'expired' || crmTrialExpired) && (
                <div className="text-sm text-red-600 mb-4">
                  <p>Your CRM trial has expired</p>
                  <p>Subscribe to continue using CRM features</p>
                </div>
              )}

              <ul className="text-sm space-y-2 mb-4">
                <li>• Prospect and carrier management</li>
                <li>• Lead tracking and notes</li>
                <li>• Contact marketplace access</li>
                <li>• Owner operator database</li>
                <li>• Advanced CRM workflows</li>
              </ul>

              {user.crmAccess !== 'active' && (
                <Button 
                  className="w-full"
                  onClick={() => window.open('/api/subscribe/crm', '_blank')}
                >
                  <CreditCard className="w-4 h-4 mr-2" />
                  Subscribe to CRM - $39/month
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Combined Plan */}
        <Card className="border-2 border-blue-500">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Complete Dispatch<span className="text-primary">Thrive</span> Suite
              <Badge variant="outline" className="border-blue-500 text-blue-600">
                Best Value
              </Badge>
            </CardTitle>
            <CardDescription>
              Get both Operations and CRM modes at a discounted rate
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center mb-4">
              <div className="text-3xl font-bold text-blue-600">$79/month</div>
              <div className="text-sm text-gray-500 line-through">$88/month separately</div>
              <div className="text-sm text-green-600 font-medium">Save $9/month</div>
            </div>

            <ul className="text-sm space-y-1 mb-6">
              <li>• All Operations features</li>
              <li>• All CRM features</li>
              <li>• Seamless mode switching</li>
              <li>• Priority support</li>
            </ul>

            <Button 
              size="lg" 
              className="w-full bg-blue-600 hover:bg-blue-700"
              onClick={() => window.open('/api/subscribe/complete', '_blank')}
            >
              <CreditCard className="w-4 h-4 mr-2" />
              Subscribe to Complete Suite
            </Button>
          </CardContent>
        </Card>

        <div className="text-center mt-8">
          <Button 
            variant="outline" 
            onClick={() => setLocation('/')}
          >
            Back to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}