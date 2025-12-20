import { useQuery } from "@tanstack/react-query";
import { DiscussionCard } from "@/components/discussion-card";
import { CreateDiscussionModal } from "@/components/create-discussion-modal";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, MessageSquare, Clock, TrendingUp, Pin } from "lucide-react";
import { useState } from "react";
import type { Discussion, User } from "@shared/schema";
import { INDUSTRIES } from "@shared/schema";

interface DiscussionWithAuthor extends Discussion {
  author: User;
}

const categories = [
  "All Topics",
  "General",
  "Questions",
  "Resources",
  "Announcements",
  "Feedback",
];

const sortOptions = [
  { label: "Recent", value: "recent", icon: Clock },
  { label: "Popular", value: "popular", icon: TrendingUp },
  { label: "Pinned", value: "pinned", icon: Pin },
];

export default function Discussions() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Topics");
  const [selectedIndustry, setSelectedIndustry] = useState("");
  const [sortBy, setSortBy] = useState("recent");

  const { data: discussions, isLoading } = useQuery<DiscussionWithAuthor[]>({
    queryKey: ["/api/discussions", selectedIndustry],
    queryFn: async () => {
      const url = selectedIndustry
        ? `/api/discussions?industry=${encodeURIComponent(selectedIndustry)}`
        : "/api/discussions";
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Failed to fetch discussions");
      }
      return response.json();
    },
  });

  const filteredDiscussions = discussions?.filter((discussion) => {
    const matchesSearch = discussion.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      discussion.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All Topics" || discussion.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const sortedDiscussions = [...(filteredDiscussions || [])].sort((a, b) => {
    if (sortBy === "pinned") {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
    }
    if (sortBy === "popular") {
      return (b.repliesCount || 0) - (a.repliesCount || 0);
    }
    return new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime();
  });

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold mb-1">Discussions</h1>
          <p className="text-muted-foreground">
            Join conversations and get help from the community
          </p>
        </div>
        <CreateDiscussionModal>
          <Button className="gap-2 shrink-0" data-testid="button-new-discussion">
            <Plus className="h-4 w-4" />
            Start Discussion
          </Button>
        </CreateDiscussionModal>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search discussions..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
          data-testid="input-search-discussions"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-4 mb-4 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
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
            onClick={() => setSelectedIndustry(industry)}
            data-testid={`industry-filter-${industry.toLowerCase().replace(/\s+&\s+/g, "-").replace(/\s+/g, "-")}`}
          >
            {industry}
          </Badge>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none flex-1">
          {categories.map((category) => (
            <Badge
              key={category}
              variant={selectedCategory === category ? "default" : "secondary"}
              className="cursor-pointer whitespace-nowrap px-3 py-1.5"
              onClick={() => setSelectedCategory(category)}
              data-testid={`category-${category.toLowerCase().replace(" ", "-")}`}
            >
              {category}
            </Badge>
          ))}
        </div>

        <div className="flex gap-1 shrink-0">
          {sortOptions.map((option) => (
            <Button
              key={option.value}
              variant={sortBy === option.value ? "default" : "ghost"}
              size="sm"
              className="gap-1.5"
              onClick={() => setSortBy(option.value)}
              data-testid={`sort-${option.value}`}
            >
              <option.icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{option.label}</span>
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : sortedDiscussions && sortedDiscussions.length > 0 ? (
        <div className="space-y-3">
          {sortedDiscussions.map((discussion) => (
            <DiscussionCard
              key={discussion.id}
              discussion={discussion}
              author={discussion.author}
            />
          ))}
        </div>
      ) : (
        <Card className="text-center py-16" data-testid="empty-state-discussions">
          <CardContent>
            <div className="flex flex-col items-center gap-4">
              <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                <MessageSquare className="h-10 w-10 text-muted-foreground" />
              </div>
              <h3 className="font-heading font-semibold text-xl" data-testid="text-no-discussions">No discussions yet</h3>
              <p className="text-muted-foreground text-sm max-w-md">
                {searchQuery || selectedCategory !== "All Topics" || selectedIndustry !== ""
                  ? "No discussions match your search. Try adjusting your filters."
                  : "Start a discussion to get help, share ideas, or connect with other learners."}
              </p>
              <CreateDiscussionModal>
                <Button className="mt-2 gap-2" data-testid="button-start-discussion">
                  <Plus className="h-4 w-4" />
                  Start Discussion
                </Button>
              </CreateDiscussionModal>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
