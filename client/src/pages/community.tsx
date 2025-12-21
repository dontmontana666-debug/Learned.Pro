import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { useCommunity, type CommunityTab } from "@/contexts/community-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CreatePostForm } from "@/components/create-post-form";
import { PostCard } from "@/components/post-card";
import { JoinCommunityModal } from "@/components/join-community-modal";
import { 
  Users, MessageCircle, Calendar, 
  Lock, Search, ChevronLeft, ChevronRight,
  DollarSign, UserPlus, Mail
} from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths } from "date-fns";
import type { 
  Community, Post, User, CommunityEvent, PostCategory
} from "@shared/schema";

interface PostWithAuthor extends Post {
  author: User;
}

export default function CommunityPage() {
  const { id } = useParams<{ id: string }>();
  const { selectedCommunity, memberships, activeTab, setActiveTab, setSelectedCommunityId } = useCommunity();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [memberFilter, setMemberFilter] = useState<"all" | "admins" | "online">("all");
  const [memberSearch, setMemberSearch] = useState("");
  const [showJoinModal, setShowJoinModal] = useState(false);

  const communityId = id || selectedCommunity?.id || "";

  useEffect(() => {
    if (id && id !== selectedCommunity?.id) {
      setSelectedCommunityId(id);
    }
  }, [id, selectedCommunity?.id, setSelectedCommunityId]);

  const getTabValue = (): string => {
    switch (activeTab) {
      case "feed": return "community";
      case "classrooms": return "classrooms";
      case "calendar": return "calendar";
      case "members": return "members";
      case "rank": return "rank";
      case "about": return "about";
      default: return "community";
    }
  };

  const handleTabChange = (value: string) => {
    const tabMap: Record<string, CommunityTab> = {
      "community": "feed",
      "classrooms": "classrooms",
      "calendar": "calendar",
      "members": "members",
      "rank": "rank",
      "about": "about",
    };
    setActiveTab(tabMap[value] || "feed");
  };

  const { data: community } = useQuery<Community>({
    queryKey: ["/api/communities", communityId],
    enabled: !!communityId,
  });

  const isMember = memberships?.some(m => m.communityId === communityId);

  const { data: posts = [] } = useQuery<PostWithAuthor[]>({
    queryKey: ["/api/posts", communityId],
    queryFn: async () => {
      const res = await fetch(`/api/posts?communityId=${communityId}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!communityId && isMember,
  });

  const { data: events = [] } = useQuery<CommunityEvent[]>({
    queryKey: ["/api/communities", communityId, "events"],
    queryFn: async () => {
      const res = await fetch(`/api/communities/${communityId}/events`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!communityId && isMember,
  });

  const { data: categories = [] } = useQuery<PostCategory[]>({
    queryKey: ["/api/communities", communityId, "categories"],
    queryFn: async () => {
      const res = await fetch(`/api/communities/${communityId}/categories`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!communityId && isMember,
  });

  const { data: communityMembers = [] } = useQuery<User[]>({
    queryKey: ["/api/members", communityId],
    queryFn: async () => {
      const res = await fetch(`/api/members?communityId=${communityId}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!communityId && isMember,
  });

  const displayCommunity = community || selectedCommunity;

  const safePosts = Array.isArray(posts) ? posts : [];
  const safeEvents = Array.isArray(events) ? events : [];

  const pinnedPosts = safePosts.filter(p => p.isPinned);
  const regularPosts = safePosts.filter(p => !p.isPinned);

  const upcomingEvent = safeEvents.find(e => new Date(e.eventDate) >= new Date());

  const calendarDays = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const getEventsForDay = (day: Date) => {
    return safeEvents.filter(e => isSameDay(new Date(e.eventDate), day));
  };

  const filteredMembers = useMemo(() => {
    let result = Array.isArray(communityMembers) ? communityMembers : [];

    if (memberSearch.trim()) {
      const searchLower = memberSearch.toLowerCase().trim();
      result = result.filter(user => 
        user.displayName?.toLowerCase().includes(searchLower) ||
        user.username?.toLowerCase().includes(searchLower)
      );
    }

    if (memberFilter === "admins") {
      result = result.filter(user => (user as any).role === "admin" || (user as any).isAdmin);
    } else if (memberFilter === "online") {
      result = result.filter(user => (user as any).isOnline);
    }

    return result;
  }, [communityMembers, memberSearch, memberFilter]);

  if (!displayCommunity) {
    return (
      <div className="flex items-center justify-center h-64">
        <Skeleton className="h-8 w-48" />
      </div>
    );
  }

  if (!isMember) {
    const getJoinButtonLabel = () => {
      if (displayCommunity.accessType === "invite_only") {
        return "Request to Join";
      }
      if (displayCommunity.accessType === "paid" && displayCommunity.monthlyPrice) {
        return `Join for LKR ${displayCommunity.monthlyPrice.toLocaleString()}/month`;
      }
      return "Join Community (Free)";
    };

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage src={displayCommunity.icon || undefined} />
            <AvatarFallback className="bg-primary/10 text-primary text-2xl font-semibold">
              {displayCommunity.name.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-community-name">{displayCommunity.name}</h1>
            <div className="flex items-center gap-2">
              <p className="text-muted-foreground">{displayCommunity.category}</p>
              {displayCommunity.accessType === "invite_only" && (
                <Badge variant="secondary">
                  <Lock className="h-3 w-3 mr-1" />
                  Invite Only
                </Badge>
              )}
              {displayCommunity.accessType === "paid" && (
                <Badge variant="secondary">
                  <DollarSign className="h-3 w-3 mr-1" />
                  Paid
                </Badge>
              )}
            </div>
          </div>
        </div>
        
        <Card>
          <CardContent className="py-8 text-center space-y-4">
            <Users className="h-12 w-12 mx-auto text-muted-foreground" />
            <div>
              <h2 className="text-xl font-semibold mb-2">Join this community</h2>
              <p className="text-muted-foreground mb-4">
                {displayCommunity.description}
              </p>
              <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground mb-6">
                <span>{displayCommunity.memberCount?.toLocaleString() || 0} members</span>
                <span>{displayCommunity.language || "English"}</span>
              </div>
              <Button 
                size="lg" 
                onClick={() => setShowJoinModal(true)}
                data-testid="button-join-community"
              >
                {getJoinButtonLabel()}
              </Button>
            </div>
          </CardContent>
        </Card>

        <JoinCommunityModal 
          community={displayCommunity}
          open={showJoinModal}
          onOpenChange={setShowJoinModal}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-4 px-4 sm:px-6">
      <div className="flex items-center gap-4 mb-4">
        <Avatar className="h-12 w-12">
          <AvatarImage src={displayCommunity.icon || undefined} />
          <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">
            {displayCommunity.name.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-xl font-bold" data-testid="text-community-name">{displayCommunity.name}</h1>
        </div>
      </div>

      <Tabs value={getTabValue()} onValueChange={handleTabChange} className="w-full">
        <div className="overflow-x-auto -mx-4 px-4 sm:-mx-6 sm:px-6">
          <TabsList className="w-max min-w-full justify-start gap-1 bg-transparent border-b rounded-none">
            <TabsTrigger value="community" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-community">
              Feed
            </TabsTrigger>
            {isMember && (
              <>
                <TabsTrigger value="calendar" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-calendar">
                  Calendar
                </TabsTrigger>
                <TabsTrigger value="members" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-members">
                  Members
                </TabsTrigger>
              </>
            )}
          </TabsList>
        </div>

        <TabsContent value="community" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <CreatePostForm communityId={communityId} />

              {upcomingEvent && (
                <Card className="border-primary/20 bg-primary/5">
                  <CardContent className="flex items-center gap-3 py-3">
                    <Calendar className="h-5 w-5 text-primary" />
                    <span className="text-sm">
                      <Badge variant="secondary" className="mr-2">{upcomingEvent.eventType}</Badge>
                      {upcomingEvent.title} is happening {format(new Date(upcomingEvent.eventDate), "MMM d")}
                    </span>
                  </CardContent>
                </Card>
              )}

              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="cursor-pointer">All</Badge>
                {categories.map((cat) => (
                  <Badge key={cat.id} variant="outline" className="cursor-pointer">
                    {cat.icon} {cat.name}
                  </Badge>
                ))}
              </div>

              {pinnedPosts.map((post) => (
                <PostCard key={post.id} post={post} isPinned />
              ))}

              {regularPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>

            <div className="space-y-4">
              <Card>
                {displayCommunity.coverImage && (
                  <img src={displayCommunity.coverImage} alt="" className="w-full h-32 object-cover rounded-t-lg" />
                )}
                <CardContent className="p-4 space-y-4">
                  <div>
                    <h3 className="font-semibold">{displayCommunity.name}</h3>
                    <p className="text-sm text-muted-foreground">{displayCommunity.description}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="font-bold">{displayCommunity.memberCount?.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Members</p>
                    </div>
                    <div>
                      <p className="font-bold">{displayCommunity.onlineCount || 0}</p>
                      <p className="text-xs text-muted-foreground">Online</p>
                    </div>
                    <div>
                      <p className="font-bold">{displayCommunity.adminCount || 1}</p>
                      <p className="text-xs text-muted-foreground">Admins</p>
                    </div>
                  </div>
                  <Button className="w-full" variant="outline" data-testid="button-invite">
                    <UserPlus className="h-4 w-4 mr-2" /> INVITE PEOPLE
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="calendar" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setCurrentMonth(new Date())}>
                  Today
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="font-semibold">{format(currentMonth, "MMMM yyyy")}</span>
                <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-1 text-center text-sm">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(day => (
                  <div key={day} className="py-2 font-medium text-muted-foreground">{day}</div>
                ))}
                {calendarDays.map((day, idx) => {
                  const dayEvents = getEventsForDay(day);
                  const isToday = isSameDay(day, new Date());
                  return (
                    <div
                      key={idx}
                      className={`min-h-[80px] p-1 border rounded-md ${
                        isToday ? "bg-primary/10 border-primary" : "border-border"
                      } ${!isSameMonth(day, currentMonth) ? "opacity-40" : ""}`}
                    >
                      <span className={`text-xs ${isToday ? "font-bold text-primary" : ""}`}>
                        {format(day, "d")}
                      </span>
                      {dayEvents.map((event) => (
                        <div key={event.id} className="mt-1 text-xs bg-primary/20 rounded px-1 truncate">
                          {event.eventTime && <span className="text-primary">{event.eventTime} - </span>}
                          {event.title}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="members" className="mt-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4 mb-4">
              <div className="flex gap-2">
                <Button
                  variant={memberFilter === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setMemberFilter("all")}
                  data-testid="button-filter-all"
                >
                  All {displayCommunity.memberCount}
                </Button>
                <Button
                  variant={memberFilter === "admins" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setMemberFilter("admins")}
                  data-testid="button-filter-admins"
                >
                  Admins {displayCommunity.adminCount || 1}
                </Button>
                <Button
                  variant={memberFilter === "online" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setMemberFilter("online")}
                  data-testid="button-filter-online"
                >
                  Online {displayCommunity.onlineCount || 0}
                </Button>
              </div>
              <div className="relative flex-1 max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search members..."
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-members"
                />
              </div>
              <Button variant="outline" data-testid="button-invite-members">INVITE</Button>
            </div>

            <div className="space-y-3">
              {filteredMembers.length === 0 ? (
                <Card className="p-8 text-center">
                  <p className="text-muted-foreground">No members found matching your criteria.</p>
                </Card>
              ) : (
                filteredMembers.map((user) => (
                  <Card key={user.id} className="p-4">
                    <div className="flex items-start gap-4">
                      <Link href={`/members/${user.id}`}>
                        <Avatar className="h-12 w-12 cursor-pointer">
                          <AvatarImage src={user.avatar || undefined} />
                          <AvatarFallback>{user.displayName?.charAt(0)}</AvatarFallback>
                        </Avatar>
                      </Link>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link href={`/members/${user.id}`}>
                            <span className="font-semibold hover:underline cursor-pointer">{user.displayName}</span>
                          </Link>
                          <Badge variant="outline" className="text-xs">Level 1</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">@{user.username}</p>
                        {user.bio && <p className="text-sm mt-1 line-clamp-2">{user.bio}</p>}
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
                          <span className="flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-green-500" /> Online now
                          </span>
                          <span>Joined Dec 2024</span>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button 
                          variant="default" 
                          size="sm" 
                          onClick={() => window.location.href = `mailto:${user.email}`}
                          data-testid={`button-email-${user.id}`}
                        >
                          <Mail className="h-4 w-4 mr-1" /> Email
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          data-testid={`button-chat-${user.id}`}
                        >
                          <MessageCircle className="h-4 w-4 mr-1" /> Chat
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </div>
        </TabsContent>

      </Tabs>
    </div>
  );
}
