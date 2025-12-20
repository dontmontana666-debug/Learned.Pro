import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Breadcrumb, 
  BreadcrumbList, 
  BreadcrumbItem, 
  BreadcrumbLink, 
  BreadcrumbSeparator, 
  BreadcrumbPage 
} from "@/components/ui/breadcrumb";
import { 
  Home, Users, FileText, Calendar, Shield, ArrowLeft, UserPlus, UserMinus,
  Leaf, Gem, Code, Plane, Megaphone, GraduationCap, TreePalm, Shirt, Fish, HardHat
} from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Post, User } from "@shared/schema";

const iconMap: Record<string, any> = {
  Leaf, Gem, Code, Plane, Megaphone, GraduationCap, TreePalm, Shirt, Fish, HardHat
};

interface IndustryGroup {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  memberCount: number;
  isVerified: boolean;
  category: string;
  requirements: string | null;
  recentActivity: string | null;
}

interface GroupMembershipStatus {
  isMember: boolean;
  status: string;
}

export default function GroupPage() {
  const { slug } = useParams<{ slug: string }>();
  const { toast } = useToast();
  const currentUserId = "user-1";

  const { data: group, isLoading, error } = useQuery<IndustryGroup>({
    queryKey: ["/api/groups", slug],
    enabled: !!slug,
  });

  const { data: membershipStatus } = useQuery<GroupMembershipStatus>({
    queryKey: ["/api/groups", slug, "membership"],
    enabled: !!slug,
  });

  const { data: groupPosts } = useQuery<(Post & { author: User })[]>({
    queryKey: ["/api/groups", slug, "posts"],
    enabled: !!slug,
  });

  const isMember = membershipStatus?.isMember ?? false;

  const joinMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/groups/${slug}/join`, { userId: currentUserId });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups", slug] });
      queryClient.invalidateQueries({ queryKey: ["/api/groups", slug, "membership"] });
      queryClient.invalidateQueries({ queryKey: ["/api/group-memberships"] });
      if (data.status === "pending") {
        toast({
          title: "Application Submitted",
          description: "Your application to join this verified group is pending approval.",
        });
      } else {
        toast({
          title: "Joined Group",
          description: `You are now a member of ${group?.name}`,
        });
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to join group. Please try again.",
        variant: "destructive",
      });
    },
  });

  const leaveMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/groups/${slug}/leave`, { userId: currentUserId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups", slug] });
      queryClient.invalidateQueries({ queryKey: ["/api/groups", slug, "membership"] });
      queryClient.invalidateQueries({ queryKey: ["/api/group-memberships"] });
      toast({
        title: "Left Group",
        description: `You have left ${group?.name}`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to leave group. Please try again.",
        variant: "destructive",
      });
    },
  });

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col gap-2 mb-6">
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-48 w-full rounded-lg mb-6" />
        <Skeleton className="h-96 w-full rounded-lg" />
      </div>
    );
  }

  if (error || !group) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col gap-2 mb-6">
          <Breadcrumb data-testid="breadcrumb-navigation">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/" className="flex items-center gap-1">
                    <Home className="h-3.5 w-3.5" />
                    <span>Home</span>
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/groups">Groups</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Not Found</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <h2 className="text-xl font-semibold mb-2">Group not found</h2>
            <p className="text-muted-foreground mb-4">
              The industry group you're looking for doesn't exist.
            </p>
            <Link href="/groups">
              <Button data-testid="button-browse-groups">Browse Groups</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const IconComponent = iconMap[group.icon] || Users;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-col gap-2 mb-6" data-testid="breadcrumb-navigation">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/" className="flex items-center gap-1">
                  <Home className="h-3.5 w-3.5" />
                  <span>Home</span>
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/groups">Groups</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{group.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <Link href="/groups">
          <Button variant="ghost" className="gap-2 -ml-2" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
            Back to Groups
          </Button>
        </Link>
      </div>

      <Card className="mb-6" data-testid={`group-header-${group.slug}`}>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-primary/10">
              <IconComponent className="h-10 w-10 text-primary" />
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <h1 className="text-2xl font-heading font-bold" data-testid="text-group-name">
                  {group.name}
                </h1>
                {group.isVerified && (
                  <Badge variant="secondary" className="gap-1">
                    <Shield className="h-3 w-3" />
                    Verified
                  </Badge>
                )}
              </div>
              
              <p className="text-muted-foreground mb-4" data-testid="text-group-description">
                {group.description}
              </p>

              <div className="flex flex-wrap items-center gap-4 mb-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Users className="h-4 w-4" />
                  <span className="font-semibold text-foreground">{group.memberCount.toLocaleString()}</span>
                  <span>members</span>
                </div>
                <Badge variant="outline">{group.category}</Badge>
              </div>

              {group.isVerified && group.requirements && (
                <div className="p-3 rounded-lg bg-muted/50 mb-4">
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Requirements:</span> {group.requirements}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {isMember ? (
                  <Button 
                    variant="secondary" 
                    className="gap-2"
                    onClick={() => leaveMutation.mutate()}
                    disabled={leaveMutation.isPending}
                    data-testid="button-leave-group"
                  >
                    <UserMinus className="h-4 w-4" />
                    Leave Group
                  </Button>
                ) : (
                  <Button 
                    className="gap-2"
                    onClick={() => joinMutation.mutate()}
                    disabled={joinMutation.isPending}
                    data-testid="button-join-group"
                  >
                    <UserPlus className="h-4 w-4" />
                    {group.isVerified ? "Apply to Join" : "Join Group"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="feed" className="space-y-4">
        <TabsList>
          <TabsTrigger value="feed" data-testid="tab-feed">
            <FileText className="h-4 w-4 mr-1.5" />
            Feed
          </TabsTrigger>
          <TabsTrigger value="members" data-testid="tab-members">
            <Users className="h-4 w-4 mr-1.5" />
            Members
          </TabsTrigger>
          <TabsTrigger value="events" data-testid="tab-events">
            <Calendar className="h-4 w-4 mr-1.5" />
            Events
          </TabsTrigger>
        </TabsList>

        <TabsContent value="feed" className="space-y-4">
          {group.recentActivity && (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="py-3">
                <p className="text-sm">
                  <span className="font-medium">Latest:</span> {group.recentActivity}
                </p>
              </CardContent>
            </Card>
          )}
          
          {groupPosts && groupPosts.length > 0 ? (
            groupPosts.map((post) => (
              <Link key={post.id} href={`/posts/${post.id}`}>
                <Card className="hover-elevate cursor-pointer" data-testid={`post-${post.id}`}>
                  <CardContent className="pt-4">
                    <div className="flex items-start gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={post.author.avatar || undefined} />
                        <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                          {post.author.displayName.split(" ").map(n => n[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">{post.author.displayName}</span>
                          <span className="text-xs text-muted-foreground">{formatTimeAgo(post.createdAt)}</span>
                        </div>
                        {post.title && (
                          <h3 className="font-semibold mb-1">{post.title}</h3>
                        )}
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {post.content}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))
          ) : (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <FileText className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p>No posts in this group yet</p>
                {isMember && (
                  <p className="text-sm mt-2">Be the first to share something!</p>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="members">
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Users className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p>{group.memberCount.toLocaleString()} members in this group</p>
              <p className="text-sm mt-2">Member directory coming soon</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="events">
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Calendar className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p>No upcoming events</p>
              <p className="text-sm mt-2">Events calendar coming soon</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
