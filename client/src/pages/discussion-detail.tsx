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
import { ArrowLeft, MessageSquare, Pin, Clock, ThumbsUp, Send, Reply, Home } from "lucide-react";
import type { Discussion, User, Comment } from "@shared/schema";

interface CommentWithAuthor extends Comment {
  author?: User;
}

interface DiscussionWithDetails extends Discussion {
  author: User;
  comments: CommentWithAuthor[];
}

export default function DiscussionDetail() {
  const { id } = useParams<{ id: string }>();

  const { data: discussion, isLoading, error } = useQuery<DiscussionWithDetails>({
    queryKey: ["/api/discussions", id],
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
          <Skeleton className="h-9 w-32" />
        </div>
        <Card className="mb-6">
          <CardHeader className="flex flex-row items-start gap-4 space-y-0">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-40" />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !discussion) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/discussions">
            <Button variant="ghost" className="gap-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              Back to Discussions
            </Button>
          </Link>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <h2 className="text-xl font-semibold mb-2">Discussion not found</h2>
            <p className="text-muted-foreground mb-4">
              The discussion you're looking for doesn't exist or has been removed.
            </p>
            <Link href="/discussions">
              <Button data-testid="button-go-discussions">Browse Discussions</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const author = discussion.author;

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
                <Link href="/discussions">Discussions</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{discussion.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <Link href="/discussions">
          <Button variant="ghost" className="gap-2" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
            Back to Discussions
          </Button>
        </Link>
      </div>

      <Card className="mb-6" data-testid={`discussion-detail-${discussion.id}`}>
        <CardHeader className="flex flex-row items-start gap-4 space-y-0 pb-4">
          <Link href={`/members/${author.id}`}>
            <Avatar className="h-12 w-12 cursor-pointer">
              <AvatarImage src={author.avatar || undefined} />
              <AvatarFallback className="bg-secondary text-secondary-foreground font-semibold">
                {author.displayName.split(" ").map(n => n[0]).join("")}
              </AvatarFallback>
            </Avatar>
          </Link>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {discussion.isPinned && (
                <Pin className="h-4 w-4 text-primary shrink-0" />
              )}
              <h1 className="text-xl font-heading font-bold" data-testid="text-discussion-title">
                {discussion.title}
              </h1>
            </div>
            <div className="flex items-center gap-3 flex-wrap text-sm">
              <Link href={`/members/${author.id}`}>
                <span className="font-medium cursor-pointer hover:underline" data-testid="text-author-name">
                  {author.displayName}
                </span>
              </Link>
              <span className="text-muted-foreground">@{author.username}</span>
              {author.role && author.role !== "member" && (
                <Badge variant="secondary" className="text-xs">
                  {author.role}
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="prose prose-sm max-w-none text-foreground" data-testid="text-discussion-content">
            {discussion.content.split("\n").map((paragraph, idx) => (
              <p key={idx} className="mb-3">{paragraph}</p>
            ))}
          </div>

          <div className="flex items-center gap-4 flex-wrap pt-4 border-t border-border text-sm text-muted-foreground">
            {discussion.category && (
              <Badge variant="outline" className="text-xs">
                {discussion.category}
              </Badge>
            )}
            <div className="flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4" />
              <span>{discussion.repliesCount || 0} replies</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              <span>{formatTimeAgo(discussion.createdAt)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <h3 className="font-semibold">Replies ({discussion.repliesCount || 0})</h3>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex gap-3">
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-secondary text-secondary-foreground text-sm">
                Y
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 flex gap-2">
              <Textarea
                placeholder="Write a reply..."
                className="min-h-24 resize-none"
                data-testid="input-reply"
              />
              <Button size="icon" data-testid="button-submit-reply">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {discussion.comments && discussion.comments.length > 0 ? (
            <div className="space-y-4 pt-4 border-t border-border">
              {discussion.comments.map((comment) => (
                <div key={comment.id} className="flex gap-3" data-testid={`comment-${comment.id}`}>
                  <Link href={comment.author ? `/members/${comment.author.id}` : "#"}>
                    <Avatar className="h-9 w-9 shrink-0 cursor-pointer">
                      <AvatarImage src={comment.author?.avatar || undefined} />
                      <AvatarFallback className="bg-muted text-muted-foreground text-sm">
                        {comment.author?.displayName?.split(" ").map(n => n[0]).join("") || "U"}
                      </AvatarFallback>
                    </Avatar>
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <Link href={comment.author ? `/members/${comment.author.id}` : "#"}>
                        <span className="font-medium text-sm cursor-pointer hover:underline">
                          {comment.author?.displayName || "Unknown User"}
                        </span>
                      </Link>
                      <span className="text-xs text-muted-foreground">
                        {formatTimeAgo(comment.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{comment.content}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <Button variant="ghost" size="sm" className="h-7 gap-1.5 text-xs" data-testid="button-like-comment">
                        <ThumbsUp className="h-3 w-3" />
                        <span>{comment.likesCount || 0}</span>
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 gap-1.5 text-xs" data-testid="button-reply-comment">
                        <Reply className="h-3 w-3" />
                        Reply
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p>No replies yet. Start the conversation!</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
