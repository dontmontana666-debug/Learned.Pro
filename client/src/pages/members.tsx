import { useQuery } from "@tanstack/react-query";
import { MemberCard } from "@/components/member-card";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, Users, Plus } from "lucide-react";
import { useState } from "react";
import { useCommunity } from "@/contexts/community-context";
import { useIsMobile } from "@/hooks/use-mobile";
import type { User, MemberPoints } from "@shared/schema";

interface MemberWithStats extends User {
  classesCount?: number;
  postsCount?: number;
  level?: number;
  isOnline?: boolean;
}

interface ConnectionStatus {
  [memberId: string]: boolean;
}

type FilterType = "all" | "admins" | "online";

export default function Members() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<FilterType>("all");
  const isMobile = useIsMobile();

  const { selectedCommunityId, selectedCommunity } = useCommunity();

  const { data: members, isLoading } = useQuery<MemberWithStats[]>({
    queryKey: ["/api/members", selectedCommunityId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedCommunityId) params.append("communityId", selectedCommunityId);
      const queryString = params.toString();
      const url = queryString ? `/api/members?${queryString}` : "/api/members";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch members");
      return response.json();
    },
  });

  const { data: connections } = useQuery<ConnectionStatus>({
    queryKey: ["/api/connections"],
  });

  const totalCount = members?.length || 0;
  const adminsCount = members?.filter(m => m.role === "admin").length || 0;
  const onlineCount = members?.filter(m => m.isOnline).length || 0;

  const filteredMembers = members?.filter((member) => {
    const matchesSearch = 
      member.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (member.bio && member.bio.toLowerCase().includes(searchQuery.toLowerCase()));
    
    let matchesFilter = true;
    if (selectedFilter === "admins") {
      matchesFilter = member.role === "admin";
    } else if (selectedFilter === "online") {
      matchesFilter = member.isOnline === true;
    }
    
    return matchesSearch && matchesFilter;
  });

  const filterTabs = [
    { key: "all" as FilterType, label: "Members", count: totalCount },
    { key: "admins" as FilterType, label: "Admins", count: adminsCount },
    { key: "online" as FilterType, label: "Online", count: onlineCount },
  ];

  if (isMobile) {
    return (
      <div className="flex flex-col h-full">
        <div className="sticky top-0 z-10 bg-background">
          <div className="flex items-center gap-3 px-4 py-3 border-b">
            <div className="flex-1 overflow-x-auto scrollbar-none">
              <div className="flex gap-2">
                {filterTabs.map((tab) => (
                  <Badge
                    key={tab.key}
                    variant={selectedFilter === tab.key ? "default" : "secondary"}
                    className="cursor-pointer whitespace-nowrap px-3 py-1.5 text-sm"
                    onClick={() => setSelectedFilter(tab.key)}
                    data-testid={`filter-${tab.key}`}
                  >
                    {tab.label} {tab.count}
                  </Badge>
                ))}
              </div>
            </div>
            <Button size="icon" variant="default" data-testid="button-add-member">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 space-y-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-start gap-3">
                  <Skeleton className="h-12 w-12 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredMembers && filteredMembers.length > 0 ? (
            <div>
              {filteredMembers.map((member) => (
                <MemberCard
                  key={member.id}
                  member={member}
                  classesCount={member.classesCount}
                  postsCount={member.postsCount}
                  isConnected={connections?.[member.id] ?? false}
                  level={member.level || 1}
                  isOnline={member.isOnline || false}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold text-lg mb-2" data-testid="text-no-members">No members found</h3>
              <p className="text-muted-foreground text-sm">
                {searchQuery || selectedFilter !== "all"
                  ? "Try adjusting your filters."
                  : "Be the first to join!"}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold mb-1">
          {selectedCommunity ? `${selectedCommunity.name} Members` : "Members"}
        </h1>
        <p className="text-muted-foreground">
          {selectedCommunity 
            ? `Members of ${selectedCommunity.name}`
            : "Connect with learners and educators in our community"
          }
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search members by name or skills..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-members"
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-4 mb-6 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        {filterTabs.map((tab) => (
          <Badge
            key={tab.key}
            variant={selectedFilter === tab.key ? "default" : "secondary"}
            className="cursor-pointer whitespace-nowrap px-4 py-1.5"
            onClick={() => setSelectedFilter(tab.key)}
            data-testid={`filter-${tab.key}`}
          >
            {tab.label} {tab.count}
          </Badge>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5 text-center space-y-3">
                <Skeleton className="h-20 w-20 rounded-full mx-auto" />
                <Skeleton className="h-5 w-32 mx-auto" />
                <Skeleton className="h-4 w-24 mx-auto" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredMembers && filteredMembers.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredMembers.map((member) => (
            <MemberCard
              key={member.id}
              member={member}
              classesCount={member.classesCount}
              postsCount={member.postsCount}
              isConnected={connections?.[member.id] ?? false}
              level={member.level || 1}
              isOnline={member.isOnline || false}
            />
          ))}
        </div>
      ) : (
        <Card className="text-center py-16" data-testid="empty-state-members">
          <CardContent>
            <div className="flex flex-col items-center gap-4">
              <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                <Users className="h-10 w-10 text-muted-foreground" />
              </div>
              <h3 className="font-heading font-semibold text-xl" data-testid="text-no-members">No members found</h3>
              <p className="text-muted-foreground text-sm max-w-md">
                {searchQuery || selectedFilter !== "all"
                  ? "No members match your search criteria. Try adjusting your filters."
                  : selectedCommunity
                  ? `No members in ${selectedCommunity.name} yet. Be the first to join!`
                  : "Be the first to join this community and start connecting with others!"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {members && members.length > 0 && (
        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">
            Showing {filteredMembers?.length || 0} of {members.length} members
          </p>
        </div>
      )}
    </div>
  );
}
