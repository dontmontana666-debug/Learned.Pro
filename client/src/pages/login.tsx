import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Building2, ArrowRight, Mail, GraduationCap } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export default function LoginPage() {
  const [accountType, setAccountType] = useState<"individual" | "organization" | null>(null);
  const [organizationEmail, setOrganizationEmail] = useState("");
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (isAuthenticated) {
    setLocation("/");
    return null;
  }

  const handleReplitAuth = () => {
    window.location.href = "/api/login";
  };

  const handleOrganizationEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    window.location.href = `/api/login?email_hint=${encodeURIComponent(organizationEmail)}`;
  };

  const extractDomain = (email: string) => {
    const match = email.match(/@(.+)$/);
    return match ? match[1] : null;
  };

  const isValidOrganizationEmail = (email: string) => {
    const domain = extractDomain(email);
    if (!domain) return false;
    const publicDomains = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com", "aol.com", "protonmail.com"];
    return !publicDomains.includes(domain.toLowerCase());
  };

  if (!accountType) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="w-full max-w-lg">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-4">
              <GraduationCap className="h-10 w-10 text-primary" />
              <h1 className="text-3xl font-bold">Learned</h1>
            </div>
            <p className="text-muted-foreground">
              Join Sri Lanka's community learning platform
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle data-testid="text-account-type-title">Choose your account type</CardTitle>
              <CardDescription>
                Select how you want to sign up for Learned
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                variant="outline"
                className="w-full h-auto p-4 flex items-start gap-4 justify-start"
                onClick={() => setAccountType("individual")}
                data-testid="button-individual-account"
              >
                <div className="bg-primary/10 p-3 rounded-full">
                  <User className="h-6 w-6 text-primary" />
                </div>
                <div className="text-left">
                  <div className="font-semibold">Individual Account</div>
                  <div className="text-sm text-muted-foreground">
                    For personal learning and creating content
                  </div>
                </div>
                <ArrowRight className="ml-auto h-5 w-5 text-muted-foreground" />
              </Button>

              <Button
                variant="outline"
                className="w-full h-auto p-4 flex items-start gap-4 justify-start"
                onClick={() => setAccountType("organization")}
                data-testid="button-organization-account"
              >
                <div className="bg-secondary/10 p-3 rounded-full">
                  <Building2 className="h-6 w-6 text-secondary" />
                </div>
                <div className="text-left">
                  <div className="font-semibold">School / Organization</div>
                  <div className="text-sm text-muted-foreground">
                    For schools, universities, or companies
                  </div>
                </div>
                <ArrowRight className="ml-auto h-5 w-5 text-muted-foreground" />
              </Button>
            </CardContent>
          </Card>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Already have an account?{" "}
            <Button variant="ghost" className="p-0 h-auto text-primary" onClick={handleReplitAuth} data-testid="link-sign-in">
              Sign in
            </Button>
          </p>
        </div>
      </div>
    );
  }

  if (accountType === "organization") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="w-full max-w-lg">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-4">
              <GraduationCap className="h-10 w-10 text-primary" />
              <h1 className="text-3xl font-bold">Learned</h1>
            </div>
            <p className="text-muted-foreground">
              School & Organization Account
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle data-testid="text-org-login-title">Sign in with your organization email</CardTitle>
              <CardDescription>
                Use your school or company email address to join your organization's workspace
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleOrganizationEmailSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="org-email">Organization Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="org-email"
                      type="email"
                      placeholder="name@school.edu or name@company.com"
                      value={organizationEmail}
                      onChange={(e) => setOrganizationEmail(e.target.value)}
                      className="pl-10"
                      required
                      data-testid="input-org-email"
                    />
                  </div>
                  {organizationEmail && !isValidOrganizationEmail(organizationEmail) && (
                    <p className="text-sm text-destructive" data-testid="text-email-warning">
                      Please use your school or company email, not a personal email address
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={!organizationEmail || !isValidOrganizationEmail(organizationEmail)}
                  data-testid="button-continue-org"
                >
                  Continue with organization email
                </Button>
              </form>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Or</span>
                </div>
              </div>

              <Button
                variant="outline"
                className="w-full"
                onClick={handleReplitAuth}
                data-testid="button-org-sso"
              >
                Continue with SSO
              </Button>

              <Button
                variant="ghost"
                className="w-full mt-4"
                onClick={() => setAccountType(null)}
                data-testid="button-back-to-selection"
              >
                Back to account selection
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <GraduationCap className="h-10 w-10 text-primary" />
            <h1 className="text-3xl font-bold">Learned</h1>
          </div>
          <p className="text-muted-foreground">
            Individual Account
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle data-testid="text-individual-login-title">Create your account</CardTitle>
            <CardDescription>
              Sign up with your preferred method to start learning
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Tabs defaultValue="social" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="social" data-testid="tab-social">Social Login</TabsTrigger>
                <TabsTrigger value="email" data-testid="tab-email">Email</TabsTrigger>
              </TabsList>
              
              <TabsContent value="social" className="space-y-3 mt-4">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleReplitAuth}
                  data-testid="button-google-login"
                >
                  <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  Continue with Google
                </Button>
                
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleReplitAuth}
                  data-testid="button-github-login"
                >
                  <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
                  </svg>
                  Continue with GitHub
                </Button>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleReplitAuth}
                  data-testid="button-apple-login"
                >
                  <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                  </svg>
                  Continue with Apple
                </Button>
              </TabsContent>

              <TabsContent value="email" className="mt-4">
                <Button
                  className="w-full"
                  onClick={handleReplitAuth}
                  data-testid="button-email-login"
                >
                  <Mail className="mr-2 h-4 w-4" />
                  Continue with Email
                </Button>
                <p className="text-xs text-muted-foreground text-center mt-3">
                  You'll receive a magic link to sign in
                </p>
              </TabsContent>
            </Tabs>

            <Button
              variant="ghost"
              className="w-full mt-4"
              onClick={() => setAccountType(null)}
              data-testid="button-back-individual"
            >
              Back to account selection
            </Button>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-6">
          By signing up, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}
