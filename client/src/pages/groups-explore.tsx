import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Breadcrumb, 
  BreadcrumbList, 
  BreadcrumbItem, 
  BreadcrumbLink, 
  BreadcrumbSeparator, 
  BreadcrumbPage 
} from "@/components/ui/breadcrumb";
import { 
  Home, Users, Search, Shield, ArrowRight,
  Leaf, Gem, Code, Plane, Megaphone, GraduationCap, TreePalm, Shirt, Fish, HardHat
} from "lucide-react";
import { useState } from "react";

const iconMap: Record<string, any> = {
  Leaf, Gem, Code, Plane, Megaphone, GraduationCap, TreePalm, Shirt, Fish, HardHat
};

interface IndustryGroup {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  memberCount: number;
  isVerified: boolean;
  category: string;
  requirements: string | null;
  recentActivity: string | null;
}

const categoryLabels: Record<string, string> = {
  agriculture: "Agriculture & Export",
  technology: "Technology",
  services: "Services",
  manufacturing: "Manufacturing",
  mining: "Mining & Gems",
  construction: "Construction",
  education: "Education",
};

export default function GroupsExplore() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const { data: groups, isLoading } = useQuery<IndustryGroup[]>({
    queryKey: ["/api/groups"],
  });

  const filteredGroups = groups?.filter(group => {
    const matchesSearch = group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         group.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || group.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = groups ? Array.from(new Set(groups.map(g => g.category))) : [];

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto">
        <Skeleton className="h-8 w-64 mb-6" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton key={i} className="h-48 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Breadcrumb */}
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
              <BreadcrumbPage>Industry Groups</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-heading font-bold mb-2">Industry Groups</h1>
        <p className="text-muted-foreground">
          Connect with professionals in Sri Lanka's key industries. Join groups to network, share knowledge, and access exclusive opportunities.
        </p>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search groups..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="input-search-groups"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={selectedCategory === null ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(null)}
            data-testid="filter-all"
          >
            All
          </Button>
          {categories.map(category => (
            <Button
              key={category}
              variant={selectedCategory === category ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(category)}
              data-testid={`filter-${category}`}
            >
              {categoryLabels[category] || category}
            </Button>
          ))}
        </div>
      </div>

      {/* Groups Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredGroups?.map(group => {
          const IconComponent = iconMap[group.icon] || Users;
          return (
            <Link key={group.id} href={`/groups/${group.slug}`}>
              <Card className="h-full hover-elevate cursor-pointer" data-testid={`group-card-${group.slug}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                      <IconComponent className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-base">{group.name}</CardTitle>
                        {group.isVerified && (
                          <Badge variant="secondary" className="gap-1 text-xs">
                            <Shield className="h-3 w-3" />
                            Verified
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm text-muted-foreground">
                          <Users className="h-3.5 w-3.5 inline mr-1" />
                          {group.memberCount.toLocaleString()}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {categoryLabels[group.category] || group.category}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                    {group.description}
                  </p>
                  {group.recentActivity && (
                    <p className="text-xs text-muted-foreground bg-muted/50 rounded px-2 py-1 truncate">
                      Latest: {group.recentActivity}
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {filteredGroups?.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Search className="h-10 w-10 mx-auto mb-3 opacity-50" />
            <p>No groups found matching your criteria</p>
            <Button 
              variant="ghost" 
              onClick={() => { setSearchTerm(""); setSelectedCategory(null); }}
            >
              Clear filters
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
