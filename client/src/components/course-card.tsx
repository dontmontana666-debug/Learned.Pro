import { Link } from "wouter";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Users, BookOpen } from "lucide-react";
import type { Course, User } from "@shared/schema";

interface CourseCardProps {
  course: Course;
  creator: User;
  progress?: number;
  isEnrolled?: boolean;
}

export function CourseCard({ course, creator, progress, isEnrolled }: CourseCardProps) {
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
          {course.isFree ? (
            <Badge className="absolute top-3 right-3 bg-brand-teal text-white border-0">
              Free
            </Badge>
          ) : (
            <Badge className="absolute top-3 right-3 bg-accent text-accent-foreground border-0">
              Rs. {course.price?.toLocaleString()}
            </Badge>
          )}
        </div>

        <CardContent className="pt-4 cursor-pointer">
          {course.category && (
            <Badge variant="outline" className="mb-2 text-xs text-secondary border-secondary/30">
              {course.category}
            </Badge>
          )}
          <h3 className="font-heading font-semibold text-base line-clamp-2 mb-2" data-testid="text-course-title">
            {course.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
            {course.description}
          </p>

          <div className="flex items-center gap-3">
            <Avatar className="h-7 w-7">
              <AvatarImage src={creator.avatar || undefined} />
              <AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-semibold">
                {creator.displayName.split(" ").map(n => n[0]).join("")}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-muted-foreground truncate">{creator.displayName}</span>
          </div>

          {isEnrolled && progress !== undefined && (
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
            {course.enrolledCount || 0}
          </span>
        </div>
        <Link href={`/courses/${course.id}`}>
          <Button 
            size="sm" 
            variant={isEnrolled ? "secondary" : "default"}
            data-testid="button-enroll"
          >
            {isEnrolled ? "Continue" : "Enroll"}
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
