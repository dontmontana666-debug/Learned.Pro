import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { 
  Breadcrumb, 
  BreadcrumbList, 
  BreadcrumbItem, 
  BreadcrumbLink, 
  BreadcrumbSeparator, 
  BreadcrumbPage 
} from "@/components/ui/breadcrumb";
import { ArrowLeft, Heart, MessageCircle, Share2, Bookmark, Send, Home } from "lucide-react";
import type { Post, User, Comment } from "@shared/schema";

interface PostWithAuthor extends Post {
  author: User;
}

export default function PostDetail() {
  const { id } = useParams<{ id: string }>();

  const { data: post, isLoading, error } = useQuery<PostWithAuthor>({
    queryKey: ["/api/posts", id],
    enabled: !!id,
  });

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

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Skeleton className="h-9 w-24" />
        </div>
        <Card>
          <CardHeader className="flex flex-row items-start gap-4 space-y-0">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-32" />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-24 w-full" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-16" />
              <Skeleton className="h-6 w-16" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/">
            <Button variant="ghost" className="gap-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              Back to Feed
            </Button>
          </Link>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <h2 className="text-xl font-semibold mb-2">Post not found</h2>
            <p className="text-muted-foreground mb-4">
              The post you're looking for doesn't exist or has been removed.
            </p>
            <Link href="/">
              <Button data-testid="button-go-home">Go to Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const author = post.author;

  return (
    <div className="max-w-3xl mx-auto">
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
              <BreadcrumbLink asChild>
                <Link href="/">Feed</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{post.title || "Post"}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <Link href="/">
          <Button variant="ghost" className="gap-2" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
            Back to Feed
          </Button>
        </Link>
      </div>

      <Card className="mb-6" data-testid={`post-detail-${post.id}`}>
        <CardHeader className="flex flex-row items-start gap-4 space-y-0 pb-4">
          <Link href={`/members/${author.id}`}>
            <Avatar className="h-12 w-12 cursor-pointer">
              <AvatarImage src={author.avatar || undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                {author.displayName.split(" ").map(n => n[0]).join("")}
              </AvatarFallback>
            </Avatar>
          </Link>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Link href={`/members/${author.id}`}>
                <h4 className="font-semibold cursor-pointer hover:underline" data-testid="text-author-name">
                  {author.displayName}
                </h4>
              </Link>
              <span className="text-muted-foreground text-sm">@{author.username}</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              {author.role && author.role !== "member" && (
                <Badge variant="secondary" className="text-xs">
                  {author.role}
                </Badge>
              )}
              <span className="text-muted-foreground text-sm">{formatTimeAgo(post.createdAt)}</span>
            </div>
          </div>
          <Button variant="ghost" size="icon" data-testid="button-bookmark">
            <Bookmark className="h-5 w-5" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {post.title && (
            <h1 className="text-xl font-heading font-bold" data-testid="text-post-title">
              {post.title}
            </h1>
          )}

          <div className="prose prose-sm max-w-none text-foreground" data-testid="text-post-content">
            {post.content.split("\n").map((paragraph, idx) => (
              <p key={idx} className="mb-3">{paragraph}</p>
            ))}
          </div>

          {post.tags && post.tags.length > 0 && (
            <div className="flex gap-2 flex-wrap pt-2">
              {post.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          <div className="flex items-center gap-4 pt-4 border-t border-border">
            <Button variant="ghost" size="sm" className="gap-2" data-testid="button-like">
              <Heart className="h-4 w-4" />
              <span>{post.likesCount || 0}</span>
            </Button>
            <Button variant="ghost" size="sm" className="gap-2" data-testid="button-comments">
              <MessageCircle className="h-4 w-4" />
              <span>{post.commentsCount || 0}</span>
            </Button>
            <Button variant="ghost" size="sm" className="gap-2" data-testid="button-share">
              <Share2 className="h-4 w-4" />
              Share
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="font-semibold">Comments ({post.commentsCount || 0})</h3>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-secondary text-secondary-foreground text-sm">
                Y
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 flex gap-2">
              <Textarea
                placeholder="Write a comment..."
                className="min-h-20 resize-none"
                data-testid="input-comment"
              />
              <Button size="icon" data-testid="button-submit-comment">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {(!post.commentsCount || post.commentsCount === 0) && (
            <div className="text-center py-8 text-muted-foreground">
              <MessageCircle className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p>No comments yet. Be the first to share your thoughts!</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
