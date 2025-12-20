import { useQuery } from "@tanstack/react-query";
import { MemberCard } from "@/components/member-card";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Search, Users, UserPlus } from "lucide-react";
import { useState } from "react";
import type { User } from "@shared/schema";

interface MemberWithStats extends User {
  coursesCount?: number;
  postsCount?: number;
}

interface ConnectionStatus {
  [memberId: string]: boolean;
}

const roles = ["All", "Admin", "Instructor", "Moderator", "Member"];

export default function Members() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState("All");

  const { data: members, isLoading } = useQuery<MemberWithStats[]>({
    queryKey: ["/api/members"],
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
        <h1 className="font-heading text-2xl font-bold mb-1">Members</h1>
        <p className="text-muted-foreground">
          Connect with learners and educators in our community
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
              coursesCount={member.coursesCount}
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
                  : "Be the first to join this community and start connecting with others!"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {members && members.length > 0 && (
        <div className="mt-8 text-center">
          <Card className="inline-block">
            <CardContent className="flex items-center gap-4 py-4 px-6">
              <div className="flex -space-x-3">
                {members.slice(0, 4).map((member, i) => (
                  <div
                    key={member.id}
                    className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold border-2 border-background"
                    style={{ zIndex: 4 - i }}
                  >
                    {member.displayName.split(" ").map(n => n[0]).join("")}
                  </div>
                ))}
              </div>
              <div className="text-left">
                <p className="font-semibold text-sm">{members.length} members</p>
                <p className="text-xs text-muted-foreground">and growing!</p>
              </div>
              <button 
                className="ml-4 flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold"
                data-testid="button-invite-members"
              >
                <UserPlus className="h-4 w-4" />
                Invite
              </button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
