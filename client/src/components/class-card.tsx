import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Users, BookOpen, Check, Loader2, Lock, Globe, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { JoinCommunityModal } from "@/components/join-community-modal";
import type { Class, User, Membership, Community, MemberPoints } from "@shared/schema";

interface ClassCardProps {
  classData: Class;
  creator: User;
  progress?: number;
  isEnrolled?: boolean;
  isCommunityMember?: boolean;
  userLevel?: number;
}

interface EnrollResponse {
  enrolled: boolean;
  enrolledCount: number;
}

interface AccessRequestResponse {
  success: boolean;
  request?: { id: string; status: string };
}

const CURRENT_USER_ID = "user-1";

export function ClassCard({ classData, creator, progress, isEnrolled = false, isCommunityMember, userLevel = 1 }: ClassCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [accessRequestPending, setAccessRequestPending] = useState(false);
  
  const [optimisticEnrolled, setOptimisticEnrolled] = useState(isEnrolled);
  const [optimisticCount, setOptimisticCount] = useState(classData.enrolledCount || 0);

  const { data: memberships } = useQuery<Membership[]>({
    queryKey: ["/api/memberships"],
    enabled: isCommunityMember === undefined,
  });

  const { data: communities } = useQuery<Community[]>({
    queryKey: ["/api/communities"],
    enabled: isCommunityMember === undefined && !!classData.communityId,
  });

  const { data: memberPoints } = useQuery<MemberPoints>({
    queryKey: ["/api/communities", classData.communityId, "members", CURRENT_USER_ID, "points"],
    enabled: classData.accessType === "level_locked",
  });

  const classCommunity = communities?.find(c => c.id === classData.communityId);
  const hasMembership = isCommunityMember !== undefined 
    ? isCommunityMember 
    : memberships?.some(m => m.communityId === classData.communityId && m.userId === CURRENT_USER_ID) ?? false;

  const currentUserLevel = memberPoints?.level || userLevel;
  const isLevelLocked = classData.accessType === "level_locked" && currentUserLevel < (classData.requiredLevel || 0);
  const isPrivate = classData.accessType === "private";

  const enrollMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/classes/${classData.id}/enroll`, { userId: CURRENT_USER_ID });
      return response.json() as Promise<EnrollResponse>;
    },
    onMutate: async () => {
      setOptimisticEnrolled(true);
      setOptimisticCount((prev: number) => prev + 1);
      return { wasEnrolled: optimisticEnrolled, previousCount: optimisticCount };
    },
    onSuccess: (data) => {
      setOptimisticEnrolled(data.enrolled);
      setOptimisticCount(data.enrolledCount);
      toast({
        title: "Enrolled successfully",
        description: `You are now enrolled in "${classData.title}"`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/enrollments"] });
    },
    onError: (_, __, context) => {
      if (context) {
        setOptimisticEnrolled(context.wasEnrolled);
        setOptimisticCount(context.previousCount);
      }
      toast({
        title: "Error",
        description: "Failed to enroll. Please try again.",
        variant: "destructive",
      });
    },
  });

  const unenrollMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/classes/${classData.id}/unenroll`, { userId: CURRENT_USER_ID });
      return response.json() as Promise<EnrollResponse>;
    },
    onMutate: async () => {
      setOptimisticEnrolled(false);
      setOptimisticCount((prev: number) => Math.max(0, prev - 1));
      return { wasEnrolled: optimisticEnrolled, previousCount: optimisticCount };
    },
    onSuccess: (data) => {
      setOptimisticEnrolled(data.enrolled);
      setOptimisticCount(data.enrolledCount);
      toast({
        title: "Unenrolled",
        description: `You have left "${classData.title}"`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/enrollments"] });
    },
    onError: (_, __, context) => {
      if (context) {
        setOptimisticEnrolled(context.wasEnrolled);
        setOptimisticCount(context.previousCount);
      }
      toast({
        title: "Error",
        description: "Failed to unenroll. Please try again.",
        variant: "destructive",
      });
    },
  });

  const requestAccessMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/classes/${classData.id}/request-access`, { userId: CURRENT_USER_ID });
      return response.json() as Promise<AccessRequestResponse>;
    },
    onMutate: () => {
      setAccessRequestPending(true);
    },
    onSuccess: () => {
      toast({
        title: "Access Requested",
        description: "Your request has been sent to the class admin for approval.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/class-access-requests"] });
    },
    onError: () => {
      setAccessRequestPending(false);
      toast({
        title: "Error",
        description: "Failed to request access. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleEnrollClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (enrollMutation.isPending || unenrollMutation.isPending || requestAccessMutation.isPending) return;
    
    if (!hasMembership && classData.communityId) {
      setShowJoinModal(true);
      return;
    }

    if (isLevelLocked) {
      toast({
        title: "Level Required",
        description: `You need to reach Level ${classData.requiredLevel} to access this class. Keep engaging with the community to level up!`,
      });
      return;
    }

    if (isPrivate && !optimisticEnrolled) {
      requestAccessMutation.mutate();
      return;
    }
    
    if (optimisticEnrolled) {
      unenrollMutation.mutate();
    } else {
      enrollMutation.mutate();
    }
  };

  const isPending = enrollMutation.isPending || unenrollMutation.isPending || requestAccessMutation.isPending;
  const needsCommunityJoin = !hasMembership && classData.communityId;

  return (
    <Card className="hover-elevate overflow-visible group animate-fade-in" data-testid={`class-card-${classData.id}`}>
      <Link href={`/classes/${classData.id}`}>
        <div className="relative aspect-video overflow-hidden rounded-t-lg bg-muted cursor-pointer">
          {classData.thumbnail ? (
            <img
              src={classData.thumbnail}
              alt={classData.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
              <BookOpen className="h-12 w-12 text-muted-foreground/50" />
            </div>
          )}
          <div className="absolute top-3 right-3 flex flex-col gap-1 items-end">
            {classData.accessType === "open" && (
              <Badge className="bg-brand-teal text-white border-0 flex items-center gap-1">
                <Globe className="h-3 w-3" />
                Open
              </Badge>
            )}
            {classData.accessType === "private" && (
              <Badge className="bg-amber-500/90 dark:bg-amber-600/90 text-white border-0 flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" />
                Private
              </Badge>
            )}
            {classData.accessType === "level_locked" && (
              <Badge className="bg-purple-500/90 dark:bg-purple-600/90 text-white border-0 flex items-center gap-1">
                <Lock className="h-3 w-3" />
                Level {classData.requiredLevel}+
              </Badge>
            )}
          </div>
        </div>

        <CardContent className="pt-4 cursor-pointer">
          <div className="flex flex-wrap items-center gap-1 mb-2">
            {classData.category && (
              <Badge variant="outline" className="text-xs text-secondary border-secondary/30">
                {classData.category}
              </Badge>
            )}
            {classData.skillLevel && (
              <Badge variant="secondary" className="text-xs">
                {classData.skillLevel.charAt(0).toUpperCase() + classData.skillLevel.slice(1)}
              </Badge>
            )}
          </div>
          <h3 className="font-heading font-semibold text-base line-clamp-2 mb-2" data-testid="text-class-title">
            {classData.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
            {classData.description}
          </p>

          <div 
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); navigate(`/members/${creator.id}`); }}
            className="flex items-center gap-3 hover:underline cursor-pointer"
          >
            <Avatar className="h-7 w-7 hover-elevate">
              <AvatarImage src={creator.avatar || undefined} />
              <AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-semibold">
                {creator.displayName.split(" ").map(n => n[0]).join("")}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-muted-foreground truncate">{creator.displayName}</span>
          </div>

          {optimisticEnrolled && progress !== undefined && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium text-brand-teal">{progress}%</span>
              </div>
              <Progress value={progress} className="h-2 bg-muted [&>div]:bg-brand-teal" />
            </div>
          )}
        </CardContent>
      </Link>

      <CardFooter className="flex items-center justify-between gap-2 pt-0 border-t border-card-border">
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <BookOpen className="h-3.5 w-3.5" />
            {classData.modulesCount || 0} modules
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {optimisticCount}
          </span>
        </div>
        <Button 
          size="sm" 
          variant={needsCommunityJoin || isLevelLocked ? "outline" : accessRequestPending ? "secondary" : optimisticEnrolled ? "secondary" : "default"}
          onClick={handleEnrollClick}
          disabled={isPending || accessRequestPending}
          data-testid="button-enroll"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : needsCommunityJoin ? (
            <>
              <Lock className="h-4 w-4 mr-1" />
              Join Community
            </>
          ) : isLevelLocked ? (
            <>
              <Lock className="h-4 w-4 mr-1" />
              Level {classData.requiredLevel}
            </>
          ) : accessRequestPending ? (
            <>
              <Check className="h-4 w-4 mr-1" />
              Requested
            </>
          ) : optimisticEnrolled ? (
            <>
              <Check className="h-4 w-4 mr-1" />
              Enrolled
            </>
          ) : isPrivate ? (
            "Request Access"
          ) : (
            "Enroll"
          )}
        </Button>
      </CardFooter>

      {classCommunity && (
        <JoinCommunityModal
          community={classCommunity}
          open={showJoinModal}
          onOpenChange={setShowJoinModal}
        />
      )}
    </Card>
  );
}
