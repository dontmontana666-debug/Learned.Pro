import { useQuery } from "@tanstack/react-query";
import { CourseCard } from "@/components/course-card";
import { CreateCourseModal } from "@/components/create-course-modal";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, BookOpen, Filter } from "lucide-react";
import { useState } from "react";
import { useCommunity } from "@/contexts/community-context";
import type { Course, User, Enrollment } from "@shared/schema";

interface CourseWithCreator extends Course {
  creator: User;
}

const categories = [
  { id: "all", label: "All Courses" },
  { id: "IT & Software", label: "Technology" },
  { id: "Gems & Jewelry", label: "Gems & Jewelry" },
  { id: "Agriculture & Export", label: "Agriculture" },
  { id: "Language", label: "Languages" },
];

const priceTiers = [
  { id: "all", label: "All" },
  { id: "free", label: "Free" },
  { id: "entry", label: "Entry" },
  { id: "mid", label: "Mid" },
  { id: "premium", label: "Premium" },
];

export default function Courses() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedTier, setSelectedTier] = useState("all");

  const { selectedCommunityId, memberships, selectedCommunity } = useCommunity();
  const hasMembership = memberships && memberships.length > 0;
  const activeCommunityId = selectedCommunityId || (memberships?.[0]?.communityId || "");

  const { data: courses, isLoading } = useQuery<CourseWithCreator[]>({
    queryKey: ["/api/courses", selectedCommunityId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedCommunityId) params.append("communityId", selectedCommunityId);
      const queryString = params.toString();
      const url = queryString ? `/api/courses?${queryString}` : "/api/courses";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch courses");
      return response.json();
    },
  });

  const { data: enrollments } = useQuery<Enrollment[]>({
    queryKey: ["/api/enrollments"],
  });

  const enrollmentMap = new Map(
    enrollments?.map(e => [e.courseId, e]) || []
  );

  const filteredCourses = courses?.filter((course) => {
    const matchesSearch = course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || course.category === selectedCategory;
    const matchesTier = selectedTier === "all" || course.priceTier === selectedTier;
    return matchesSearch && matchesCategory && matchesTier;
  });

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold mb-1">
            {selectedCommunity ? `${selectedCommunity.name} Courses` : "Courses"}
          </h1>
          <p className="text-muted-foreground">
            {selectedCommunity 
              ? `Courses from ${selectedCommunity.name}`
              : "Build skills that generate income - from traditional industries to tech"
            }
          </p>
        </div>
        {hasMembership && (
          <CreateCourseModal communityId={activeCommunityId}>
            <Button className="gap-2 shrink-0" data-testid="button-create-course">
              <Plus className="h-4 w-4" />
              Create Course
            </Button>
          </CreateCourseModal>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search courses..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-courses"
          />
        </div>
        <Button variant="outline" className="gap-2 shrink-0" data-testid="button-filter">
          <Filter className="h-4 w-4" />
          Filters
        </Button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-4 mb-4 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        {categories.map((category) => (
          <Badge
            key={category.id}
            variant={selectedCategory === category.id ? "default" : "secondary"}
            className="cursor-pointer whitespace-nowrap px-4 py-1.5"
            onClick={() => setSelectedCategory(category.id)}
            data-testid={`category-${category.id}`}
          >
            {category.label}
          </Badge>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-4 mb-6 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        {priceTiers.map((tier) => (
          <Badge
            key={tier.id}
            variant={selectedTier === tier.id ? "default" : "secondary"}
            className="cursor-pointer whitespace-nowrap px-4 py-1.5"
            onClick={() => setSelectedTier(tier.id)}
            data-testid={`tier-${tier.id}`}
          >
            {tier.label}
          </Badge>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-40 w-full rounded-t-lg" />
              <CardContent className="p-4 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredCourses && filteredCourses.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredCourses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              creator={course.creator}
              isEnrolled={!!enrollmentMap.get(course.id)}
            />
          ))}
        </div>
      ) : (
        <Card className="text-center py-16" data-testid="empty-state-courses">
          <CardContent>
            <div className="flex flex-col items-center gap-4">
              <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                <BookOpen className="h-10 w-10 text-muted-foreground" />
              </div>
              <h3 className="font-heading font-semibold text-xl" data-testid="text-no-courses">No courses found</h3>
              <p className="text-muted-foreground text-sm max-w-md">
                {searchQuery || selectedCategory !== "all"
                  ? "No courses match your search criteria. Try adjusting your filters."
                  : selectedCommunity
                  ? `No courses in ${selectedCommunity.name} yet. Be the first to create one!`
                  : "Start exploring and create your first course to share your knowledge!"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
