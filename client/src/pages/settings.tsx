import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, User, Bell, Shield, Camera, AtSign, Users, Globe, ShieldCheck, 
  Lock, LogOut, Loader2, MessageCircle, CreditCard, Receipt, Palette, 
  Settings as SettingsIcon, Eye, Pin, Copy, DollarSign, Check
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/components/theme-provider";
import type { Membership, Community } from "@shared/schema";

type SettingsSection = 
  | "communities" 
  | "profile" 
  | "affiliates" 
  | "payouts" 
  | "account" 
  | "notifications" 
  | "chat" 
  | "payment-methods" 
  | "payment-history" 
  | "theme";

const menuItems: { id: SettingsSection; label: string; icon: typeof Users }[] = [
  { id: "communities", label: "Communities", icon: Users },
  { id: "profile", label: "Profile", icon: User },
  { id: "affiliates", label: "Affiliates", icon: DollarSign },
  { id: "payouts", label: "Payouts", icon: Receipt },
  { id: "account", label: "Account", icon: Shield },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "chat", label: "Chat", icon: MessageCircle },
  { id: "payment-methods", label: "Payment methods", icon: CreditCard },
  { id: "payment-history", label: "Payment history", icon: Receipt },
  { id: "theme", label: "Theme", icon: Palette },
];

export default function Settings() {
  const [activeSection, setActiveSection] = useState<SettingsSection>("communities");
  const [tagPreference, setTagPreference] = useState("friends");
  const [isPrivate, setIsPrivate] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  
  const { data: memberships = [], isLoading: membershipsLoading } = useQuery<Membership[]>({
    queryKey: ["/api/memberships"],
  });

  const { data: communities = [] } = useQuery<Community[]>({
    queryKey: ["/api/communities"],
  });

  const leaveMutation = useMutation({
    mutationFn: async (communityId: string) => {
      await apiRequest("DELETE", `/api/memberships/${communityId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/memberships"] });
      queryClient.invalidateQueries({ queryKey: ["/api/communities"] });
      toast({
        title: "Left community",
        description: "You have successfully left the community.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to leave community",
        variant: "destructive",
      });
    },
  });

  const getCommunityDetails = (communityId: string) => {
    return communities.find(c => c.id === communityId);
  };

  const copyAffiliateLink = () => {
    navigator.clipboard.writeText("https://learned.lk/signup?ref=kasunp123456");
    setCopiedLink(true);
    toast({ title: "Link copied!", description: "Affiliate link copied to clipboard" });
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const renderContent = () => {
    switch (activeSection) {
      case "communities":
        return (
          <Card data-testid="settings-communities-section">
            <CardHeader>
              <CardTitle className="text-lg">Communities</CardTitle>
              <CardDescription>Drag and drop to reorder, pin to sidebar, or hide.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {membershipsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : memberships.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  You are not a member of any communities yet.
                </p>
              ) : (
                memberships.map((membership) => {
                  const community = getCommunityDetails(membership.communityId);
                  
                  return (
                    <div 
                      key={membership.id}
                      className="flex items-center justify-between gap-4 p-3 rounded-md bg-muted/30"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={community?.icon || undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary text-sm">
                            {community?.name?.charAt(0) || "C"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{community?.name || "Unknown"}</p>
                          <p className="text-xs text-muted-foreground">
                            {community?.memberCount?.toLocaleString() || 0} members
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="secondary" 
                          size="sm"
                          data-testid={`button-settings-${membership.communityId}`}
                        >
                          SETTINGS
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          data-testid={`button-visibility-${membership.communityId}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          data-testid={`button-pin-${membership.communityId}`}
                        >
                          <Pin className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              className="text-destructive"
                              disabled={community?.creatorId === "user-1" || leaveMutation.isPending}
                              data-testid={`button-leave-${membership.communityId}`}
                            >
                              {leaveMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <LogOut className="h-4 w-4" />
                              )}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Leave Community</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to leave "{community?.name}"? 
                                You will lose access to community content and will need to rejoin to access it again.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel data-testid="button-cancel-leave">Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => leaveMutation.mutate(membership.communityId)}
                                className="bg-destructive text-destructive-foreground"
                                data-testid="button-confirm-leave"
                              >
                                Leave Community
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        );

      case "profile":
        return (
          <Card data-testid="settings-profile-section">
            <CardHeader>
              <CardTitle className="text-lg">Profile</CardTitle>
              <CardDescription>Update your personal information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-6">
                <div className="relative">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={undefined} />
                    <AvatarFallback className="bg-primary text-primary-foreground text-xl font-semibold">
                      KP
                    </AvatarFallback>
                  </Avatar>
                  <Button 
                    size="icon" 
                    variant="secondary" 
                    className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full"
                    data-testid="button-change-avatar"
                  >
                    <Camera className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex-1 space-y-1">
                  <p className="font-medium">Kasun Perera</p>
                  <p className="text-sm text-muted-foreground">@kasunp</p>
                </div>
              </div>

              <Separator />

              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="displayName">Display Name</Label>
                  <Input id="displayName" defaultValue="Kasun Perera" data-testid="input-display-name" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="username">Username</Label>
                  <Input id="username" defaultValue="kasunp" data-testid="input-username" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" defaultValue="kasun@example.com" data-testid="input-email" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="bio">Bio</Label>
                  <Input id="bio" placeholder="Tell us about yourself..." data-testid="input-bio" />
                </div>
              </div>

              <Button data-testid="button-save-profile">Save Changes</Button>
            </CardContent>
          </Card>
        );

      case "affiliates":
        return (
          <Card data-testid="settings-affiliates-section">
            <CardHeader>
              <CardTitle className="text-lg">Affiliates</CardTitle>
              <CardDescription>Earn commission for life when you invite somebody to create or join a Learned community.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 rounded-md bg-muted/30">
                  <p className="text-2xl font-bold">LKR 0</p>
                  <p className="text-sm text-muted-foreground">Last 30 days</p>
                </div>
                <div className="text-center p-4 rounded-md bg-muted/30">
                  <p className="text-2xl font-bold">LKR 0</p>
                  <p className="text-sm text-muted-foreground">Lifetime</p>
                </div>
                <div className="text-center p-4 rounded-md bg-muted/30 flex flex-col items-center justify-center">
                  <p className="text-2xl font-bold">LKR 0</p>
                  <p className="text-sm text-muted-foreground">Account balance</p>
                  <Button variant="secondary" size="sm" className="mt-2" disabled>PAYOUT</Button>
                </div>
              </div>

              <div className="space-y-3">
                <p className="font-medium">Your affiliate links</p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">Learned Platform</Badge>
                  {communities.slice(0, 3).map(c => (
                    <Badge key={c.id} variant="outline">{c.name}</Badge>
                  ))}
                </div>
              </div>

              <p className="text-sm text-muted-foreground">
                Earn <span className="font-medium text-foreground">40% commission</span> when you invite somebody to create a Learned community.
              </p>

              <div className="flex items-center gap-2">
                <Input 
                  readOnly 
                  value="https://learned.lk/signup?ref=kasunp123456" 
                  className="flex-1"
                  data-testid="input-affiliate-link"
                />
                <Button onClick={copyAffiliateLink} data-testid="button-copy-affiliate">
                  {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copiedLink ? "Copied" : "COPY"}
                </Button>
              </div>

              <div className="text-center py-8 text-muted-foreground">
                <DollarSign className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>Your referrals will show here</p>
              </div>
            </CardContent>
          </Card>
        );

      case "payouts":
        return (
          <Card data-testid="settings-payouts-section">
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg">Payouts</CardTitle>
                <CardDescription>Payouts for community and affiliate earnings.</CardDescription>
              </div>
              <Button variant="ghost" size="icon">
                <SettingsIcon className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">No payouts yet</p>
            </CardContent>
          </Card>
        );

      case "account":
        return (
          <Card data-testid="settings-account-section">
            <CardHeader>
              <CardTitle className="text-lg">Account</CardTitle>
              <CardDescription>Manage your account settings and privacy</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-muted-foreground" />
                    <Label>Private Account</Label>
                  </div>
                  <p className="text-sm text-muted-foreground">Only approved connections can see your posts and activity</p>
                </div>
                <Switch checked={isPrivate} onCheckedChange={setIsPrivate} data-testid="switch-private-account" />
              </div>
              {isPrivate && (
                <div className="pl-6 py-2 border-l-2 border-primary/20">
                  <p className="text-sm text-muted-foreground">
                    When enabled, people who want to connect with you will need to send a request that you can approve or decline.
                  </p>
                </div>
              )}
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Profile Visibility</Label>
                  <p className="text-sm text-muted-foreground">Allow others to view your profile</p>
                </div>
                <Switch defaultChecked data-testid="switch-profile-visibility" />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Show Activity Status</Label>
                  <p className="text-sm text-muted-foreground">Show when you are online</p>
                </div>
                <Switch defaultChecked data-testid="switch-activity-status" />
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <AtSign className="h-4 w-4 text-muted-foreground" />
                    <Label>Who can tag you in posts</Label>
                  </div>
                  <p className="text-sm text-muted-foreground">Control who can @mention you in community posts</p>
                </div>
                <Select value={tagPreference} onValueChange={setTagPreference}>
                  <SelectTrigger className="w-[180px]" data-testid="select-tag-preference">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="friends">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        <span>Friends only</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="anyone">
                      <div className="flex items-center gap-2">
                        <Globe className="h-4 w-4" />
                        <span>Anyone</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="admin_only">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4" />
                        <span>Admins only</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        );

      case "notifications":
        return (
          <Card data-testid="settings-notifications-section">
            <CardHeader>
              <CardTitle className="text-lg">Notifications</CardTitle>
              <CardDescription>Configure how you receive notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">Receive updates via email</p>
                </div>
                <Switch defaultChecked data-testid="switch-email-notifications" />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Push Notifications</Label>
                  <p className="text-sm text-muted-foreground">Receive push notifications</p>
                </div>
                <Switch defaultChecked data-testid="switch-push-notifications" />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>New Post Alerts</Label>
                  <p className="text-sm text-muted-foreground">Get notified about new community posts</p>
                </div>
                <Switch data-testid="switch-post-alerts" />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Course Updates</Label>
                  <p className="text-sm text-muted-foreground">Get notified about course updates</p>
                </div>
                <Switch defaultChecked data-testid="switch-course-updates" />
              </div>
            </CardContent>
          </Card>
        );

      case "chat":
        return (
          <Card data-testid="settings-chat-section">
            <CardHeader>
              <CardTitle className="text-lg">Chat</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Notifications</Label>
                  <p className="text-sm text-muted-foreground">Notify me with sound and blinking tab header when somebody messages me.</p>
                </div>
                <Switch defaultChecked data-testid="switch-chat-notifications" />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Email notifications</Label>
                  <p className="text-sm text-muted-foreground">If you're offline and somebody messages you, we'll let you know via email. We won't email you if you're online.</p>
                </div>
                <Switch defaultChecked data-testid="switch-chat-email" />
              </div>
              <Separator />
              
              <div className="space-y-3">
                <div>
                  <p className="font-medium">Who can message me?</p>
                  <p className="text-sm text-muted-foreground">Only members in the group you're in can message you. You choose what group users can message you from by turning your chat on/off below.</p>
                </div>
                
                {memberships.map((membership) => {
                  const community = getCommunityDetails(membership.communityId);
                  return (
                    <div key={membership.id} className="flex items-center justify-between p-3 rounded-md bg-muted/30">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={community?.icon || undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary text-sm">
                            {community?.name?.charAt(0) || "C"}
                          </AvatarFallback>
                        </Avatar>
                        <p className="font-medium">{community?.name || "Unknown"}</p>
                      </div>
                      <Select defaultValue="on">
                        <SelectTrigger className="w-24" data-testid={`select-chat-${membership.communityId}`}>
                          <MessageCircle className="h-4 w-4 mr-1" />
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="on">ON</SelectItem>
                          <SelectItem value="off">OFF</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <p className="font-medium">Blocked users</p>
                <p className="text-sm text-muted-foreground">You have no blocked users</p>
              </div>
            </CardContent>
          </Card>
        );

      case "payment-methods":
        return (
          <Card data-testid="settings-payment-methods-section">
            <CardHeader>
              <CardTitle className="text-lg">Payment methods</CardTitle>
              <CardDescription>Manage your payment methods for subscriptions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <CreditCard className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No payment methods added</p>
                <Button variant="outline" className="mt-4" data-testid="button-add-payment">
                  Add payment method
                </Button>
              </div>
            </CardContent>
          </Card>
        );

      case "payment-history":
        return (
          <Card data-testid="settings-payment-history-section">
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <CardTitle className="text-lg">Payment history</CardTitle>
              <Button variant="ghost" size="icon">
                <SettingsIcon className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-primary font-medium">December 4th 2025</span>
                <span className="text-muted-foreground">—</span>
                <span>LKR 7,500 for Tech Innovators membership</span>
              </div>
            </CardContent>
          </Card>
        );

      case "theme":
        return (
          <Card data-testid="settings-theme-section">
            <CardHeader>
              <CardTitle className="text-lg">Theme</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Theme</Label>
                <Select value={theme} onValueChange={(value: "light" | "dark" | "system") => setTheme(value)}>
                  <SelectTrigger data-testid="select-theme">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="system">System</SelectItem>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button data-testid="button-save-theme">SAVE</Button>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };
  
  return (
    <div className="flex gap-6 max-w-5xl mx-auto">
      <div className="flex items-start gap-4 mb-6 md:hidden">
        <Link href="/">
          <Button variant="ghost" size="icon" data-testid="button-back-mobile">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
      </div>

      <aside className="hidden md:block w-56 shrink-0">
        <div className="sticky top-4 space-y-1">
          <Link href="/">
            <Button variant="ghost" size="sm" className="mb-4 gap-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors text-left ${
                  isActive 
                    ? "bg-primary/10 text-primary" 
                    : "text-muted-foreground hover-elevate"
                }`}
                data-testid={`nav-${item.id}`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </aside>

      <div className="flex-1 md:hidden mb-4 overflow-x-auto">
        <div className="flex gap-1 pb-2">
          {menuItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  isActive 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-muted text-muted-foreground"
                }`}
                data-testid={`nav-mobile-${item.id}`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <main className="flex-1 min-w-0">
        {renderContent()}
      </main>
    </div>
  );
}
