import { useQuery } from "@tanstack/react-query";
import { MemberCard } from "@/components/member-card";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Search, Users } from "lucide-react";
import { useState } from "react";
import { useCommunity } from "@/contexts/community-context";
import type { User } from "@shared/schema";

interface MemberWithStats extends User {
  classesCount?: number;
  postsCount?: number;
}

interface ConnectionStatus {
  [memberId: string]: boolean;
}

const roles = ["All", "Admin", "Instructor", "Moderator", "Member"];

export default function Members() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState("All");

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

  const filteredMembers = members?.filter((member) => {
    const matchesSearch = 
      member.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (member.bio && member.bio.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesRole = selectedRole === "All" || 
      (member.role && member.role.toLowerCase() === selectedRole.toLowerCase());
    return matchesSearch && matchesRole;
  });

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
        {roles.map((role) => (
          <Badge
            key={role}
            variant={selectedRole === role ? "default" : "secondary"}
            className="cursor-pointer whitespace-nowrap px-4 py-1.5"
            onClick={() => setSelectedRole(role)}
            data-testid={`role-${role.toLowerCase()}`}
          >
            {role}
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
                {searchQuery || selectedRole !== "All"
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
