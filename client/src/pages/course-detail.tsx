import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, BookOpen, Users, Clock, Play, CheckCircle, Lock } from "lucide-react";
import type { Course, User, CourseModule } from "@shared/schema";

interface CourseWithDetails extends Course {
  creator: User;
  modules: CourseModule[];
}

export default function CourseDetail() {
  const { id } = useParams<{ id: string }>();

  const { data: course, isLoading, error } = useQuery<CourseWithDetails>({
    queryKey: ["/api/courses", id],
    enabled: !!id,
  });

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

  if (error || !course) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/courses">
            <Button variant="ghost" className="gap-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              Back to Courses
            </Button>
          </Link>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <h2 className="text-xl font-semibold mb-2">Course not found</h2>
            <p className="text-muted-foreground mb-4">
              The course you're looking for doesn't exist or has been removed.
            </p>
            <Link href="/courses">
              <Button data-testid="button-go-courses">Browse Courses</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const creator = course.creator;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/courses">
          <Button variant="ghost" className="gap-2" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
            Back to Courses
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3" data-testid={`course-detail-${course.id}`}>
        <div className="lg:col-span-2 space-y-6">
          <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
            {course.thumbnail ? (
              <img
                src={course.thumbnail}
                alt={course.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20">
                <BookOpen className="h-16 w-16 text-muted-foreground/50" />
              </div>
            )}
          </div>

          <div>
            {course.category && (
              <Badge variant="outline" className="mb-3 text-secondary border-secondary/30">
                {course.category}
              </Badge>
            )}
            <h1 className="text-2xl font-heading font-bold mb-3" data-testid="text-course-title">
              {course.title}
            </h1>
            <p className="text-muted-foreground" data-testid="text-course-description">
              {course.description}
            </p>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <BookOpen className="h-4 w-4" />
              <span>{course.modulesCount || 0} modules</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>{course.enrolledCount || 0} enrolled</span>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Course Content</CardTitle>
            </CardHeader>
            <CardContent>
              {course.modules && course.modules.length > 0 ? (
                <div className="space-y-3">
                  {course.modules.map((module, index) => (
                    <div
                      key={module.id}
                      className="flex items-center gap-3 p-3 rounded-lg bg-muted/50"
                      data-testid={`module-${module.id}`}
                    >
                      <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary text-sm font-semibold">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium truncate">{module.title}</h4>
                        {module.duration && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {module.duration}
                          </p>
                        )}
                      </div>
                      {index === 0 ? (
                        <Play className="h-4 w-4 text-primary" />
                      ) : (
                        <Lock className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="h-10 w-10 mx-auto mb-3 opacity-50" />
                  <p>Course modules will be available soon.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center mb-4">
                {course.isFree ? (
                  <div className="text-2xl font-bold text-brand-teal">Free</div>
                ) : (
                  <div className="text-2xl font-bold">
                    Rs. {course.price?.toLocaleString()}
                  </div>
                )}
              </div>

              <Button className="w-full gap-2 mb-4" size="lg" data-testid="button-enroll">
                <Play className="h-4 w-4" />
                {course.isFree ? "Start Learning" : "Enroll Now"}
              </Button>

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
    </div>
  );
}
