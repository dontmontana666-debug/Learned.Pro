import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { ArrowLeft, BookOpen, MessageSquare, UserPlus, UserCheck, Mail, Calendar, Home, Edit, Settings, User as UserIcon } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { User, Post, Course } from "@shared/schema";

interface MemberWithDetails extends User {
  postsCount: number;
  coursesCount: number;
  followersCount: number;
  followingCount: number;
  recentPosts: Post[];
  createdCourses: Course[];
}

interface ConnectionStatus {
  [memberId: string]: boolean;
}

export default function MemberProfile() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const currentUserId = "user-1";

  const { data: member, isLoading, error } = useQuery<MemberWithDetails>({
    queryKey: ["/api/members", id],
    enabled: !!id,
  });

  const { data: connections } = useQuery<ConnectionStatus>({
    queryKey: ["/api/connections"],
  });

  const isConnected = id ? connections?.[id] ?? false : false;
  const isCurrentUser = id === currentUserId;

  const followMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/members/${id}/follow`, { userId: currentUserId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/connections"] });
      queryClient.invalidateQueries({ queryKey: ["/api/members", id] });
      toast({
        title: "Connected",
        description: `You are now following ${member?.displayName}`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to connect. Please try again.",
        variant: "destructive",
      });
    },
  });

  const unfollowMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/members/${id}/unfollow`, { userId: currentUserId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/connections"] });
      queryClient.invalidateQueries({ queryKey: ["/api/members", id] });
      toast({
        title: "Disconnected",
        description: `You unfollowed ${member?.displayName}`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to disconnect. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleConnectionToggle = () => {
    if (isConnected) {
      unfollowMutation.mutate();
    } else {
      followMutation.mutate();
    }
  };

  const isConnectionLoading = followMutation.isPending || unfollowMutation.isPending;

  const handleMessageClick = () => {
    toast({
      title: "Message",
      description: `Messaging ${member?.displayName} - feature coming soon!`,
    });
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Skeleton className="h-9 w-32" />
        </div>
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              <Skeleton className="h-24 w-24 rounded-full" />
              <div className="flex-1 space-y-3 text-center sm:text-left">
                <Skeleton className="h-7 w-48 mx-auto sm:mx-0" />
                <Skeleton className="h-5 w-32 mx-auto sm:mx-0" />
                <Skeleton className="h-16 w-full" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !member) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/members">
            <Button variant="ghost" className="gap-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              Back to Members
            </Button>
          </Link>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <h2 className="text-xl font-semibold mb-2">Member not found</h2>
            <p className="text-muted-foreground mb-4">
              The member you're looking for doesn't exist or has left the community.
            </p>
            <Link href="/members">
              <Button data-testid="button-go-members">Browse Members</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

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
                <Link href="/members">Members</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{isCurrentUser ? "My Profile" : member.displayName}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <Link href="/members">
          <Button variant="ghost" className="gap-2" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
            Back to Members
          </Button>
        </Link>
      </div>

      {isCurrentUser && (
        <div className="flex items-center gap-2 mb-4 p-3 rounded-lg bg-primary/10 text-primary border border-primary/20" data-testid="own-profile-indicator">
          <UserIcon className="h-4 w-4" />
          <span className="text-sm font-medium">This is your profile. Others see it like this.</span>
        </div>
      )}

      <Card className="mb-6" data-testid={`member-profile-${member.id}`}>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={member.avatar || undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground text-3xl font-bold">
                {member.displayName.split(" ").map(n => n[0]).join("")}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                <h1 className="text-2xl font-heading font-bold" data-testid="text-member-name">
                  {member.displayName}
                </h1>
                {member.role && member.role !== "member" && (
                  <Badge variant="secondary">
                    {member.role}
                  </Badge>
                )}
              </div>

              <p className="text-muted-foreground mb-3">@{member.username}</p>

              {member.bio && (
                <p className="text-muted-foreground mb-4" data-testid="text-member-bio">
                  {member.bio}
                </p>
              )}

              <div className="flex items-center justify-center sm:justify-start gap-6 mb-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-foreground" data-testid="text-followers-count">{member.followersCount || 0}</span>
                  <span>Followers</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-foreground" data-testid="text-following-count">{member.followingCount || 0}</span>
                  <span>Following</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4" />
                  <span>{member.coursesCount} courses</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MessageSquare className="h-4 w-4" />
                  <span>{member.postsCount} posts</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                {isCurrentUser ? (
                  <>
                    <Link href="/settings">
                      <Button className="gap-2" data-testid="button-edit-profile">
                        <Edit className="h-4 w-4" />
                        Edit Profile
                      </Button>
                    </Link>
                    <Link href="/settings">
                      <Button variant="outline" className="gap-2" data-testid="button-settings">
                        <Settings className="h-4 w-4" />
                        Settings
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Button 
                      variant={isConnected ? "secondary" : "default"}
                      className="gap-2" 
                      onClick={handleConnectionToggle}
                      disabled={isConnectionLoading}
                      data-testid="button-connect"
                    >
                      {isConnected ? (
                        <>
                          <UserCheck className="h-4 w-4" />
                          Following
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-4 w-4" />
                          Connect
                        </>
                      )}
                    </Button>
                    <Button 
                      variant="outline" 
                      className="gap-2" 
                      onClick={handleMessageClick}
                      data-testid="button-message"
                    >
                      <Mail className="h-4 w-4" />
                      Message
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="posts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="posts" data-testid="tab-posts">
            Posts ({member.postsCount})
          </TabsTrigger>
          <TabsTrigger value="courses" data-testid="tab-courses">
            Courses ({member.coursesCount})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="posts" className="space-y-4">
          {member.recentPosts && member.recentPosts.length > 0 ? (
            member.recentPosts.map((post) => (
              <Link key={post.id} href={`/posts/${post.id}`}>
                <Card className="hover-elevate cursor-pointer" data-testid={`post-item-${post.id}`}>
                  <CardContent className="pt-4">
                    {post.title && (
                      <h3 className="font-semibold mb-2">{post.title}</h3>
                    )}
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                      {post.content}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatTimeAgo(post.createdAt)}
                      </span>
                      <span>{post.likesCount || 0} likes</span>
                      <span>{post.commentsCount || 0} comments</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))
          ) : (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p>No posts yet</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="courses" className="space-y-4">
          {member.createdCourses && member.createdCourses.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {member.createdCourses.map((course) => (
                <Link key={course.id} href={`/courses/${course.id}`}>
                  <Card className="hover-elevate cursor-pointer h-full" data-testid={`course-item-${course.id}`}>
                    <div className="relative aspect-video overflow-hidden rounded-t-lg bg-muted">
                      {course.thumbnail ? (
                        <img
                          src={course.thumbnail}
                          alt={course.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
                          <BookOpen className="h-10 w-10 text-muted-foreground/50" />
                        </div>
                      )}
                      {course.isFree ? (
                        <Badge className="absolute top-2 right-2 bg-brand-teal text-white border-0">
                          Free
                        </Badge>
                      ) : (
                        <Badge className="absolute top-2 right-2 bg-accent text-accent-foreground border-0">
                          Rs. {course.price?.toLocaleString()}
                        </Badge>
                      )}
                    </div>
                    <CardContent className="pt-4">
                      {course.category && (
                        <Badge variant="outline" className="mb-2 text-xs">
                          {course.category}
                        </Badge>
                      )}
                      <h3 className="font-semibold line-clamp-2 mb-2">{course.title}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {course.description}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <BookOpen className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p>No courses created yet</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
