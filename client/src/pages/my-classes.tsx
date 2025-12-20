import { useQuery } from "@tanstack/react-query";
import { ClassCard } from "@/components/class-card";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, Plus, Compass } from "lucide-react";
import { Link } from "wouter";
import type { Class, User, Enrollment } from "@shared/schema";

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

  const enrolledClassIds = new Set(enrollments?.map(e => e.classId) || []);
  const enrolledClasses = allClasses?.filter(classItem => enrolledClassIds.has(classItem.id)) || [];

  const isLoading = isLoadingEnrollments || isLoadingClasses;

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold mb-1">My Classes</h1>
          <p className="text-muted-foreground">
            Classes you're enrolled in
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/explore-classes">
            <Button variant="outline" className="gap-2" data-testid="button-explore-classes">
              <Compass className="h-4 w-4" />
              Explore Classes
            </Button>
          </Link>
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
              You haven't enrolled in any classes yet. Explore classes to find ones that interest you and start learning!
            </p>
            <Link href="/explore-classes">
              <Button className="gap-2" data-testid="button-browse-classes">
                <Compass className="h-4 w-4" />
                Explore Classes
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {enrolledClasses.map((classItem) => (
            <ClassCard
              key={classItem.id}
              classData={classItem}
              creator={classItem.creator}
              isEnrolled={true}
            />
          ))}
        </div>
      )}
    </div>
  );
}
