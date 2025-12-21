import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart, MessageCircle, Share2, Bookmark } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { VideoPlayer, isEmbedVideo } from "@/components/VideoPlayer";
import type { Post, User } from "@shared/schema";

const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.ogg', '.avi', '.mkv', '.m4v'];

function isVideoUrl(url: string): boolean {
  if (!url) return false;
  const lowerUrl = url.toLowerCase();
  return VIDEO_EXTENSIONS.some(ext => lowerUrl.includes(ext)) || isEmbedVideo(url);
}

interface PostCardProps {
  post: Post & { author?: User };
  author?: User;
  isLiked?: boolean;
  isBookmarked?: boolean;
  isPinned?: boolean;
}

interface LikeResponse {
  liked: boolean;
  likesCount: number;
}

interface BookmarkResponse {
  bookmarked: boolean;
}

const CURRENT_USER_ID = "user-1";

export function PostCard({ post, author, isLiked = false, isBookmarked = false, isPinned = false }: PostCardProps) {
  const displayAuthor = author || post.author;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [optimisticLiked, setOptimisticLiked] = useState(isLiked);
  const [optimisticLikesCount, setOptimisticLikesCount] = useState(post.likesCount || 0);
  const [optimisticBookmarked, setOptimisticBookmarked] = useState(isBookmarked);

  const likeMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/posts/${post.id}/like`, { userId: CURRENT_USER_ID });
      return response.json() as Promise<LikeResponse>;
    },
    onMutate: async () => {
      const wasLiked = optimisticLiked;
      setOptimisticLiked(!wasLiked);
      setOptimisticLikesCount(prev => wasLiked ? prev - 1 : prev + 1);
      return { wasLiked, previousCount: optimisticLikesCount };
    },
    onSuccess: (data) => {
      setOptimisticLiked(data.liked);
      setOptimisticLikesCount(data.likesCount);
      toast({
        title: data.liked ? "Post liked" : "Like removed",
        description: data.liked ? "You liked this post" : "You removed your like",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
    },
    onError: (_, __, context) => {
      if (context) {
        setOptimisticLiked(context.wasLiked);
        setOptimisticLikesCount(context.previousCount);
      }
      toast({
        title: "Error",
        description: "Failed to update like. Please try again.",
        variant: "destructive",
      });
    },
  });

  const bookmarkMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/posts/${post.id}/bookmark`, { userId: CURRENT_USER_ID });
      return response.json() as Promise<BookmarkResponse>;
    },
    onMutate: async () => {
      const wasBookmarked = optimisticBookmarked;
      setOptimisticBookmarked(!wasBookmarked);
      return { wasBookmarked };
    },
    onSuccess: (data) => {
      setOptimisticBookmarked(data.bookmarked);
      toast({
        title: data.bookmarked ? "Post saved" : "Bookmark removed",
        description: data.bookmarked ? "Post added to your bookmarks" : "Post removed from your bookmarks",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/posts/interactions"] });
    },
    onError: (_, __, context) => {
      if (context) {
        setOptimisticBookmarked(context.wasBookmarked);
      }
      toast({
        title: "Error",
        description: "Failed to update bookmark. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleLike = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!likeMutation.isPending) {
      likeMutation.mutate();
    }
  };

  const handleComment = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setLocation(`/posts/${post.id}`);
  };

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!bookmarkMutation.isPending) {
      bookmarkMutation.mutate();
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const postUrl = `${window.location.origin}/posts/${post.id}`;
    try {
      await navigator.clipboard.writeText(postUrl);
      toast({
        title: "Link copied!",
        description: "Link copied to clipboard!",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to copy link. Please try again.",
        variant: "destructive",
      });
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return date.toLocaleDateString();
  };

  const formatCount = (count: number): string => {
    if (count >= 1000000) {
      return (count / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    }
    if (count >= 1000) {
      return (count / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    }
    return count.toString();
  };

  return (
    <article 
      className="border-b border-border px-4 py-3 hover:bg-muted/30 transition-colors cursor-pointer"
      data-testid={`post-card-${post.id}`}
    >
      <div className="flex gap-3">
        {displayAuthor && (
          <Link href={`/members/${displayAuthor.id}`} onClick={(e) => e.stopPropagation()}>
            <Avatar className="h-10 w-10 shrink-0 cursor-pointer">
              <AvatarImage src={displayAuthor.avatar || undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground font-semibold text-sm">
                {displayAuthor.displayName?.split(" ").map(n => n[0]).join("") || "?"}
              </AvatarFallback>
            </Avatar>
          </Link>
        )}
        
        <div className="flex-1 min-w-0">
          <Link href={`/posts/${post.id}`} className="block">
            <div className="flex items-center gap-1 flex-wrap">
              {displayAuthor && (
                <>
                  <span 
                    className="font-bold text-sm hover:underline" 
                    data-testid="text-author-name"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setLocation(`/members/${displayAuthor.id}`);
                    }}
                  >
                    {displayAuthor.displayName}
                  </span>
                  {displayAuthor.role && displayAuthor.role !== "member" && (
                    <Badge variant="secondary" className="text-xs px-1.5 py-0">
                      {displayAuthor.role}
                    </Badge>
                  )}
                  <span className="text-muted-foreground text-sm">@{displayAuthor.username}</span>
                  <span className="text-muted-foreground text-sm">·</span>
                  <span className="text-muted-foreground text-sm">{formatTimeAgo(post.createdAt)}</span>
                </>
              )}
            </div>

            <div className="mt-1">
              {post.title && (
                <h3 className="font-semibold text-base mb-1" data-testid="text-post-title">{post.title}</h3>
              )}
              <p className="text-foreground leading-normal whitespace-pre-wrap text-[15px]">
                {post.content}
              </p>
            </div>

            {post.imageUrl && (
              <div 
                className="mt-3 rounded-xl overflow-hidden border border-border" 
                onClick={(e) => e.stopPropagation()}
              >
                {isVideoUrl(post.imageUrl) ? (
                  <VideoPlayer 
                    src={post.imageUrl} 
                    className="max-h-[350px] w-full"
                    data-testid="video-post-attachment"
                  />
                ) : (
                  <img 
                    src={post.imageUrl} 
                    alt="Post attachment" 
                    className="max-h-[350px] w-full object-cover"
                    data-testid="img-post-attachment"
                  />
                )}
              </div>
            )}

            {post.linkUrl && (
              <div className="mt-3" onClick={(e) => e.stopPropagation()}>
                {isEmbedVideo(post.linkUrl) ? (
                  <div className="rounded-xl overflow-hidden border border-border">
                    <VideoPlayer 
                      src={post.linkUrl} 
                      className="max-h-[350px] w-full"
                      data-testid="video-embed-attachment"
                    />
                  </div>
                ) : (
                  <a 
                    href={post.linkUrl} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-sm text-primary hover:underline block truncate"
                    data-testid="link-post-attachment"
                  >
                    {post.linkUrl}
                  </a>
                )}
              </div>
            )}

            {post.tags && post.tags.length > 0 && (
              <div className="flex gap-2 mt-2 flex-wrap">
                {post.tags.map((tag, index) => (
                  <span 
                    key={index} 
                    className="text-sm text-primary hover:underline cursor-pointer"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </Link>

          <div className="flex items-center gap-1 mt-3">
            <Button 
              variant="ghost" 
              size="sm" 
              className={`gap-1.5 ${optimisticLiked ? 'text-red-500' : 'text-muted-foreground'}`}
              onClick={handleLike}
              disabled={likeMutation.isPending}
              aria-label={optimisticLiked ? "Unlike post" : "Like post"}
              data-testid="button-like"
            >
              <Heart className={`h-4 w-4 ${optimisticLiked ? 'fill-current' : ''}`} />
              <span className="text-sm">{formatCount(optimisticLikesCount)}</span>
            </Button>

            <Button 
              variant="ghost" 
              size="sm" 
              className="gap-1.5 text-muted-foreground"
              onClick={handleComment}
              aria-label="Comment on post"
              data-testid="button-comment"
            >
              <MessageCircle className="h-4 w-4" />
              <span className="text-sm">{formatCount(post.commentsCount || 0)}</span>
            </Button>

            <Button 
              variant="ghost" 
              size="sm" 
              className="gap-1.5 text-muted-foreground ml-auto"
              onClick={handleShare}
              aria-label="Share post"
              data-testid="button-share"
            >
              <Share2 className="h-4 w-4" />
            </Button>

            <Button 
              variant="ghost" 
              size="sm" 
              className={`gap-1.5 ${optimisticBookmarked ? 'text-primary' : 'text-muted-foreground'}`}
              onClick={handleBookmark}
              disabled={bookmarkMutation.isPending}
              aria-label={optimisticBookmarked ? "Remove bookmark" : "Save post"}
              data-testid="button-bookmark"
            >
              <Bookmark className={`h-4 w-4 ${optimisticBookmarked ? 'fill-current' : ''}`} />
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
