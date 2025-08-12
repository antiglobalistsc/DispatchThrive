import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Truck, Users, FileText, DollarSign, Shield, Clock, Zap, Database, MessageSquare, BarChart3, Settings, CheckCircle } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted">
      {/* Header */}
      <header className="bg-background/90 backdrop-blur-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-primary p-2 rounded-lg">
                <Truck className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">
                  Dispatch<span className="text-primary">Thrive</span>
                </h1>
              </div>
            </div>
            <Button 
              onClick={() => window.location.href = '/auth'}
              className="bg-primary hover:bg-primary/90"
            >
              Sign In
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-6">
            The <span className="text-primary">Ultimate</span> Platform for
            <span className="block">Dispatchers to <span className="text-primary">Thrive</span> and <span className="text-primary">Succeed</span></span>
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-4xl mx-auto">
            Two powerful modes in one platform: <strong>Operations</strong> for managing owner-operators, loads, and documents, 
            plus <strong>CRM</strong> for building carrier relationships and accessing our marketplace with almost <strong>500,000 verified contacts</strong>. 
            Everything you need to scale your dispatching business.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <Button 
              size="lg" 
              onClick={() => window.location.href = '/auth'}
              className="bg-primary hover:bg-primary/90"
            >
              Start Your 30-Day Free Trial
            </Button>
            <Button size="lg" variant="outline">
              Watch Demo
            </Button>
          </div>
          <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              30-day free trial
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              No credit card required
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              No setup fees
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              Cancel anytime
            </div>
          </div>
        </div>
      </section>

      {/* Subtle Divider */}
      <div className="w-full h-px bg-gradient-to-r from-transparent via-border to-transparent"></div>

      {/* Two Modes Section */}
      <section className="py-12 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Two <span className="text-primary">Powerful</span> Modes, One Platform
            </h2>
            <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
              Switch seamlessly between Operations for managing your current business and CRM for growing your network
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Operations Mode */}
            <Card className="border-2 border-primary/20 bg-primary/5 hover:border-primary/40 transition-colors">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 p-3 rounded-lg">
                    <Truck className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl">Operations Features</CardTitle>
                    <p className="text-muted-foreground">Complete dispatch management</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" />
                    <span className="text-sm">Owner Operator Management</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-primary" />
                    <span className="text-sm">Load Tracking & Dispatch</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    <span className="text-sm">Document Management</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-primary" />
                    <span className="text-sm">Revenue & Commission Tracking</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-primary" />
                    <span className="text-sm">Client Communication</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary" />
                    <span className="text-sm">Secure Client Portals</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* CRM Mode */}
            <Card className="border-2 border-primary/20 bg-primary/5 hover:border-primary/40 transition-colors">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 p-3 rounded-lg">
                    <Database className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl">CRM Features</CardTitle>
                    <p className="text-muted-foreground">Build carrier relationships with almost 500,000 contacts</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" />
                    <span className="text-sm">Prospect Management</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-primary" />
                    <span className="text-sm">Carrier Database</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4 text-primary" />
                    <span className="text-sm">500,000+ Contact Marketplace</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    <span className="text-sm">Lead Tracking & Analytics</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-primary" />
                    <span className="text-sm">Communication Tools</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Settings className="h-4 w-4 text-primary" />
                    <span className="text-sm">Convert Prospects to Clients</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Everything You Need Section */}
      <section className="py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Everything You Need to Succeed
            </h2>
            <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
              From managing your first owner-operator to scaling a full dispatch operation, 
              Dispatch<span className="text-primary">Thrive</span> grows with your business every step of the way
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
            {/* Row 1 */}
            <Card className="group border-2 hover:border-primary/30 hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-4 rounded-xl w-fit mb-4 group-hover:from-primary/20 group-hover:to-primary/10 transition-colors">
                  <Shield className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-3">Simple Client Access</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Give your clients instant access with personalized URLs. 
                  No complicated logins or passwords to remember.
                </p>
              </CardContent>
            </Card>

            <Card className="group border-2 hover:border-primary/30 hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-4 rounded-xl w-fit mb-4 group-hover:from-primary/20 group-hover:to-primary/10 transition-colors">
                  <Database className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-3">Contact Marketplace</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Access thousands of verified owner-operator contacts starting at 10 cents each. Filter by location, equipment type, 
                  and more to find the perfect matches for your loads.
                </p>
              </CardContent>
            </Card>

            <Card className="group border-2 hover:border-primary/30 hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-4 rounded-xl w-fit mb-4 group-hover:from-primary/20 group-hover:to-primary/10 transition-colors">
                  <Zap className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-3">Lightning Fast Setup</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Get started in minutes, not hours. Our intuitive interface means you can add your first 
                  client and load within 5 minutes of signing up.
                </p>
              </CardContent>
            </Card>

            {/* Row 2 */}
            <Card className="group border-2 hover:border-primary/30 hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-4 rounded-xl w-fit mb-4 group-hover:from-primary/20 group-hover:to-primary/10 transition-colors">
                  <Settings className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-3">Smart Automation</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Automatically calculate commissions, track load status, and convert prospects to clients 
                  with one click. Less manual work, more growth.
                </p>
              </CardContent>
            </Card>

            <Card className="group border-2 hover:border-primary/30 hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-4 rounded-xl w-fit mb-4 group-hover:from-primary/20 group-hover:to-primary/10 transition-colors">
                  <BarChart3 className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-3">Growth Analytics</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Track your revenue trends, monitor client performance, and identify your most profitable 
                  relationships with detailed reporting.
                </p>
              </CardContent>
            </Card>

            <Card className="group border-2 hover:border-primary/30 hover:shadow-lg transition-all duration-300">
              <CardContent className="p-6">
                <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-4 rounded-xl w-fit mb-4 group-hover:from-primary/20 group-hover:to-primary/10 transition-colors">
                  <Clock className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-3">Scale at Your Pace</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Start with Operations mode for your current business, add CRM when you're ready to grow, 
                  or use both from day one. Your choice.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Combined Success Stories & CTA */}
          <div className="bg-gradient-to-r from-primary/5 to-primary/10 rounded-2xl p-8 text-center">
            <div className="max-w-4xl mx-auto">
              <h3 className="text-3xl font-bold text-foreground mb-6">
                Ready to Transform Your Dispatch Business?
              </h3>
              <p className="text-lg text-muted-foreground mb-6">
                "I went from managing 3 owner-operators with spreadsheets to running a 20-truck operation 
                in 6 months. The client portals alone saved me 10 hours a week."
              </p>
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-8">
                <div className="flex -space-x-2">
                  <div className="w-8 h-8 bg-primary/20 rounded-full border-2 border-background"></div>
                  <div className="w-8 h-8 bg-primary/30 rounded-full border-2 border-background"></div>
                  <div className="w-8 h-8 bg-primary/40 rounded-full border-2 border-background"></div>
                </div>
                <span>Trusted by 500+ dispatch professionals</span>
              </div>
              <div className="flex justify-center mb-6">
                <Button 
                  size="lg" 
                  onClick={() => window.location.href = '/api/login'}
                  className="bg-primary hover:bg-primary/90 text-lg px-8 py-3"
                >
                  Start Your 30-Day Free Trial
                </Button>
              </div>
              <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  30-day free trial
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  No credit card required
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  No setup fees
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Cancel anytime
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-background border-t border-border py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-primary p-2 rounded-lg">
                <Truck className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">
                  Dispatch<span className="text-primary">Thrive</span>
                </h3>
                <p className="text-sm text-muted-foreground">Professional dispatch management platform</p>
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              © 2025 Dispatch<span className="text-primary">Thrive</span>. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}