import { Link } from "wouter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, MessageCircle, Share2, Bookmark } from "lucide-react";
import type { Post, User } from "@shared/schema";

interface PostCardProps {
  post: Post;
  author: User;
}

export function PostCard({ post, author }: PostCardProps) {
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
    <Card className="hover-elevate overflow-visible animate-fade-in" data-testid={`post-card-${post.id}`}>
      <CardHeader className="flex flex-row items-start gap-4 space-y-0 pb-3">
        <Avatar className="h-10 w-10">
          <AvatarImage src={author.avatar || undefined} />
          <AvatarFallback className="bg-primary text-primary-foreground font-semibold text-sm">
            {author.displayName.split(" ").map(n => n[0]).join("")}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-semibold text-sm" data-testid="text-author-name">{author.displayName}</h4>
            <span className="text-muted-foreground text-xs">@{author.username}</span>
            <span className="text-muted-foreground text-xs">·</span>
            <span className="text-muted-foreground text-xs">{formatTimeAgo(post.createdAt)}</span>
          </div>
          {author.role && author.role !== "member" && (
            <Badge variant="secondary" className="mt-1 text-xs">
              {author.role}
            </Badge>
          )}
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" data-testid="button-bookmark">
          <Bookmark className="h-4 w-4" />
        </Button>
      </CardHeader>
      
      <Link href={`/posts/${post.id}`}>
        <CardContent className="pb-3 cursor-pointer">
          {post.title && (
            <h3 className="font-heading font-semibold text-lg mb-2" data-testid="text-post-title">{post.title}</h3>
          )}
          <p className="text-foreground/90 leading-relaxed whitespace-pre-wrap line-clamp-4">
            {post.content}
          </p>
          {post.tags && post.tags.length > 0 && (
            <div className="flex gap-2 mt-3 flex-wrap">
              {post.tags.map((tag, index) => (
                <Badge 
                  key={index} 
                  variant="outline" 
                  className="text-xs bg-accent/10 text-accent-foreground border-accent/20"
                >
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Link>

      <CardFooter className="flex items-center gap-1 pt-0 border-t border-card-border">
        <Button 
          variant="ghost" 
          size="sm" 
          className="gap-2 text-muted-foreground hover:text-primary"
          data-testid="button-like"
        >
          <Heart className="h-4 w-4" />
          <span className="text-sm">{post.likesCount || 0}</span>
        </Button>
        <Button 
          variant="ghost" 
          size="sm" 
          className="gap-2 text-muted-foreground hover:text-secondary"
          data-testid="button-comment"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="text-sm">{post.commentsCount || 0}</span>
        </Button>
        <Button 
          variant="ghost" 
          size="sm" 
          className="gap-2 text-muted-foreground hover:text-brand-teal ml-auto"
          data-testid="button-share"
        >
          <Share2 className="h-4 w-4" />
          <span className="text-sm">Share</span>
        </Button>
      </CardFooter>
    </Card>
  );
}
