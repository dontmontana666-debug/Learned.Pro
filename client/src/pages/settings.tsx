import { useState } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, User, Bell, Shield, Camera, AtSign, Users, Globe, ShieldCheck, Lock } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Settings() {
  const [tagPreference, setTagPreference] = useState("friends");
  const [isPrivate, setIsPrivate] = useState(false);
  
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="font-heading text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground text-sm">Manage your account preferences</p>
        </div>
      </div>

      <Card data-testid="settings-profile-section">
        <CardHeader>
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Profile</CardTitle>
          </div>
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
              <Input 
                id="displayName" 
                defaultValue="Kasun Perera" 
                data-testid="input-display-name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="username">Username</Label>
              <Input 
                id="username" 
                defaultValue="kasunp" 
                data-testid="input-username"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                id="email" 
                type="email" 
                defaultValue="kasun@example.com" 
                data-testid="input-email"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bio">Bio</Label>
              <Input 
                id="bio" 
                placeholder="Tell us about yourself..." 
                data-testid="input-bio"
              />
            </div>
          </div>

          <Button data-testid="button-save-profile">Save Changes</Button>
        </CardContent>
      </Card>

      <Card data-testid="settings-notifications-section">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Notifications</CardTitle>
          </div>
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

      <Card data-testid="settings-privacy-section">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Privacy</CardTitle>
          </div>
          <CardDescription>Manage your privacy settings</CardDescription>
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
            <Switch 
              checked={isPrivate} 
              onCheckedChange={setIsPrivate}
              data-testid="switch-private-account" 
            />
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
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Allow Direct Messages</Label>
              <p className="text-sm text-muted-foreground">Let other members message you directly</p>
            </div>
            <Switch defaultChecked data-testid="switch-direct-messages" />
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
                <SelectItem value="friends" data-testid="tag-option-friends">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <span>Friends only</span>
                  </div>
                </SelectItem>
                <SelectItem value="anyone" data-testid="tag-option-anyone">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    <span>Anyone</span>
                  </div>
                </SelectItem>
                <SelectItem value="admin_only" data-testid="tag-option-admin">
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
    </div>
  );
}
