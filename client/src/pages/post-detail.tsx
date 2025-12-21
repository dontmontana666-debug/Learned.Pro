import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { useState } from "react";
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
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from "@/components/ui/drawer";
import { ArrowLeft, Heart, MessageCircle, Share2, Bookmark, Send, Home, Copy, Check, ExternalLink, Link as LinkIcon, MessageSquare } from "lucide-react";
import { SiWhatsapp, SiTelegram, SiViber } from "react-icons/si";
import { VideoPlayer, isEmbedVideo } from "@/components/VideoPlayer";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Post, User, Comment } from "@shared/schema";

const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.ogg', '.avi', '.mkv', '.m4v'];

function isVideoFile(url: string): boolean {
  if (!url) return false;
  const lowerUrl = url.toLowerCase();
  return VIDEO_EXTENSIONS.some(ext => lowerUrl.includes(ext));
}

interface CommentWithAuthor extends Comment {
  author: User | null;
}

interface PostWithAuthor extends Post {
  author: User;
  comments?: CommentWithAuthor[];
}

export default function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [commentText, setCommentText] = useState("");
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data: post, isLoading, error } = useQuery<PostWithAuthor>({
    queryKey: ["/api/posts", id],
    enabled: !!id,
  });

  const { data: interactions } = useQuery<Record<string, { isLiked: boolean; isBookmarked: boolean }>>({
    queryKey: ["/api/posts/interactions"],
  });

  const isLiked = id && interactions ? interactions[id]?.isLiked ?? false : false;
  const likesCount = post?.likesCount || 0;

  const likeMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/posts/${id}/like`, {
        userId: "user-1",
      });
      return response.json();
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["/api/posts/interactions"] });
      await queryClient.cancelQueries({ queryKey: ["/api/posts", id] });
      
      const previousInteractions = queryClient.getQueryData<Record<string, { isLiked: boolean; isBookmarked: boolean }>>(["/api/posts/interactions"]);
      const previousPost = queryClient.getQueryData<PostWithAuthor>(["/api/posts", id]);
      
      if (previousInteractions && id) {
        const currentIsLiked = previousInteractions[id]?.isLiked ?? false;
        queryClient.setQueryData(["/api/posts/interactions"], {
          ...previousInteractions,
          [id]: { ...previousInteractions[id], isLiked: !currentIsLiked },
        });
      }
      
      if (previousPost) {
        const currentIsLiked = previousInteractions?.[id]?.isLiked ?? false;
        queryClient.setQueryData(["/api/posts", id], {
          ...previousPost,
          likesCount: (previousPost.likesCount || 0) + (currentIsLiked ? -1 : 1),
        });
      }
      
      return { previousInteractions, previousPost };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousInteractions) {
        queryClient.setQueryData(["/api/posts/interactions"], context.previousInteractions);
      }
      if (context?.previousPost) {
        queryClient.setQueryData(["/api/posts", id], context.previousPost);
      }
      toast({
        title: "Error",
        description: "Failed to like post. Please try again.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/posts/interactions"] });
    },
  });

  const handleLike = () => {
    likeMutation.mutate();
  };

  const commentMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest("POST", `/api/posts/${id}/comments`, {
        content,
        authorId: "user-1", // Current user
      });
      return response.json();
    },
    onSuccess: () => {
      setCommentText("");
      queryClient.invalidateQueries({ queryKey: ["/api/posts", id] });
      toast({
        title: "Comment added",
        description: "Your comment has been posted.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to post comment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmitComment = () => {
    if (!commentText.trim()) {
      toast({
        title: "Empty comment",
        description: "Please write something before posting.",
        variant: "destructive",
      });
      return;
    }
    commentMutation.mutate(commentText);
  };

  const handleShare = () => {
    setShareDialogOpen(true);
  };

  const copyPermalink = () => {
    const url = `${window.location.origin}/posts/${id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Link copied",
      description: "Post link copied to clipboard.",
    });
  };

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
  const comments = post.comments || [];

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

      <article className="border-b border-border mb-6" data-testid={`post-detail-${post.id}`}>
        <div className="px-4 py-3">
          <div className="flex gap-3">
            <Link href={`/members/${author.id}`}>
              <Avatar className="h-12 w-12 cursor-pointer shrink-0">
                <AvatarImage src={author.avatar || undefined} />
                <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                  {author.displayName.split(" ").map(n => n[0]).join("")}
                </AvatarFallback>
              </Avatar>
            </Link>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1 flex-wrap">
                <Link href={`/members/${author.id}`}>
                  <span className="font-bold hover:underline cursor-pointer" data-testid="text-author-name">
                    {author.displayName}
                  </span>
                </Link>
                {author.role && author.role !== "member" && (
                  <Badge variant="secondary" className="text-xs px-1.5 py-0">
                    {author.role}
                  </Badge>
                )}
                <span className="text-muted-foreground text-sm">@{author.username}</span>
                <span className="text-muted-foreground text-sm">·</span>
                <span className="text-muted-foreground text-sm">{formatTimeAgo(post.createdAt)}</span>
              </div>

              <div className="mt-3 space-y-3">
                {post.title && (
                  <h1 className="text-xl font-bold" data-testid="text-post-title">
                    {post.title}
                  </h1>
                )}

                <div className="text-foreground text-[15px] leading-normal" data-testid="text-post-content">
                  {post.content.split("\n").map((paragraph, idx) => (
                    <p key={idx} className="mb-2">{paragraph}</p>
                  ))}
                </div>

                {post.imageUrl && (
                  <div className="rounded-xl overflow-hidden border border-border">
                    {isVideoFile(post.imageUrl) ? (
                      <VideoPlayer 
                        src={post.imageUrl} 
                        data-testid="video-post-attachment"
                      />
                    ) : (
                      <img 
                        src={post.imageUrl} 
                        alt="Post attachment" 
                        className="w-full object-contain max-h-[500px]"
                        data-testid="img-post-attachment"
                      />
                    )}
                  </div>
                )}

                {post.linkUrl && (
                  isEmbedVideo(post.linkUrl) ? (
                    <div className="rounded-xl overflow-hidden border border-border">
                      <VideoPlayer 
                        src={post.linkUrl} 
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
                  )
                )}

                {post.tags && post.tags.length > 0 && (
                  <div className="flex gap-2 flex-wrap">
                    {post.tags.map((tag) => (
                      <span key={tag} className="text-sm text-primary hover:underline cursor-pointer">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className={`gap-2 ${isLiked ? 'text-red-500' : 'text-muted-foreground'}`}
                  onClick={handleLike}
                  disabled={likeMutation.isPending}
                  aria-label={isLiked ? "Unlike post" : "Like post"}
                  data-testid="button-like"
                >
                  <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                  <span>{likesCount}</span>
                </Button>

                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="gap-2 text-muted-foreground"
                  aria-label="View comments"
                  data-testid="button-comments"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{comments.length}</span>
                </Button>

                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="gap-2 text-muted-foreground ml-auto"
                  onClick={handleShare}
                  aria-label="Share post"
                  data-testid="button-share"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Share</span>
                </Button>

                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="gap-2 text-muted-foreground"
                  aria-label="Save post"
                  data-testid="button-bookmark"
                >
                  <Bookmark className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </article>

      <Card>
        <CardHeader>
          <h3 className="font-semibold">Comments ({comments.length})</h3>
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
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                data-testid="input-comment"
              />
              <Button 
                size="icon" 
                onClick={handleSubmitComment}
                disabled={commentMutation.isPending}
                data-testid="button-submit-comment"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {comments.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <MessageCircle className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p>No comments yet. Be the first to share your thoughts!</p>
            </div>
          )}

          {comments.length > 0 && (
            <div className="space-y-4 pt-4 border-t">
              {comments.map((comment) => (
                <div key={comment.id} className="flex gap-3" data-testid={`comment-${comment.id}`}>
                  <Link href={comment.author ? `/members/${comment.author.id}` : "#"}>
                    <Avatar className="h-9 w-9 cursor-pointer">
                      <AvatarImage src={comment.author?.avatar || undefined} />
                      <AvatarFallback className="bg-secondary text-secondary-foreground text-sm">
                        {comment.author?.displayName?.split(" ").map(n => n[0]).join("") || "?"}
                      </AvatarFallback>
                    </Avatar>
                  </Link>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Link href={comment.author ? `/members/${comment.author.id}` : "#"}>
                        <span className="font-semibold text-sm hover:underline cursor-pointer">
                          {comment.author?.displayName || "Unknown User"}
                        </span>
                      </Link>
                      <span className="text-muted-foreground text-xs">
                        {formatTimeAgo(comment.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm mt-1">{comment.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Drawer open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DrawerContent className="max-h-[85vh]">
          <div className="mx-auto w-full max-w-md">
            <DrawerHeader className="text-left">
              <DrawerTitle>Share to</DrawerTitle>
              <DrawerDescription>Choose how you want to share this post</DrawerDescription>
            </DrawerHeader>
            <div className="px-4 pb-6">
              <div className="flex gap-6 overflow-x-auto py-4 scrollbar-hide">
                <button
                  onClick={copyPermalink}
                  className="flex flex-col items-center gap-2 min-w-[64px]"
                  data-testid="button-copy-link"
                >
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${copied ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                    {copied ? <Check className="h-6 w-6" /> : <LinkIcon className="h-6 w-6" />}
                  </div>
                  <span className="text-xs text-center">{copied ? "Copied!" : "Copy link"}</span>
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(post?.title + ' ' + window.location.origin + '/posts/' + id)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2 min-w-[64px]"
                  data-testid="button-share-whatsapp"
                >
                  <div className="w-14 h-14 rounded-full bg-[#25D366] flex items-center justify-center">
                    <SiWhatsapp className="h-6 w-6 text-white" />
                  </div>
                  <span className="text-xs text-center">WhatsApp</span>
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(window.location.origin + '/posts/' + id)}&text=${encodeURIComponent(post?.title || '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2 min-w-[64px]"
                  data-testid="button-share-telegram"
                >
                  <div className="w-14 h-14 rounded-full bg-[#0088cc] flex items-center justify-center">
                    <SiTelegram className="h-6 w-6 text-white" />
                  </div>
                  <span className="text-xs text-center">Telegram</span>
                </a>
                <button
                  onClick={() => {
                    const viberUrl = `viber://share?text=${encodeURIComponent(post?.title + ' ' + window.location.origin + '/posts/' + id)}`;
                    window.location.href = viberUrl;
                    setTimeout(() => {
                      if (document.hidden === false) {
                        toast({
                          title: "Viber not found",
                          description: "Viber app is not installed on this device",
                          variant: "destructive",
                        });
                      }
                    }, 500);
                  }}
                  className="flex flex-col items-center gap-2 min-w-[64px]"
                  data-testid="button-share-viber"
                >
                  <div className="w-14 h-14 rounded-full bg-[#7360F2] flex items-center justify-center">
                    <SiViber className="h-6 w-6 text-white" />
                  </div>
                  <span className="text-xs text-center">Viber</span>
                </button>
                <a
                  href={`sms:?body=${encodeURIComponent(post?.title + ' ' + window.location.origin + '/posts/' + id)}`}
                  className="flex flex-col items-center gap-2 min-w-[64px]"
                  data-testid="button-share-sms"
                >
                  <div className="w-14 h-14 rounded-full bg-[#FF6B35] flex items-center justify-center">
                    <MessageSquare className="h-6 w-6 text-white" />
                  </div>
                  <span className="text-xs text-center">Messages</span>
                </a>
              </div>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
