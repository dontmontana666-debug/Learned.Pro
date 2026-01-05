import { Link, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, MessageSquare, UserPlus, UserCheck, Calendar, MapPin } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { format } from "date-fns";
import type { User } from "@shared/schema";

interface MemberCardProps {
  member: User;
  classesCount?: number;
  postsCount?: number;
  isConnected?: boolean;
  level?: number;
  isOnline?: boolean;
}

export function MemberCard({ member, classesCount = 0, postsCount = 0, isConnected = false, level = 1, isOnline = false }: MemberCardProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const isMobile = useIsMobile();
  const currentUserId = "user-1";

  const followMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/members/${member.id}/follow`, { userId: currentUserId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/connections"] });
      toast({
        title: "Connected",
        description: `You are now following ${member.displayName}`,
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
      const response = await apiRequest("POST", `/api/members/${member.id}/unfollow`, { userId: currentUserId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/connections"] });
      toast({
        title: "Disconnected",
        description: `You unfollowed ${member.displayName}`,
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

  const handleConnectionToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (member.id === currentUserId) return;
    
    if (isConnected) {
      unfollowMutation.mutate();
    } else {
      followMutation.mutate();
    }
  };

  const isLoading = followMutation.isPending || unfollowMutation.isPending;
  const isCurrentUser = member.id === currentUserId;

  const handleMessageClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setLocation(`/messages/${member.id}`);
  };

  const formatJoinDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM d, yyyy");
    } catch {
      return "Recently";
    }
  };

  const getLevelColor = (lvl: number) => {
    if (lvl >= 7) return "bg-yellow-500";
    if (lvl >= 5) return "bg-purple-500";
    if (lvl >= 3) return "bg-blue-500";
    return "bg-primary";
  };

  if (isMobile) {
    return (
      <div 
        className="flex items-start gap-3 p-4 border-b border-border hover-elevate cursor-pointer"
        onClick={() => setLocation(`/members/${member.id}`)}
        data-testid={`member-card-${member.id}`}
      >
        <div className="relative shrink-0">
          <Avatar className="h-12 w-12">
            <AvatarImage src={member.profileImageUrl || undefined} />
            <AvatarFallback className="bg-primary text-primary-foreground text-lg font-bold">
              {(member.displayName || "U").split(" ").map(n => n[0]).join("")}
            </AvatarFallback>
          </Avatar>
          <div className={`absolute -bottom-1 -right-1 w-5 h-5 ${getLevelColor(level)} rounded-full flex items-center justify-center text-white text-xs font-bold`}>
            {level}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <h3 className="font-semibold text-sm truncate" data-testid="text-member-name">
              {member.displayName}
            </h3>
            {member.role && member.role !== "member" && (
              <Badge variant="secondary" className="text-xs py-0">
                {member.role}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mb-1">@{member.username}</p>

          {member.bio && (
            <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
              {member.bio}
            </p>
          )}

          <div className="flex flex-col gap-1 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <div className={`w-2 h-2 rounded-full ${isOnline ? "bg-green-500" : "bg-muted-foreground/30"}`} />
              <span>{isOnline ? "Online now" : "Offline"}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3 w-3" />
              <span>Joined {formatJoinDate(member.createdAt ? member.createdAt.toString() : new Date().toISOString())}</span>
            </div>
            {member.location && (
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3 w-3" />
                <span>{member.location}</span>
              </div>
            )}
          </div>
        </div>

        {!isCurrentUser && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleMessageClick}
            data-testid="button-message"
          >
            <MessageSquare className="h-5 w-5 text-muted-foreground" />
          </Button>
        )}
      </div>
    );
  }

  return (
    <Card className="hover-elevate overflow-visible animate-fade-in" data-testid={`member-card-${member.id}`}>
      <CardContent className="p-5 text-center">
        <Link href={`/members/${member.id}`}>
          <div className="cursor-pointer">
            <div className="relative inline-block mb-3">
              <Avatar className="h-20 w-20">
                <AvatarImage src={member.profileImageUrl || undefined} />
                <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">
                  {(member.displayName || "U").split(" ").map(n => n[0]).join("")}
                </AvatarFallback>
              </Avatar>
              <div className={`absolute -bottom-1 -right-1 w-6 h-6 ${getLevelColor(level)} rounded-full flex items-center justify-center text-white text-xs font-bold border-2 border-background`}>
                {level}
              </div>
            </div>

            <h3 className="font-semibold text-base mb-0.5" data-testid="text-member-name">{member.displayName}</h3>
            <p className="text-sm text-muted-foreground mb-2">@{member.username}</p>

            {member.role && member.role !== "member" && (
              <Badge 
                variant="secondary" 
                className="mb-3"
              >
                {member.role}
              </Badge>
            )}

            {member.bio && (
              <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                {member.bio}
              </p>
            )}

            <div className="flex items-center justify-center gap-6 mb-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" />
                <span>{classesCount} classes</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4" />
                <span>{postsCount} posts</span>
              </div>
            </div>
          </div>
        </Link>

        {!isCurrentUser && (
          <div className="flex gap-2">
            <Button 
              variant={isConnected ? "secondary" : "default"} 
              className="flex-1 gap-2"
              onClick={handleConnectionToggle}
              disabled={isLoading}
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
              size="icon"
              onClick={handleMessageClick}
              data-testid="button-message"
            >
              <MessageSquare className="h-4 w-4" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
