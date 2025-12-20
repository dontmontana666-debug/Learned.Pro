import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { PostCard } from "@/components/post-card";
import { CreatePostForm } from "@/components/create-post-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, Users, BookOpen, Award, X, UserPlus } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useCommunity } from "@/contexts/community-context";
import type { Post, User } from "@shared/schema";

interface PostWithAuthor extends Post {
  author: User;
}

interface PostInteractions {
  [postId: string]: {
    isLiked: boolean;
    isBookmarked: boolean;
  };
}

export default function Home() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const selectedTopic = searchParams.get("topic") || "";
  
  const { selectedCommunityId, memberships, selectedCommunity } = useCommunity();
  const hasMembership = memberships && memberships.length > 0;
  const activeCommunityId = selectedCommunityId || (memberships?.[0]?.communityId || "");
  
  const { data: posts, isLoading } = useQuery<PostWithAuthor[]>({
    queryKey: ["/api/posts", selectedCommunityId, selectedTopic],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedTopic) params.append("tag", selectedTopic);
      if (selectedCommunityId) params.append("communityId", selectedCommunityId);
      const queryString = params.toString();
      const url = queryString ? `/api/posts?${queryString}` : "/api/posts";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch posts");
      return response.json();
    },
  });

  const { data: interactions } = useQuery<PostInteractions>({
    queryKey: ["/api/posts/interactions"],
  });

  const { data: stats } = useQuery<{
    totalMembers: number;
    totalClasses: number;
    totalPosts: number;
    activeToday: number;
  }>({
    queryKey: ["/api/stats"],
  });

  const createPostMutation = useMutation({
    mutationFn: async (data: { 
      title?: string; 
      content: string; 
      tags?: string[];
      privacyLevel?: string;
      excludedUserIds?: string[];
      taggedUserIds?: string[];
      imageUrl?: string;
      linkUrl?: string;
    }) => {
      const postData = {
        ...data,
        communityId: activeCommunityId,
        authorId: "user-1",
        type: "post",
        createdAt: new Date().toISOString(),
        privacyLevel: data.privacyLevel || "public",
        excludedUserIds: data.excludedUserIds || [],
        taggedUserIds: data.taggedUserIds || [],
        imageUrl: data.imageUrl || null,
        linkUrl: data.linkUrl || null,
      };
      const response = await apiRequest("POST", "/api/posts", postData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Post created",
        description: "Your post has been shared with the community.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create post. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCreatePost = (data: { 
    title?: string; 
    content: string; 
    tags?: string[];
    privacyLevel?: string;
    excludedUserIds?: string[];
    taggedUserIds?: string[];
    imageUrl?: string;
    linkUrl?: string;
  }) => {
    createPostMutation.mutate(data);
  };

  const trendingTopics = [
    { name: "Web Development", tag: "web-development", count: 124 },
    { name: "Machine Learning", tag: "machine-learning", count: 89 },
    { name: "English Speaking", tag: "english", count: 76 },
    { name: "Mobile Apps", tag: "mobile", count: 54 },
    { name: "Data Science", tag: "data-science", count: 42 },
  ];

  const handleTopicClick = (tag: string) => {
    if (selectedTopic === tag) {
      setLocation("/");
    } else {
      setLocation(`/?topic=${encodeURIComponent(tag)}`);
    }
  };

  const clearTopicFilter = () => {
    setLocation("/");
  };

  return (
    <div className="flex gap-6 max-w-7xl mx-auto">
      <div className="flex-1 min-w-0 space-y-5">
        <div className="mb-6">
          <h1 className="font-heading text-2xl font-bold mb-1">
            {selectedCommunity ? selectedCommunity.name : "Community Feed"}
          </h1>
          <p className="text-muted-foreground">
            {selectedCommunity 
              ? `Posts from ${selectedCommunity.name}`
              : "Stay updated with the latest posts from your communities"
            }
          </p>
        </div>

        {selectedTopic && (
          <div className="flex items-center gap-2 mb-4">
            <span className="text-sm text-muted-foreground">Showing posts tagged:</span>
            <Badge variant="secondary" className="gap-1.5">
              {selectedTopic}
              <button 
                onClick={clearTopicFilter}
                className="ml-1"
                data-testid="button-clear-topic"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          </div>
        )}

        {hasMembership ? (
          <CreatePostForm
            onSubmit={handleCreatePost}
            isLoading={createPostMutation.isPending}
          />
        ) : (
          <Card className="bg-muted/50 border-dashed" data-testid="join-community-card">
            <CardContent className="flex flex-col items-center justify-center py-8 text-center">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <UserPlus className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-heading font-semibold text-lg mb-2">Join a Community</h3>
              <p className="text-muted-foreground text-sm max-w-md">
                Join a community to create posts, share classes, and participate in discussions with other learners.
              </p>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="space-y-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : posts && posts.length > 0 ? (
          <div className="space-y-5">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                author={post.author}
                isLiked={interactions?.[post.id]?.isLiked ?? false}
                isBookmarked={interactions?.[post.id]?.isBookmarked ?? false}
              />
            ))}
          </div>
        ) : (
          <Card className="text-center py-12" data-testid="empty-state-posts">
            <CardContent>
              <div className="flex flex-col items-center gap-3">
                <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
                  <TrendingUp className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-heading font-semibold text-lg" data-testid="text-no-posts">No posts yet</h3>
                <p className="text-muted-foreground text-sm max-w-md">
                  {selectedTopic 
                    ? "No posts match this topic. Try selecting a different topic or clear the filter."
                    : selectedCommunity
                    ? `Be the first to share something with ${selectedCommunity.name}!`
                    : "Be the first to share something with the community!"}
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <aside className="hidden lg:block w-80 shrink-0 space-y-5">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Community Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="h-4 w-4" />
                <span>Members</span>
              </div>
              <span className="font-semibold">{stats?.totalMembers?.toLocaleString() || "0"}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <BookOpen className="h-4 w-4" />
                <span>Classes</span>
              </div>
              <span className="font-semibold">{stats?.totalClasses || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <TrendingUp className="h-4 w-4" />
                <span>Posts</span>
              </div>
              <span className="font-semibold">{stats?.totalPosts || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Award className="h-4 w-4" />
                <span>Active Today</span>
              </div>
              <span className="font-semibold text-green-600">{stats?.activeToday || 0}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Trending Topics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {trendingTopics.map((topic) => (
                <Badge
                  key={topic.tag}
                  variant={selectedTopic === topic.tag ? "default" : "secondary"}
                  className="cursor-pointer"
                  onClick={() => handleTopicClick(topic.tag)}
                  data-testid={`topic-${topic.tag}`}
                >
                  {topic.name}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
