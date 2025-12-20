import { useQuery } from "@tanstack/react-query";
import { ClassCard } from "@/components/class-card";
import { CreateClassModal } from "@/components/create-class-modal";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, BookOpen, Filter } from "lucide-react";
import { useState } from "react";
import { useCommunity } from "@/contexts/community-context";
import type { Class, User, Enrollment } from "@shared/schema";

interface ClassWithCreator extends Class {
  creator: User;
}

const categories = [
  { id: "all", label: "All Classes" },
  { id: "IT & Software", label: "Technology" },
  { id: "Gems & Jewelry", label: "Gems & Jewelry" },
  { id: "Agriculture & Export", label: "Agriculture" },
  { id: "Language", label: "Languages" },
];

const accessTypes = [
  { id: "all", label: "All Access" },
  { id: "open", label: "Open" },
  { id: "private", label: "Private" },
  { id: "level_locked", label: "Level Required" },
];

export default function ExploreClasses() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedAccessType, setSelectedAccessType] = useState("all");

  const { selectedCommunityId, memberships, selectedCommunity } = useCommunity();
  const hasMembership = memberships && memberships.length > 0;
  const activeCommunityId = selectedCommunityId || (memberships?.[0]?.communityId || "");

  const { data: classes, isLoading } = useQuery<ClassWithCreator[]>({
    queryKey: ["/api/classes", selectedCommunityId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedCommunityId) params.append("communityId", selectedCommunityId);
      const queryString = params.toString();
      const url = queryString ? `/api/classes?${queryString}` : "/api/classes";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch classes");
      return response.json();
    },
  });

  const { data: enrollments } = useQuery<Enrollment[]>({
    queryKey: ["/api/enrollments"],
  });

  const enrollmentMap = new Map(
    enrollments?.map(e => [e.classId, e]) || []
  );

  const filteredClasses = classes?.filter((classItem) => {
    const matchesSearch = classItem.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      classItem.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || classItem.category === selectedCategory;
    const matchesAccessType = selectedAccessType === "all" || classItem.accessType === selectedAccessType;
    return matchesSearch && matchesCategory && matchesAccessType;
  });

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold mb-1">
            {selectedCommunity ? `${selectedCommunity.name} Classes` : "Explore Classes"}
          </h1>
          <p className="text-muted-foreground">
            {selectedCommunity 
              ? `Classes from ${selectedCommunity.name}`
              : "Build skills that generate income - from traditional industries to tech"
            }
          </p>
        </div>
        {hasMembership && (
          <CreateClassModal communityId={activeCommunityId}>
            <Button className="gap-2 shrink-0" data-testid="button-create-class">
              <Plus className="h-4 w-4" />
              Create Class
            </Button>
          </CreateClassModal>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search classes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-classes"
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
        {accessTypes.map((accessType) => (
          <Badge
            key={accessType.id}
            variant={selectedAccessType === accessType.id ? "default" : "secondary"}
            className="cursor-pointer whitespace-nowrap px-4 py-1.5"
            onClick={() => setSelectedAccessType(accessType.id)}
            data-testid={`access-${accessType.id}`}
          >
            {accessType.label}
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
      ) : filteredClasses && filteredClasses.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredClasses.map((classItem) => (
            <ClassCard
              key={classItem.id}
              classData={classItem}
              creator={classItem.creator}
              isEnrolled={!!enrollmentMap.get(classItem.id)}
            />
          ))}
        </div>
      ) : (
        <Card className="text-center py-16" data-testid="empty-state-classes">
          <CardContent>
            <div className="flex flex-col items-center gap-4">
              <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                <BookOpen className="h-10 w-10 text-muted-foreground" />
              </div>
              <h3 className="font-heading font-semibold text-xl" data-testid="text-no-classes">No classes found</h3>
              <p className="text-muted-foreground text-sm max-w-md">
                {searchQuery || selectedCategory !== "all" || selectedAccessType !== "all"
                  ? "No classes match your search criteria. Try adjusting your filters."
                  : selectedCommunity
                  ? `No classes in ${selectedCommunity.name} yet. Be the first to create one!`
                  : "Start exploring and create your first class to share your knowledge!"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
