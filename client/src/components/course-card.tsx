import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Users, BookOpen, Check, Loader2, TrendingUp, Award, Lock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { JoinCommunityModal } from "@/components/join-community-modal";
import type { Course, User, Membership, Community } from "@shared/schema";

interface CourseCardProps {
  course: Course;
  creator: User;
  progress?: number;
  isEnrolled?: boolean;
  isCommunityMember?: boolean;
}

interface EnrollResponse {
  enrolled: boolean;
  enrolledCount: number;
}

const CURRENT_USER_ID = "user-1";

function formatIndustryTag(tag: string): string {
  return tag
    .split('-')
    .map(word => word.toLowerCase() === 'it' ? 'IT' : word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function CourseCard({ course, creator, progress, isEnrolled = false, isCommunityMember }: CourseCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const [showJoinModal, setShowJoinModal] = useState(false);
  
  const [optimisticEnrolled, setOptimisticEnrolled] = useState(isEnrolled);
  const [optimisticCount, setOptimisticCount] = useState(course.enrolledCount || 0);

  const { data: memberships } = useQuery<Membership[]>({
    queryKey: ["/api/memberships"],
    enabled: isCommunityMember === undefined,
  });

  const { data: communities } = useQuery<Community[]>({
    queryKey: ["/api/communities"],
    enabled: isCommunityMember === undefined && !!course.communityId,
  });

  const courseCommunity = communities?.find(c => c.id === course.communityId);
  const hasMembership = isCommunityMember !== undefined 
    ? isCommunityMember 
    : memberships?.some(m => m.communityId === course.communityId && m.userId === CURRENT_USER_ID) ?? false;

  const enrollMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/courses/${course.id}/enroll`, { userId: CURRENT_USER_ID });
      return response.json() as Promise<EnrollResponse>;
    },
    onMutate: async () => {
      setOptimisticEnrolled(true);
      setOptimisticCount(prev => prev + 1);
      return { wasEnrolled: optimisticEnrolled, previousCount: optimisticCount };
    },
    onSuccess: (data) => {
      setOptimisticEnrolled(data.enrolled);
      setOptimisticCount(data.enrolledCount);
      toast({
        title: "Enrolled successfully",
        description: `You are now enrolled in "${course.title}"`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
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
      const response = await apiRequest("POST", `/api/courses/${course.id}/unenroll`, { userId: CURRENT_USER_ID });
      return response.json() as Promise<EnrollResponse>;
    },
    onMutate: async () => {
      setOptimisticEnrolled(false);
      setOptimisticCount(prev => Math.max(0, prev - 1));
      return { wasEnrolled: optimisticEnrolled, previousCount: optimisticCount };
    },
    onSuccess: (data) => {
      setOptimisticEnrolled(data.enrolled);
      setOptimisticCount(data.enrolledCount);
      toast({
        title: "Unenrolled",
        description: `You have left "${course.title}"`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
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

  const handleEnrollClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (enrollMutation.isPending || unenrollMutation.isPending) return;
    
    if (!hasMembership && course.communityId) {
      setShowJoinModal(true);
      return;
    }
    
    if (optimisticEnrolled) {
      unenrollMutation.mutate();
    } else {
      enrollMutation.mutate();
    }
  };

  const isPending = enrollMutation.isPending || unenrollMutation.isPending;
  const needsCommunityJoin = !hasMembership && course.communityId;

  return (
    <Card className="hover-elevate overflow-visible group animate-fade-in" data-testid={`course-card-${course.id}`}>
      <Link href={`/courses/${course.id}`}>
        <div className="relative aspect-video overflow-hidden rounded-t-lg bg-muted cursor-pointer">
          {course.thumbnail ? (
            <img
              src={course.thumbnail}
              alt={course.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
              <BookOpen className="h-12 w-12 text-muted-foreground/50" />
            </div>
          )}
          <div className="absolute top-3 right-3 flex flex-col gap-1 items-end">
            {course.isFree ? (
              <Badge className="bg-brand-teal text-white border-0">
                Free
              </Badge>
            ) : (
              <Badge className="bg-accent text-accent-foreground border-0">
                LKR {course.priceLKR?.toLocaleString()}
              </Badge>
            )}
            {course.incomeMin && course.incomeMax && (
              <Badge className="bg-green-500/90 dark:bg-green-600/90 text-white border-0 flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                ${course.incomeMin}-{course.incomeMax}/mo
              </Badge>
            )}
          </div>
        </div>

        <CardContent className="pt-4 cursor-pointer">
          <div className="flex flex-wrap items-center gap-1 mb-2">
            {course.category && (
              <Badge variant="outline" className="text-xs text-secondary border-secondary/30">
                {course.category}
              </Badge>
            )}
            {course.skillLevel && (
              <Badge variant="secondary" className="text-xs">
                {course.skillLevel.charAt(0).toUpperCase() + course.skillLevel.slice(1)}
              </Badge>
            )}
            {course.certificationBody && (
              <Badge variant="outline" className="text-xs flex items-center gap-1">
                <Award className="h-3 w-3" />
                {course.certificationBody}
              </Badge>
            )}
          </div>
          {course.industryTag && (
            <p className="text-xs text-muted-foreground mb-1" data-testid="text-industry-tag">
              {formatIndustryTag(course.industryTag)}
            </p>
          )}
          <h3 className="font-heading font-semibold text-base line-clamp-2 mb-2" data-testid="text-course-title">
            {course.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
            {course.description}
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
            {course.modulesCount || 0} modules
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {optimisticCount}
          </span>
        </div>
        <Button 
          size="sm" 
          variant={needsCommunityJoin ? "outline" : optimisticEnrolled ? "secondary" : "default"}
          onClick={handleEnrollClick}
          disabled={isPending}
          data-testid="button-enroll"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : needsCommunityJoin ? (
            <>
              <Lock className="h-4 w-4 mr-1" />
              Join Community
            </>
          ) : optimisticEnrolled ? (
            <>
              <Check className="h-4 w-4 mr-1" />
              Enrolled
            </>
          ) : (
            "Enroll"
          )}
        </Button>
      </CardFooter>

      {courseCommunity && (
        <JoinCommunityModal
          community={courseCommunity}
          open={showJoinModal}
          onOpenChange={setShowJoinModal}
        />
      )}
    </Card>
  );
}
