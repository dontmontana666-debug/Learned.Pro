import { Link, useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Pin, Clock } from "lucide-react";
import type { Discussion, User } from "@shared/schema";

interface DiscussionCardProps {
  discussion: Discussion;
  author: User;
}

export function DiscussionCard({ discussion, author }: DiscussionCardProps) {
  const [, navigate] = useLocation();
  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <Link href={`/discussions/${discussion.id}`}>
      <Card 
        className="hover-elevate overflow-visible cursor-pointer animate-fade-in" 
        data-testid={`discussion-card-${discussion.id}`}
      >
        <CardContent className="p-4">
          <div className="flex items-start gap-4">
            <div 
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); navigate(`/members/${author.id}`); }}
              className="cursor-pointer"
            >
              <Avatar className="h-10 w-10 shrink-0 hover-elevate">
                <AvatarImage src={author.avatar || undefined} />
                <AvatarFallback className="bg-secondary text-secondary-foreground font-semibold text-sm">
                  {author.displayName.split(" ").map(n => n[0]).join("")}
                </AvatarFallback>
              </Avatar>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                {discussion.isPinned && (
                  <Pin className="h-3.5 w-3.5 text-primary shrink-0" />
                )}
                <h3 className="font-semibold text-base line-clamp-1" data-testid="text-discussion-title">
                  {discussion.title}
                </h3>
              </div>

              <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                {discussion.content}
              </p>

              <div className="flex items-center gap-4 flex-wrap">
                {discussion.category && (
                  <Badge 
                    variant="outline" 
                    className="text-xs text-secondary border-secondary/30"
                  >
                    {discussion.category}
                  </Badge>
                )}
                
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5" />
                    {discussion.repliesCount || 0} replies
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatTimeAgo(discussion.lastActivityAt)}
                  </span>
                </div>

                <span 
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); navigate(`/members/${author.id}`); }}
                  className="text-xs text-muted-foreground ml-auto hidden sm:block hover:underline cursor-pointer"
                >
                  by {author.displayName}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
