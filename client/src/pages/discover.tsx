import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Users, Trophy, Globe, Lock, Check } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import type { Community, Membership } from "@shared/schema";
import { useCommunity } from "@/contexts/community-context";
import { JoinCommunityModal } from "@/components/join-community-modal";

function RankBadge({ rank }: { rank: number | null }) {
  if (!rank || rank > 3) return null;
  
  const colors = {
    1: "bg-yellow-500 text-white",
    2: "bg-gray-400 text-white",
    3: "bg-amber-700 text-white",
  };
  
  return (
    <div 
      className={`absolute -top-2 -left-2 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${colors[rank as 1 | 2 | 3]}`}
      data-testid={`badge-rank-${rank}`}
    >
      #{rank}
    </div>
  );
}

function CommunityDiscoverCard({ community, isMember }: { community: Community; isMember: boolean }) {
  const accessType = community.accessType || "free";
  
  const getButtonText = () => {
    if (accessType === "invite_only") return "Request to Join";
    if (accessType === "paid") return "Subscribe";
    return "Join";
  };

  return (
    <Card 
      className="relative h-full"
      data-testid={`card-community-${community.id}`}
    >
      <RankBadge rank={community.rank} />
      <CardContent className="p-4 flex flex-col h-full">
        <Link href={`/community/${community.id}`} className="hover-elevate rounded-lg -m-2 p-2">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
              {community.icon ? (
                <img src={community.icon} alt="" className="w-8 h-8 rounded" />
              ) : (
                <Trophy className="w-6 h-6 text-primary" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-base truncate" data-testid={`text-community-name-${community.id}`}>
                  {community.name}
                </h3>
                {accessType === "invite_only" && (
                  <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                )}
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                {community.description}
              </p>
            </div>
          </div>
        </Link>
        
        <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Users className="w-4 h-4" />
            <span data-testid={`text-members-${community.id}`}>
              {community.memberCount?.toLocaleString() || 0}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Globe className="w-4 h-4" />
            <span>{community.language || "English"}</span>
          </div>
        </div>
        
        <div className="flex items-center justify-between mt-4 pt-4 border-t gap-2">
          <Badge variant="secondary" className="text-xs">
            {community.category}
          </Badge>
          {isMember ? (
            <Badge variant="outline" className="text-xs text-green-600 border-green-600">
              <Check className="w-3 h-3 mr-1" />
              Joined
            </Badge>
          ) : (
            <JoinCommunityModal community={community}>
              <Button 
                size="sm" 
                variant={accessType === "paid" ? "default" : "outline"}
                data-testid={`button-join-${community.id}`}
              >
                {getButtonText()}
              </Button>
            </JoinCommunityModal>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Discover() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedLanguage, setSelectedLanguage] = useState("All");
  const { memberships } = useCommunity();
  
  const memberCommunityIds = new Set(memberships.map(m => m.communityId));

  const { data: categories } = useQuery<string[]>({
    queryKey: ["/api/discover/categories"],
  });

  const { data: languages } = useQuery<string[]>({
    queryKey: ["/api/discover/languages"],
  });

  const { data: communities, isLoading } = useQuery<Community[]>({
    queryKey: ["/api/discover", searchQuery, selectedCategory, selectedLanguage],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchQuery) params.append("search", searchQuery);
      if (selectedCategory && selectedCategory !== "All") params.append("category", selectedCategory);
      if (selectedLanguage && selectedLanguage !== "All") params.append("language", selectedLanguage);
      const queryString = params.toString();
      const url = queryString ? `/api/discover?${queryString}` : "/api/discover";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch communities");
      return response.json();
    },
  });

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold mb-1">Discover Communities</h1>
        <p className="text-muted-foreground">
          Find and join learning communities across Sri Lanka
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search communities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-communities"
          />
        </div>
        <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
          <SelectTrigger className="w-full sm:w-40" data-testid="select-language">
            <Globe className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Language" />
          </SelectTrigger>
          <SelectContent>
            {languages?.map((lang) => (
              <SelectItem key={lang} value={lang}>
                {lang}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-4 mb-6 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        {categories?.map((category) => (
          <Badge
            key={category}
            variant={selectedCategory === category ? "default" : "secondary"}
            className="cursor-pointer whitespace-nowrap px-4 py-1.5"
            onClick={() => setSelectedCategory(category)}
            data-testid={`category-${category.toLowerCase().replace(/\s+/g, '-')}`}
          >
            {category}
          </Badge>
        ))}
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Skeleton className="w-12 h-12 rounded-md" />
                  <div className="flex-1">
                    <Skeleton className="h-5 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3 mt-1" />
                  </div>
                </div>
                <div className="flex gap-4 mt-4">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-16" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : communities && communities.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {communities.map((community) => (
            <CommunityDiscoverCard 
              key={community.id} 
              community={community} 
              isMember={memberCommunityIds.has(community.id)}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Trophy className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-semibold mb-2">No communities found</h3>
            <p className="text-muted-foreground text-sm">
              Try adjusting your search or filters to find communities
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
