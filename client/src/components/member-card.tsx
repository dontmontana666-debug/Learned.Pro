import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, MessageSquare, UserPlus } from "lucide-react";
import type { User } from "@shared/schema";

interface MemberCardProps {
  member: User;
  coursesCount?: number;
  postsCount?: number;
  isConnected?: boolean;
}

export function MemberCard({ member, coursesCount = 0, postsCount = 0, isConnected }: MemberCardProps) {
  return (
    <Card className="hover-elevate overflow-visible animate-fade-in" data-testid={`member-card-${member.id}`}>
      <CardContent className="p-5 text-center">
        <Link href={`/members/${member.id}`}>
          <div className="cursor-pointer">
            <Avatar className="h-20 w-20 mx-auto mb-3">
              <AvatarImage src={member.avatar || undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">
                {member.displayName.split(" ").map(n => n[0]).join("")}
              </AvatarFallback>
            </Avatar>

            <h3 className="font-semibold text-base mb-0.5" data-testid="text-member-name">{member.displayName}</h3>
            <p className="text-sm text-muted-foreground mb-2">@{member.username}</p>

            {member.role && member.role !== "member" && (
              <Badge 
                variant="secondary" 
                className="mb-3"
              >
                {member.role}
              </Badge>
            )}

            {member.bio && (
              <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                {member.bio}
              </p>
            )}

            <div className="flex items-center justify-center gap-6 mb-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" />
                <span>{coursesCount} courses</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4" />
                <span>{postsCount} posts</span>
              </div>
            </div>
          </div>
        </Link>

        <Button 
          variant={isConnected ? "secondary" : "default"} 
          className="w-full gap-2"
          data-testid="button-connect"
        >
          <UserPlus className="h-4 w-4" />
          {isConnected ? "Connected" : "Connect"}
        </Button>
      </CardContent>
    </Card>
  );
}
