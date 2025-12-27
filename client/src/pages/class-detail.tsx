import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { 
  Breadcrumb, 
  BreadcrumbList, 
  BreadcrumbItem, 
  BreadcrumbLink, 
  BreadcrumbSeparator, 
  BreadcrumbPage 
} from "@/components/ui/breadcrumb";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ArrowLeft, BookOpen, Users, Clock, Play, CheckCircle, Lock, Loader2, TrendingUp, Briefcase, GraduationCap, Globe, Award, Home, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { JoinCommunityModal } from "@/components/join-community-modal";
import type { Class, User, ClassModule, Enrollment, Membership, Community, Lesson } from "@shared/schema";

interface ModuleWithLessons extends ClassModule {
  lessons: Lesson[];
}

interface ClassWithDetails extends Class {
  creator: User;
  modules: ModuleWithLessons[];
}

interface EnrollResponse {
  enrolled: boolean;
  enrolledCount: number;
}

const CURRENT_USER_ID = "user-1";

export default function ClassDetail() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: classData, isLoading, error } = useQuery<ClassWithDetails>({
    queryKey: ["/api/classes", id],
    enabled: !!id,
  });

  const { data: enrollments } = useQuery<Enrollment[]>({
    queryKey: ["/api/enrollments"],
  });

  const { data: memberships } = useQuery<Membership[]>({
    queryKey: ["/api/memberships"],
  });

  const { data: communities } = useQuery<Community[]>({
    queryKey: ["/api/communities"],
  });

  const enrollment = enrollments?.find(e => e.classId === id);
  const [optimisticEnrolled, setOptimisticEnrolled] = useState<boolean | null>(null);
  const [optimisticCount, setOptimisticCount] = useState<number | null>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);

  const isEnrolled = optimisticEnrolled !== null ? optimisticEnrolled : !!enrollment;
  const enrolledCount = optimisticCount !== null ? optimisticCount : (classData?.enrolledCount || 0);

  const classCommunity = communities?.find(c => c.id === classData?.communityId);
  const hasMembership = memberships?.some(m => m.communityId === classData?.communityId && m.userId === CURRENT_USER_ID) ?? false;
  const needsCommunityJoin = classData?.communityId && !hasMembership;

  const enrollMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/classes/${id}/enroll`, { userId: CURRENT_USER_ID });
      return response.json() as Promise<EnrollResponse>;
    },
    onMutate: async () => {
      setOptimisticEnrolled(true);
      setOptimisticCount((classData?.enrolledCount || 0) + 1);
      return { wasEnrolled: isEnrolled, previousCount: enrolledCount };
    },
    onSuccess: (data) => {
      setOptimisticEnrolled(data.enrolled);
      setOptimisticCount(data.enrolledCount);
      toast({
        title: "Enrolled successfully",
        description: `You are now enrolled in "${classData?.title}"`,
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
      const response = await apiRequest("POST", `/api/classes/${id}/unenroll`, { userId: CURRENT_USER_ID });
      return response.json() as Promise<EnrollResponse>;
    },
    onMutate: async () => {
      setOptimisticEnrolled(false);
      setOptimisticCount(Math.max(0, (classData?.enrolledCount || 0) - 1));
      return { wasEnrolled: isEnrolled, previousCount: enrolledCount };
    },
    onSuccess: (data) => {
      setOptimisticEnrolled(data.enrolled);
      setOptimisticCount(data.enrolledCount);
      toast({
        title: "Unenrolled",
        description: `You have left "${classData?.title}"`,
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

  const handleEnrollClick = () => {
    if (enrollMutation.isPending || unenrollMutation.isPending) return;
    
    if (needsCommunityJoin) {
      setShowJoinModal(true);
      return;
    }
    
    if (isEnrolled) {
      unenrollMutation.mutate();
    } else {
      enrollMutation.mutate();
    }
  };

  const isPending = enrollMutation.isPending || unenrollMutation.isPending;

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Skeleton className="h-9 w-28" />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="aspect-video w-full rounded-lg" />
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-20 w-full" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !classData) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/explore-classes">
            <Button variant="ghost" className="gap-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              Back to Classes
            </Button>
          </Link>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <h2 className="text-xl font-semibold mb-2">Class not found</h2>
            <p className="text-muted-foreground mb-4">
              The class you're looking for doesn't exist or has been removed.
            </p>
            <Link href="/explore-classes">
              <Button data-testid="button-go-classes">Browse Classes</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const creator = classData.creator;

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
                <Link href="/explore-classes">Classes</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{classData.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <Link href="/explore-classes">
          <Button variant="ghost" className="gap-2" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
            Back to Classes
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3" data-testid={`class-detail-${classData.id}`}>
        <div className="lg:col-span-2 space-y-6">
          <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
            {classData.thumbnail ? (
              <img
                src={classData.thumbnail}
                alt={classData.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
                <BookOpen className="h-16 w-16 text-muted-foreground/50" />
              </div>
            )}
          </div>

          <div>
            {classData.category && (
              <Badge variant="outline" className="mb-3 text-secondary border-secondary/30">
                {classData.category}
              </Badge>
            )}
            <h1 className="text-2xl font-heading font-bold mb-3" data-testid="text-class-title">
              {classData.title}
            </h1>
            <p className="text-muted-foreground" data-testid="text-class-description">
              {classData.description}
            </p>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <BookOpen className="h-4 w-4" />
              <span>{classData.modulesCount || 0} modules</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>{enrolledCount} enrolled</span>
            </div>
          </div>

          {(classData.skillLevel || classData.language) && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 my-6" data-testid="success-metrics">
              {classData.skillLevel && (
                <Card className="bg-muted/50">
                  <CardContent className="pt-4 pb-4">
                    <GraduationCap className="h-5 w-5 text-muted-foreground mb-2" />
                    <p className="text-xs text-muted-foreground mb-1">Skill Level</p>
                    <p className="font-semibold text-sm capitalize" data-testid="text-skill-level">
                      {classData.skillLevel}
                    </p>
                  </CardContent>
                </Card>
              )}
              {classData.language && (
                <Card className="bg-muted/50">
                  <CardContent className="pt-4 pb-4">
                    <Globe className="h-5 w-5 text-muted-foreground mb-2" />
                    <p className="text-xs text-muted-foreground mb-1">Language</p>
                    <p className="font-semibold text-sm capitalize" data-testid="text-language">
                      {classData.language}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {isEnrolled && enrollment && (enrollment.progress ?? 0) > 0 && (
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Your Progress</span>
                  <span className="text-sm font-bold text-brand-teal">{enrollment.progress ?? 0}%</span>
                </div>
                <Progress value={enrollment.progress ?? 0} className="h-2 bg-muted [&>div]:bg-brand-teal" />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Course Content</CardTitle>
            </CardHeader>
            <CardContent>
              {classData.modules && classData.modules.length > 0 ? (
                <Accordion type="multiple" defaultValue={["module-0"]} className="space-y-2">
                  {classData.modules.map((module, index) => (
                    <AccordionItem
                      key={module.id}
                      value={`module-${index}`}
                      className="border rounded-lg overflow-hidden"
                      data-testid={`module-${module.id}`}
                    >
                      <AccordionTrigger className="px-3 py-3 bg-muted/50 hover:no-underline">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary text-sm font-semibold">
                            {index + 1}
                          </div>
                          <div className="flex-1 min-w-0 text-left">
                            <h4 className="font-medium">{module.title}</h4>
                            <p className="text-xs text-muted-foreground">
                              {module.lessons?.length || module.lessonsCount || 0} lessons
                            </p>
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        {module.lessons && module.lessons.length > 0 ? (
                          <div className="divide-y">
                            {module.lessons.map((lesson) => (
                              <Link 
                                key={lesson.id} 
                                href={isEnrolled ? `/lesson/${lesson.id}` : "#"}
                                className={!isEnrolled ? "pointer-events-none" : ""}
                              >
                                <div 
                                  className="flex items-center gap-3 p-3 hover-elevate"
                                  data-testid={`lesson-${lesson.id}`}
                                >
                                  <div className="flex items-center justify-center h-6 w-6 text-xs text-muted-foreground">
                                    {isEnrolled ? (
                                      <Play className="h-4 w-4 text-primary" />
                                    ) : (
                                      <Lock className="h-4 w-4" />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm truncate">{lesson.title}</p>
                                    {lesson.duration && (
                                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Clock className="h-3 w-3" />
                                        {lesson.duration}
                                      </p>
                                    )}
                                  </div>
                                  {lesson.videoUrl && (
                                    <Badge variant="secondary" className="text-xs">Video</Badge>
                                  )}
                                </div>
                              </Link>
                            ))}
                          </div>
                        ) : (
                          <p className="p-3 text-sm text-muted-foreground">No lessons in this module yet.</p>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="h-10 w-10 mx-auto mb-3 opacity-50" />
                  <p>Course content will be available soon.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center mb-4">
                <div className="text-2xl font-bold text-primary">
                  {classData.accessType === "open" ? "Free" : classData.accessType === "level_locked" ? "Level Required" : "Members Only"}
                </div>
              </div>

              {needsCommunityJoin && classCommunity && (
                <div className="mb-4 p-3 rounded-lg bg-muted/50 border border-border">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium mb-1">Join {classCommunity.name} first</p>
                      <p className="text-muted-foreground text-xs">
                        You need to be a member of this community to enroll in the course.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <Button 
                className="w-full gap-2 mb-4" 
                size="lg" 
                variant={needsCommunityJoin ? "outline" : isEnrolled ? "secondary" : "default"}
                onClick={handleEnrollClick}
                disabled={isPending}
                data-testid="button-enroll"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : needsCommunityJoin ? (
                  <>
                    <Lock className="h-4 w-4" />
                    Join Community First
                  </>
                ) : isEnrolled ? (
                  <>
                    <Play className="h-4 w-4" />
                    Continue Learning
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Start Learning
                  </>
                )}
              </Button>

              {isEnrolled && (
                <Button 
                  variant="ghost" 
                  className="w-full text-muted-foreground mb-4" 
                  size="sm"
                  onClick={handleEnrollClick}
                  disabled={isPending}
                  data-testid="button-unenroll"
                >
                  Unenroll from class
                </Button>
              )}

              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-brand-teal" />
                  <span>Full lifetime access</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-brand-teal" />
                  <span>Certificate of completion</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-brand-teal" />
                  <span>Community support</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h4 className="font-semibold mb-4">Instructor</h4>
              <Link href={`/members/${creator.id}`}>
                <div className="flex items-center gap-3 cursor-pointer hover-elevate p-2 -mx-2 rounded-lg">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={creator.avatar || undefined} />
                    <AvatarFallback className="bg-secondary text-secondary-foreground font-semibold">
                      {creator.displayName.split(" ").map(n => n[0]).join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium" data-testid="text-creator-name">{creator.displayName}</p>
                    <p className="text-sm text-muted-foreground">@{creator.username}</p>
                  </div>
                </div>
              </Link>
              {creator.bio && (
                <p className="text-sm text-muted-foreground mt-3">{creator.bio}</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {classCommunity && (
        <JoinCommunityModal
          community={classCommunity}
          open={showJoinModal}
          onOpenChange={setShowJoinModal}
        />
      )}
    </div>
  );
}
