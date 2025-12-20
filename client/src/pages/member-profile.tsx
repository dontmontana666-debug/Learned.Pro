import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link, useLocation } from "wouter";
import { useCommunity } from "@/contexts/community-context";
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
import { ArrowLeft, BookOpen, MessageSquare, UserPlus, UserCheck, Mail, Calendar, Home, Edit, Settings, User as UserIcon, Trophy, Activity, Info, Link as LinkIcon, Circle } from "lucide-react";
import { SiInstagram } from "react-icons/si";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { format, subDays, eachDayOfInterval, isSameDay } from "date-fns";
import { useIsMobile } from "@/hooks/use-mobile";
import type { User, Post, Class, ActivityLog, MemberPoints, MemberLevel, Community, Membership } from "@shared/schema";

interface MemberWithDetails extends User {
  postsCount: number;
  classesCount: number;
  followersCount: number;
  followingCount: number;
  recentPosts: Post[];
  createdClasses: Class[];
}

interface ConnectionStatus {
  [memberId: string]: boolean;
}

export default function MemberProfile() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { selectedCommunity } = useCommunity();
  const currentUserId = "user-1";
  const communityId = selectedCommunity?.id || "community-1";
  const isMobile = useIsMobile();

  const { data: member, isLoading, error } = useQuery<MemberWithDetails>({
    queryKey: ["/api/members", id],
    enabled: !!id,
  });

  const { data: connections } = useQuery<ConnectionStatus>({
    queryKey: ["/api/connections"],
  });

  const { data: activityLogs = [] } = useQuery<ActivityLog[]>({
    queryKey: ["/api/users", id, "activity"],
    queryFn: async () => {
      const res = await fetch(`/api/users/${id}/activity`);
      return res.json();
    },
    enabled: !!id,
  });

  const { data: memberPoints } = useQuery<MemberPoints>({
    queryKey: ["/api/communities", communityId, "members", id, "points"],
    queryFn: async () => {
      const res = await fetch(`/api/communities/${communityId}/members/${id}/points`);
      return res.json();
    },
    enabled: !!id && !!communityId,
  });

  const { data: levels = [] } = useQuery<MemberLevel[]>({
    queryKey: ["/api/communities", communityId, "levels"],
    queryFn: async () => {
      const res = await fetch(`/api/communities/${communityId}/levels`);
      return res.json();
    },
    enabled: !!communityId,
  });

  const { data: userMemberships = [] } = useQuery<(Membership & { community: Community })[]>({
    queryKey: ["/api/users", id, "memberships"],
    queryFn: async () => {
      const res = await fetch(`/api/users/${id}/memberships`);
      return res.json();
    },
    enabled: !!id,
  });

  const { data: ownedCommunities = [] } = useQuery<Community[]>({
    queryKey: ["/api/users", id, "owned-communities"],
    queryFn: async () => {
      const res = await fetch(`/api/users/${id}/owned-communities`);
      return res.json();
    },
    enabled: !!id,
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

  const currentLevel = levels.find(l => l.level === (memberPoints?.level || 1));
  const nextLevel = levels.find(l => l.level === (memberPoints?.level || 1) + 1);
  const pointsToNextLevel = nextLevel ? nextLevel.pointsRequired - (memberPoints?.points || 0) : 0;
  const progressToNextLevel = nextLevel && memberPoints 
    ? Math.min(100, (((memberPoints.points || 0) - (currentLevel?.pointsRequired || 0)) / (nextLevel.pointsRequired - (currentLevel?.pointsRequired || 0))) * 100)
    : 100;

  const last90Days = eachDayOfInterval({
    start: subDays(new Date(), 89),
    end: new Date(),
  });

  const getActivityForDay = (day: Date) => {
    return activityLogs.filter(log => isSameDay(new Date(log.activityDate), day)).length;
  };

  const getActivityColor = (count: number) => {
    if (count === 0) return "bg-muted";
    if (count === 1) return "bg-primary/30";
    if (count === 2) return "bg-primary/50";
    if (count <= 4) return "bg-primary/70";
    return "bg-primary";
  };

  const handleMessageClick = () => {
    if (id) {
      setLocation(`/messages/${id}`);
    }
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

  const formatJoinDate = (dateString?: string) => {
    if (!dateString) return "Member";
    const date = new Date(dateString);
    return `Joined ${format(date, "MMM yyyy")}`;
  };

  if (isLoading) {
    if (isMobile) {
      return (
        <div className="px-4 py-6">
          <div className="flex flex-col items-center">
            <Skeleton className="h-24 w-24 rounded-full mb-4" />
            <Skeleton className="h-5 w-32 mb-2" />
            <Skeleton className="h-4 w-24 mb-2" />
            <Skeleton className="h-6 w-40 mb-2" />
            <Skeleton className="h-4 w-28 mb-4" />
            <Skeleton className="h-16 w-full mb-4" />
            <div className="flex gap-2 w-full">
              <Skeleton className="h-10 flex-1" />
              <Skeleton className="h-10 flex-1" />
            </div>
          </div>
        </div>
      );
    }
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

  if (isMobile) {
    return (
      <div className="px-4 py-6" data-testid="mobile-member-profile">
        {isCurrentUser && (
          <div className="flex items-center gap-2 mb-4 p-3 rounded-lg bg-primary/10 text-primary border border-primary/20" data-testid="own-profile-indicator-mobile">
            <UserIcon className="h-4 w-4" />
            <span className="text-sm font-medium">This is your profile</span>
          </div>
        )}

        <div className="flex flex-col items-center text-center" data-testid="mobile-header-section">
          <div className="relative mb-3">
            <Avatar className="h-24 w-24" data-testid="mobile-avatar">
              <AvatarImage src={member.avatar || undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground text-3xl font-bold">
                {member.displayName.split(" ").map(n => n[0]).join("")}
              </AvatarFallback>
            </Avatar>
            <div 
              className="absolute -bottom-1 -right-1 bg-primary text-primary-foreground text-xs font-bold rounded-full h-7 w-7 flex items-center justify-center border-2 border-background"
              data-testid="mobile-level-badge"
            >
              {memberPoints?.level || 1}
            </div>
          </div>

          <p className="text-sm font-semibold text-primary mb-1" data-testid="mobile-level-text">
            Level {memberPoints?.level || 1} - {currentLevel?.name || "Action Taker"}
          </p>
          
          {nextLevel && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3" data-testid="mobile-points-to-level">
              <span>{pointsToNextLevel} points to level up</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="h-3.5 w-3.5 cursor-help" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">Earn points by contributing to the community</p>
                </TooltipContent>
              </Tooltip>
            </div>
          )}

          <h1 className="text-xl font-heading font-bold mb-1" data-testid="mobile-member-name">
            {member.displayName}
          </h1>
          
          <p className="text-sm text-muted-foreground mb-2" data-testid="mobile-username">
            @{member.username}
          </p>

          {member.bio && (
            <p className="text-sm text-muted-foreground mb-4 max-w-xs" data-testid="mobile-member-bio">
              {member.bio}
            </p>
          )}
        </div>

        <div className="flex gap-2 mb-6" data-testid="mobile-action-buttons">
          {isCurrentUser ? (
            <>
              <Link href="/settings" className="flex-1">
                <Button variant="outline" className="w-full gap-2" data-testid="mobile-button-edit-profile">
                  <Edit className="h-4 w-4" />
                  EDIT PROFILE
                </Button>
              </Link>
              <Link href="/settings" className="flex-1">
                <Button variant="outline" className="w-full gap-2" data-testid="mobile-button-settings">
                  <Settings className="h-4 w-4" />
                  SETTINGS
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Button 
                variant="outline"
                className="flex-1 gap-2" 
                onClick={handleConnectionToggle}
                disabled={isConnectionLoading}
                data-testid="mobile-button-follow"
              >
                {isConnected ? (
                  <>
                    <UserCheck className="h-4 w-4" />
                    FOLLOWING
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    FOLLOW
                  </>
                )}
              </Button>
              <Button 
                variant="outline" 
                className="flex-1 gap-2" 
                onClick={handleMessageClick}
                data-testid="mobile-button-chat"
              >
                <MessageSquare className="h-4 w-4" />
                CHAT
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground mb-6" data-testid="mobile-status-section">
          <div className="flex items-center gap-1.5" data-testid="mobile-online-status">
            <Circle className="h-2.5 w-2.5 fill-green-500 text-green-500" />
            <span>Online</span>
          </div>
          <div className="flex items-center gap-1.5" data-testid="mobile-join-date">
            <Calendar className="h-4 w-4" />
            <span>{formatJoinDate(member.createdAt || undefined)}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6 text-center" data-testid="mobile-stats-grid">
          <div data-testid="mobile-stat-contributions">
            <p className="text-lg font-bold text-foreground">{memberPoints?.contributions || 0}</p>
            <p className="text-xs text-muted-foreground">Contributions</p>
          </div>
          <div data-testid="mobile-stat-followers">
            <p className="text-lg font-bold text-foreground">{member.followersCount || 0}</p>
            <p className="text-xs text-muted-foreground">Followers</p>
          </div>
          <div data-testid="mobile-stat-following">
            <p className="text-lg font-bold text-foreground">{member.followingCount || 0}</p>
            <p className="text-xs text-muted-foreground">Following</p>
          </div>
        </div>

        {(member.websiteUrl || member.instagramUrl) && (
          <div className="flex items-center justify-center gap-4 mb-6" data-testid="mobile-social-links">
            {member.websiteUrl && (
              <a 
                href={member.websiteUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 rounded-full bg-muted"
                data-testid="mobile-link-website"
              >
                <LinkIcon className="h-5 w-5 text-muted-foreground" />
              </a>
            )}
            {member.instagramUrl && (
              <a 
                href={member.instagramUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 rounded-full bg-muted"
                data-testid="mobile-link-instagram"
              >
                <SiInstagram className="h-5 w-5 text-muted-foreground" />
              </a>
            )}
          </div>
        )}

        <div className="mb-6" data-testid="mobile-activity-section">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold">Activity</h2>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="text-xs text-muted-foreground flex items-center gap-1" data-testid="mobile-activity-tooltip">
                  What is this?
                  <Info className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p className="text-xs">This heatmap shows daily contribution activity. Darker squares mean more contributions that day.</p>
              </TooltipContent>
            </Tooltip>
          </div>
          
          <div className="flex flex-wrap gap-1" data-testid="mobile-contribution-heatmap">
            {last90Days.map((day, idx) => {
              const count = getActivityForDay(day);
              const isUpright = idx % 2 === 0;
              return (
                <Tooltip key={idx}>
                  <TooltipTrigger asChild>
                    <div
                      className={`w-4 h-4 ${getActivityColor(count)} cursor-default`}
                      style={isUpright 
                        ? { clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }
                        : { clipPath: "polygon(0% 0%, 100% 0%, 50% 100%)" }
                      }
                      data-testid={`mobile-activity-day-${idx}`}
                    />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">
                      {format(day, "MMM d, yyyy")}: {count} contribution{count !== 1 ? "s" : ""}
                    </p>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
          
          <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground" data-testid="mobile-activity-legend">
            <span>Less</span>
            <div className="flex gap-1">
              <div className="w-4 h-4 bg-muted" style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
              <div className="w-4 h-4 bg-primary/30" style={{ clipPath: "polygon(0% 0%, 100% 0%, 50% 100%)" }} />
              <div className="w-4 h-4 bg-primary/50" style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
              <div className="w-4 h-4 bg-primary/70" style={{ clipPath: "polygon(0% 0%, 100% 0%, 50% 100%)" }} />
              <div className="w-4 h-4 bg-primary" style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
            </div>
            <span>More</span>
          </div>
        </div>

        {activityLogs.length > 0 && (
          <div className="mb-6" data-testid="mobile-recent-activity">
            <h2 className="text-base font-semibold mb-3">Recent Activity</h2>
            <div className="space-y-3">
              {activityLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="flex items-center gap-3 text-sm" data-testid={`mobile-activity-item-${log.id}`}>
                  <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                  <span className="flex-1">
                    {log.activityType === "post_created" && "Created a post"}
                    {log.activityType === "comment_added" && "Added a comment"}
                    {log.activityType === "course_completed" && "Completed a class"}
                    {log.activityType === "like_given" && "Liked a post"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    +{log.points || 0} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {ownedCommunities.length > 0 && (
          <div className="mb-6" data-testid="mobile-owned-communities">
            <h2 className="text-base font-semibold mb-3">Owned by {member.displayName.split(" ")[0]}</h2>
            <div className="space-y-4">
              {ownedCommunities.map((community) => (
                <div key={community.id} className="border-b border-border pb-4 last:border-b-0" data-testid={`owned-community-${community.id}`}>
                  <div className="flex items-start gap-3 mb-2">
                    <Avatar className="h-10 w-10 rounded-md">
                      {community.icon ? (
                        <AvatarImage src={community.icon} className="rounded-md" />
                      ) : (
                        <AvatarFallback className="rounded-md bg-primary text-primary-foreground font-bold">
                          {community.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-sm">{community.name}</h3>
                      <p className="text-xs text-muted-foreground">
                        {(community.memberCount || 0).toLocaleString()} members
                        {community.accessType === "paid" && community.monthlyPrice
                          ? ` - Rs.${community.monthlyPrice}/m`
                          : " - Free"}
                      </p>
                    </div>
                  </div>
                  {community.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{community.description}</p>
                  )}
                  <Link href={`/community/${community.id}`}>
                    <Button variant="outline" className="w-full" data-testid={`button-view-community-${community.id}`}>
                      VIEW
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {userMemberships.length > 0 && (
          <div className="mb-6" data-testid="mobile-memberships">
            <h2 className="text-base font-semibold mb-3">
              Memberships ({userMemberships.filter(m => 
                selectedCommunity && m.communityId === selectedCommunity.id
              ).length > 0 ? `${userMemberships.filter(m => 
                selectedCommunity && m.communityId === selectedCommunity.id
              ).length} in common` : userMemberships.length})
            </h2>
            <div className="space-y-3">
              {userMemberships.map((membership) => (
                <Link key={membership.id} href={`/community/${membership.communityId}`}>
                  <div className="flex items-center gap-3 hover-elevate cursor-pointer p-2 -mx-2 rounded-md" data-testid={`membership-${membership.id}`}>
                    <Avatar className="h-9 w-9 rounded-md">
                      {membership.community?.icon ? (
                        <AvatarImage src={membership.community.icon} className="rounded-md" />
                      ) : (
                        <AvatarFallback className="rounded-md bg-primary text-primary-foreground text-xs font-bold">
                          {membership.community?.name?.substring(0, 2).toUpperCase() || "?"}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-sm truncate">{membership.community?.name || "Unknown"}</h3>
                      <p className="text-xs text-muted-foreground">
                        {((membership.community?.memberCount) || 0).toLocaleString()} members
                        {membership.community?.accessType === "paid" && membership.community?.monthlyPrice
                          ? ` - Rs.${membership.community.monthlyPrice}/m`
                          : " - Free"}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="mb-6 border-t border-border pt-4" data-testid="mobile-community-contributions">
          <p className="text-sm text-muted-foreground mb-2">
            {activityLogs.filter(log => log.communityId === communityId).length} contributions to {selectedCommunity?.name || "this community"}
          </p>
          {activityLogs.filter(log => log.communityId === communityId).length === 0 && (
            <p className="text-sm text-muted-foreground">
              {member.displayName} hasn't contributed to {selectedCommunity?.name || "this community"} yet.
            </p>
          )}
        </div>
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
                  <span>{member.classesCount} classes</span>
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

      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-primary" />
              <span className="font-semibold">Level {memberPoints?.level || 1}</span>
              <Badge variant="outline">{currentLevel?.name || "Action Taker"}</Badge>
            </div>
            <span className="text-sm text-muted-foreground">
              {memberPoints?.points || 0} points total
            </span>
          </div>
          {nextLevel && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Progress to Level {nextLevel.level}</span>
                <span className="text-muted-foreground">{Math.round(progressToNextLevel)}%</span>
              </div>
              <Progress value={progressToNextLevel} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {nextLevel.pointsRequired - (memberPoints?.points || 0)} more points to reach {nextLevel.name}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="activity" className="space-y-4">
        <TabsList>
          <TabsTrigger value="activity" data-testid="tab-activity">
            <Activity className="h-4 w-4 mr-1" /> Activity
          </TabsTrigger>
          <TabsTrigger value="posts" data-testid="tab-posts">
            Posts ({member.postsCount})
          </TabsTrigger>
          <TabsTrigger value="classes" data-testid="tab-classes">
            Classes ({member.classesCount})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="activity" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Contribution Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1">
                {last90Days.map((day, idx) => {
                  const count = getActivityForDay(day);
                  const isUpright = idx % 2 === 0;
                  return (
                    <Tooltip key={idx}>
                      <TooltipTrigger asChild>
                        <div
                          className={`w-4 h-4 ${getActivityColor(count)} cursor-default`}
                          style={isUpright 
                            ? { clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }
                            : { clipPath: "polygon(0% 0%, 100% 0%, 50% 100%)" }
                          }
                          data-testid={`activity-day-${idx}`}
                        />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="text-xs">
                          {format(day, "MMM d, yyyy")}: {count} contribution{count !== 1 ? "s" : ""}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
                <span>Less</span>
                <div className="flex gap-1">
                  <div className="w-4 h-4 bg-muted" style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
                  <div className="w-4 h-4 bg-primary/30" style={{ clipPath: "polygon(0% 0%, 100% 0%, 50% 100%)" }} />
                  <div className="w-4 h-4 bg-primary/50" style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
                  <div className="w-4 h-4 bg-primary/70" style={{ clipPath: "polygon(0% 0%, 100% 0%, 50% 100%)" }} />
                  <div className="w-4 h-4 bg-primary" style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }} />
                </div>
                <span>More</span>
              </div>
            </CardContent>
          </Card>

          {activityLogs.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {activityLogs.slice(0, 10).map((log) => (
                  <div key={log.id} className="flex items-center gap-3 text-sm">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    <span className="flex-1">
                      {log.activityType === "post_created" && "Created a post"}
                      {log.activityType === "comment_added" && "Added a comment"}
                      {log.activityType === "course_completed" && "Completed a class"}
                      {log.activityType === "like_given" && "Liked a post"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      +{log.points || 0} pts
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatTimeAgo(log.activityDate)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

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

        <TabsContent value="classes" className="space-y-4">
          {member.createdClasses && member.createdClasses.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {member.createdClasses.map((classItem) => (
                <Link key={classItem.id} href={`/classes/${classItem.id}`}>
                  <Card className="hover-elevate cursor-pointer h-full" data-testid={`class-item-${classItem.id}`}>
                    <div className="relative aspect-video overflow-hidden rounded-t-lg bg-muted">
                      {classItem.thumbnail ? (
                        <img
                          src={classItem.thumbnail}
                          alt={classItem.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
                          <BookOpen className="h-10 w-10 text-muted-foreground/50" />
                        </div>
                      )}
                      {classItem.isFree ? (
                        <Badge className="absolute top-2 right-2 bg-brand-teal text-white border-0">
                          Free
                        </Badge>
                      ) : (
                        <Badge className="absolute top-2 right-2 bg-accent text-accent-foreground border-0">
                          Rs. {classItem.price?.toLocaleString()}
                        </Badge>
                      )}
                    </div>
                    <CardContent className="pt-4">
                      {classItem.category && (
                        <Badge variant="outline" className="mb-2 text-xs">
                          {classItem.category}
                        </Badge>
                      )}
                      <h3 className="font-semibold line-clamp-2 mb-2">{classItem.title}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {classItem.description}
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
                <p>No classes created yet</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
