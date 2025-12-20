import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { PostCard } from "@/components/post-card";
import { CreatePostForm } from "@/components/create-post-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, Users, BookOpen, Award, X } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { INDUSTRIES } from "@shared/schema";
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
  const [selectedIndustry, setSelectedIndustry] = useState("");
  
  const { data: posts, isLoading } = useQuery<PostWithAuthor[]>({
    queryKey: ["/api/posts", selectedTopic, selectedIndustry],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedTopic) params.append("tag", selectedTopic);
      if (selectedIndustry) params.append("industry", selectedIndustry);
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
    totalCourses: number;
    totalPosts: number;
    activeToday: number;
  }>({
    queryKey: ["/api/stats"],
  });

  const createPostMutation = useMutation({
    mutationFn: async (data: { title?: string; content: string; tags?: string[] }) => {
      const postData = {
        ...data,
        communityId: "community-1",
        authorId: "user-1",
        type: "post",
        createdAt: new Date().toISOString(),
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

  const handleCreatePost = (data: { title?: string; content: string; tags?: string[] }) => {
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
          <h1 className="font-heading text-2xl font-bold mb-1">Community Feed</h1>
          <p className="text-muted-foreground">
            Stay updated with the latest posts from your communities
          </p>
        </div>

        <CreatePostForm onSubmit={handleCreatePost} isLoading={createPostMutation.isPending} />

        <div className="flex gap-2 overflow-x-auto pb-4 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
          <Badge
            variant={selectedIndustry === "" ? "default" : "secondary"}
            className="cursor-pointer whitespace-nowrap px-4 py-1.5"
            onClick={() => setSelectedIndustry("")}
            data-testid="industry-filter-all"
          >
            All Industries
          </Badge>
          {INDUSTRIES.map((industry) => (
            <Badge
              key={industry}
              variant={selectedIndustry === industry ? "default" : "secondary"}
              className="cursor-pointer whitespace-nowrap px-4 py-1.5"
              onClick={() => setSelectedIndustry(selectedIndustry === industry ? "" : industry)}
              data-testid={`industry-filter-${industry.toLowerCase().replace(/\s+/g, "-").replace(/&/g, "and")}`}
            >
              {industry}
            </Badge>
          ))}
        </div>

        <div className="space-y-4">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-start gap-4 space-y-0 pb-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-3/4" />
                </CardContent>
              </Card>
            ))
          ) : posts && posts.length > 0 ? (
            posts.map((post) => (
              <PostCard 
                key={post.id} 
                post={post} 
                author={post.author}
                isLiked={interactions?.[post.id]?.isLiked ?? false}
                isBookmarked={interactions?.[post.id]?.isBookmarked ?? false}
              />
            ))
          ) : (
            <Card className="text-center py-12" data-testid="empty-state-posts">
              <CardContent>
                <div className="flex flex-col items-center gap-3">
                  <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
                    <TrendingUp className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="font-semibold text-lg" data-testid="text-no-posts">No posts yet</h3>
                  <p className="text-muted-foreground text-sm max-w-sm">
                    Be the first to share something with the community! 
                    Start a discussion, share resources, or ask a question.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <aside className="hidden lg:block w-80 shrink-0 space-y-5">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Community Stats
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <Users className="h-5 w-5 mx-auto mb-1 text-secondary" />
              <p className="text-xl font-bold">{stats?.totalMembers || 0}</p>
              <p className="text-xs text-muted-foreground">Members</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <BookOpen className="h-5 w-5 mx-auto mb-1 text-brand-teal" />
              <p className="text-xl font-bold">{stats?.totalCourses || 0}</p>
              <p className="text-xs text-muted-foreground">Courses</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <TrendingUp className="h-5 w-5 mx-auto mb-1 text-primary" />
              <p className="text-xl font-bold">{stats?.totalPosts || 0}</p>
              <p className="text-xs text-muted-foreground">Posts</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <Award className="h-5 w-5 mx-auto mb-1 text-accent" />
              <p className="text-xl font-bold">{stats?.activeToday || 0}</p>
              <p className="text-xs text-muted-foreground">Active Today</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center justify-between">
              <span>Trending Topics</span>
              {selectedTopic && (
                <button
                  onClick={clearTopicFilter}
                  className="text-xs text-muted-foreground flex items-center gap-1"
                  data-testid="topic-clear"
                >
                  <X className="h-3 w-3" />
                  Clear
                </button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {trendingTopics.map((topic) => {
              const isActive = selectedTopic === topic.tag;
              return (
                <div
                  key={topic.name}
                  onClick={() => handleTopicClick(topic.tag)}
                  className={`flex items-center justify-between py-2 px-3 rounded-lg hover-elevate cursor-pointer ${
                    isActive ? "bg-primary/10 border border-primary/20" : ""
                  }`}
                  data-testid={`topic-${topic.tag}`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-medium ${isActive ? "text-primary" : ""}`}>
                      {topic.name}
                    </span>
                  </div>
                  <Badge variant={isActive ? "default" : "secondary"} className="text-xs">
                    {topic.count}
                  </Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-primary/10 to-secondary/10 border-primary/20">
          <CardContent className="pt-5">
            <h3 className="font-heading font-semibold mb-2">Create Your Community</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Start your own learning community and connect with students across Sri Lanka.
            </p>
            <button 
              className="w-full py-2.5 px-4 bg-primary text-primary-foreground rounded-lg font-semibold text-sm transition-colors hover:bg-primary/90"
              data-testid="button-create-community"
            >
              Get Started
            </button>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
