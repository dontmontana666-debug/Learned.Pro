import { useQuery } from "@tanstack/react-query";
import { ClassCard } from "@/components/class-card";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Users } from "lucide-react";
import { Link } from "wouter";
import type { Class, User, Enrollment, Community } from "@shared/schema";

interface ClassWithCreator extends Class {
  creator: User;
}

export default function MyClasses() {
  const { data: enrollments, isLoading: isLoadingEnrollments } = useQuery<Enrollment[]>({
    queryKey: ["/api/enrollments"],
  });

  const { data: allClasses, isLoading: isLoadingClasses } = useQuery<ClassWithCreator[]>({
    queryKey: ["/api/classes"],
  });

  const { data: communities } = useQuery<Community[]>({
    queryKey: ["/api/communities"],
  });

  const enrollmentMap = new Map(enrollments?.map(e => [e.classId, e]) || []);
  const enrolledClasses = allClasses?.filter(classItem => enrollmentMap.has(classItem.id)) || [];

  const classesByCommunity = enrolledClasses.reduce((acc, classItem) => {
    const communityId = classItem.communityId;
    if (!acc[communityId]) {
      acc[communityId] = [];
    }
    acc[communityId].push(classItem);
    return acc;
  }, {} as Record<string, ClassWithCreator[]>);

  const getCommunityName = (communityId: string) => {
    return communities?.find(c => c.id === communityId)?.name || "Unknown Community";
  };

  const getEnrollmentProgress = (classId: string) => {
    const enrollment = enrollmentMap.get(classId);
    return enrollment?.progress ?? 0;
  };

  const isLoading = isLoadingEnrollments || isLoadingClasses;

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold mb-1">My Classes</h1>
          <p className="text-muted-foreground">
            Track your learning progress across all your enrolled classes
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-0">
                <Skeleton className="h-40 w-full rounded-t-lg" />
                <div className="p-4 space-y-3">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : enrolledClasses.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
              <BookOpen className="h-8 w-8 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-semibold mb-2">No classes yet</h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              You haven't enrolled in any classes yet. Join a community and explore the Classroom tab to find classes that interest you!
            </p>
            <Link href="/discover">
              <Button className="gap-2" data-testid="button-discover-communities">
                <Users className="h-4 w-4" />
                Discover Communities
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {Object.entries(classesByCommunity).map(([communityId, classes]) => (
            <div key={communityId}>
              <div className="flex items-center gap-2 mb-4">
                <Link href={`/community/${communityId}`}>
                  <h2 className="font-heading text-lg font-semibold hover:text-primary transition-colors cursor-pointer" data-testid={`community-heading-${communityId}`}>
                    {getCommunityName(communityId)}
                  </h2>
                </Link>
                <Badge variant="secondary" className="text-xs">
                  {classes.length} {classes.length === 1 ? 'class' : 'classes'}
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {classes.map((classItem) => (
                  <ClassCard
                    key={classItem.id}
                    classData={classItem}
                    creator={classItem.creator}
                    progress={getEnrollmentProgress(classItem.id)}
                    isEnrolled={true}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
