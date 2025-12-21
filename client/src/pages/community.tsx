import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, Link, useLocation } from "wouter";
import { useCommunity, type CommunityTab } from "@/contexts/community-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { CreatePostForm } from "@/components/create-post-form";
import { PostCard } from "@/components/post-card";
import { JoinCommunityModal } from "@/components/join-community-modal";
import { 
  Users, MessageCircle, Calendar, BookOpen, 
  Lock, Search, ChevronLeft, ChevronRight, Play,
  DollarSign, UserPlus, Check, Circle
} from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths } from "date-fns";
import type { 
  Community, Post, User, Class, CommunityEvent, PostCategory, 
  MemberLevel, MemberPoints, Membership, ChecklistItem 
} from "@shared/schema";

interface PostWithAuthor extends Post {
  author: User;
}

interface LeaderboardEntry {
  userId: string;
  points: number;
  user: User;
}

interface MemberWithDetails extends User {
  membership: Membership;
  points?: MemberPoints;
  isOnline?: boolean;
}

export default function CommunityPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { selectedCommunity, memberships, activeTab, setActiveTab, setSelectedCommunityId } = useCommunity();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [memberFilter, setMemberFilter] = useState<"all" | "admins" | "online">("all");
  const [memberSearch, setMemberSearch] = useState("");
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<"7-day" | "30-day" | "all-time">("30-day");
  const [showJoinModal, setShowJoinModal] = useState(false);

  const communityId = id || selectedCommunity?.id || "";

  // Sync community selection when navigating directly to a community page
  useEffect(() => {
    if (id && id !== selectedCommunity?.id) {
      setSelectedCommunityId(id);
    }
  }, [id, selectedCommunity?.id, setSelectedCommunityId]);

  // Map context tab to local tab value
  const getTabValue = (): string => {
    switch (activeTab) {
      case "feed": return "community";
      case "classroom": return "classroom";
      case "my-classes": return "my-classes";
      case "calendar": return "calendar";
      case "ranks": return "ranks";
      case "about": return "about";
      default: return "community";
    }
  };

  const handleTabChange = (value: string) => {
    const tabMap: Record<string, CommunityTab> = {
      "community": "feed",
      "classroom": "classroom",
      "my-classes": "my-classes",
      "calendar": "calendar",
      "ranks": "ranks",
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

  const { data: classes = [] } = useQuery<Class[]>({
    queryKey: ["/api/classes", communityId],
    queryFn: async () => {
      const res = await fetch(`/api/classes?communityId=${communityId}`);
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

  const { data: levels = [] } = useQuery<MemberLevel[]>({
    queryKey: ["/api/communities", communityId, "levels"],
    queryFn: async () => {
      const res = await fetch(`/api/communities/${communityId}/levels`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!communityId && isMember,
  });

  const { data: leaderboard = [] } = useQuery<LeaderboardEntry[]>({
    queryKey: ["/api/communities", communityId, "leaderboard", leaderboardPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/communities/${communityId}/leaderboard?period=${leaderboardPeriod}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!communityId && isMember,
  });

  const { data: myPoints } = useQuery<MemberPoints>({
    queryKey: ["/api/communities", communityId, "members", "user-1", "points"],
    queryFn: async () => {
      const res = await fetch(`/api/communities/${communityId}/members/user-1/points`);
      if (!res.ok) return undefined;
      return res.json();
    },
    enabled: !!communityId && isMember,
  });

  const { data: checklist = [] } = useQuery<ChecklistItem[]>({
    queryKey: ["/api/communities", communityId, "checklist"],
    queryFn: async () => {
      const res = await fetch(`/api/communities/${communityId}/checklist`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!communityId && isMember,
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  const displayCommunity = community || selectedCommunity;

  // Guard: ensure arrays are always valid before operations
  const safePosts = Array.isArray(posts) ? posts : [];
  const safeEvents = Array.isArray(events) ? events : [];
  const safeLevels = Array.isArray(levels) ? levels : [];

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

  const currentLevel = safeLevels.find(l => l.level === (myPoints?.level || 1));
  const nextLevel = safeLevels.find(l => l.level === (myPoints?.level || 1) + 1);
  const pointsToNextLevel = nextLevel ? nextLevel.pointsRequired - (myPoints?.points || 0) : 0;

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
            <TabsTrigger value="classroom" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-classroom">
              Classroom
            </TabsTrigger>
            <TabsTrigger value="my-classes" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-my-classes">
              My Classes
            </TabsTrigger>
            <TabsTrigger value="calendar" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-calendar">
              Calendar
            </TabsTrigger>
            <TabsTrigger value="ranks" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-ranks">
              Ranks
            </TabsTrigger>
            <TabsTrigger value="about" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-about">
              About
            </TabsTrigger>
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

              {checklist.length > 0 && (
                <Card>
                  <CardHeader className="py-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Check className="h-4 w-4" /> Welcome! Start here
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {checklist.map((item) => (
                      <div key={item.id} className="flex items-center gap-2 text-sm">
                        <Circle className="h-4 w-4 text-muted-foreground" />
                        <span>{item.title}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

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

              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm">Leaderboard (30-day)</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {leaderboard.slice(0, 5).map((entry, idx) => (
                    <div key={entry.userId} className="flex items-center gap-2">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                        idx === 0 ? "bg-yellow-500 text-white" :
                        idx === 1 ? "bg-gray-400 text-white" :
                        idx === 2 ? "bg-amber-700 text-white" :
                        "bg-muted text-muted-foreground"
                      }`}>{idx + 1}</span>
                      <Avatar className="h-6 w-6">
                        <AvatarImage src={entry.user?.avatar || undefined} />
                        <AvatarFallback className="text-xs">
                          {entry.user?.displayName?.charAt(0) || "?"}
                        </AvatarFallback>
                      </Avatar>
                      <span className="flex-1 text-sm truncate">{entry.user?.displayName}</span>
                      <span className="text-xs text-primary">+{entry.points}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="classroom" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map((classItem) => (
              <Link key={classItem.id} href={`/classes/${classItem.id}`}>
                <Card className={`overflow-hidden cursor-pointer hover-elevate ${classItem.requiredLevel && classItem.requiredLevel > 1 ? "opacity-75" : ""}`}>
                  <div className="relative h-40 bg-muted">
                    {classItem.thumbnail ? (
                      <img src={classItem.thumbnail} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
                        <BookOpen className="h-12 w-12 text-primary/40" />
                      </div>
                    )}
                    {classItem.requiredLevel && classItem.requiredLevel > 1 && (
                      <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center">
                        <Lock className="h-8 w-8 text-white mb-2" />
                        <span className="text-white text-sm">Unlock at Level {classItem.requiredLevel}</span>
                      </div>
                    )}
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-1">{classItem.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">{classItem.description}</p>
                    <Progress value={0} className="mt-3 h-1" />
                    <p className="text-xs text-muted-foreground mt-1">0%</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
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

        <TabsContent value="my-classes" className="mt-4">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Your Enrolled Classes</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {classes.filter(c => !c.requiredLevel || c.requiredLevel <= 1).slice(0, 3).map((classItem) => (
                <Link key={classItem.id} href={`/classes/${classItem.id}`}>
                  <Card className="overflow-hidden cursor-pointer hover-elevate">
                    <div className="relative h-32 bg-muted">
                      {classItem.thumbnail ? (
                        <img src={classItem.thumbnail} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
                          <BookOpen className="h-10 w-10 text-primary/40" />
                        </div>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold mb-1 text-sm">{classItem.title}</h3>
                      <Progress value={35} className="mt-2 h-1" />
                      <p className="text-xs text-muted-foreground mt-1">35% complete</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
            {classes.filter(c => !c.requiredLevel || c.requiredLevel <= 1).length === 0 && (
              <Card className="p-8 text-center">
                <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-semibold mb-2">No enrolled classes yet</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Explore the Classroom to find classes to enroll in
                </p>
                <Button onClick={() => handleTabChange("classroom")}>
                  Browse Classroom
                </Button>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="ranks" className="mt-4">
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card className="p-6">
                  <div className="flex items-center gap-6">
                    <div className="relative">
                      <Avatar className="h-24 w-24 border-4 border-primary">
                        <AvatarFallback className="text-2xl">KP</AvatarFallback>
                      </Avatar>
                      <div className="absolute -bottom-2 -right-2 bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center font-bold">
                        {myPoints?.level || 1}
                      </div>
                    </div>
                    <div>
                      <h2 className="text-xl font-bold">Kasun Perera</h2>
                      <p className="text-primary">Level {myPoints?.level || 1} - {currentLevel?.name || "Action Taker"}</p>
                      <p className="text-sm text-muted-foreground">
                        {pointsToNextLevel > 0 ? `${pointsToNextLevel} points to level up` : "Max level reached!"}
                      </p>
                    </div>
                  </div>
                </Card>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4">
                  {levels.slice(0, 5).map((level) => (
                    <Card key={level.id} className={`p-3 text-center ${
                      (myPoints?.level || 1) >= level.level ? "border-primary/50" : "opacity-60"
                    }`}>
                      <div className="text-2xl font-bold text-primary">{level.level}</div>
                      <p className="text-xs font-medium">{level.name}</p>
                      {level.unlockReward && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Unlock: {level.unlockReward}
                        </p>
                      )}
                    </Card>
                  ))}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                  {levels.slice(5).map((level) => (
                    <Card key={level.id} className={`p-3 text-center ${
                      (myPoints?.level || 1) >= level.level ? "border-primary/50" : "opacity-60"
                    }`}>
                      <div className="text-xl font-bold text-primary">{level.level}</div>
                      <p className="text-xs font-medium">{level.name}</p>
                      <p className="text-xs text-muted-foreground">{level.pointsRequired} pts</p>
                    </Card>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {(["7-day", "30-day", "all-time"] as const).map((period) => (
                  <Card key={period}>
                    <CardHeader className="py-3">
                      <CardTitle className="text-sm capitalize">Leaderboard ({period})</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {leaderboard.slice(0, 3).map((entry, idx) => (
                        <div key={entry.userId} className="flex items-center gap-2">
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                            idx === 0 ? "bg-yellow-500 text-white" :
                            idx === 1 ? "bg-gray-400 text-white" :
                            "bg-amber-700 text-white"
                          }`}>{idx + 1}</span>
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="text-xs">
                              {entry.user?.displayName?.charAt(0) || "?"}
                            </AvatarFallback>
                          </Avatar>
                          <span className="flex-1 text-sm truncate">{entry.user?.displayName}</span>
                          <span className="text-xs text-muted-foreground">+{entry.points}</span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-4 mb-4">
                <h2 className="text-lg font-semibold">Members</h2>
                <div className="flex gap-2">
                  <Button
                    variant={memberFilter === "all" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setMemberFilter("all")}
                  >
                    All {displayCommunity.memberCount}
                  </Button>
                  <Button
                    variant={memberFilter === "admins" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setMemberFilter("admins")}
                  >
                    Admins {displayCommunity.adminCount || 1}
                  </Button>
                  <Button
                    variant={memberFilter === "online" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setMemberFilter("online")}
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

              <div className="space-y-2">
                {users.slice(0, 10).map((user) => (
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
                        {user.bio && <p className="text-sm mt-1">{user.bio}</p>}
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
                          <span className="flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-green-500" /> Online now
                          </span>
                          <span>Joined Dec 2024</span>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" data-testid={`button-chat-${user.id}`}>
                        <MessageCircle className="h-4 w-4 mr-1" /> CHAT
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="about" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <h2 className="text-xl font-bold mb-4">{displayCommunity.name}</h2>
              
              {displayCommunity.aboutVideo ? (
                <div className="relative aspect-video bg-muted rounded-lg overflow-hidden mb-4">
                  <video 
                    src={displayCommunity.aboutVideo} 
                    controls 
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : displayCommunity.coverImage ? (
                <div className="relative aspect-video bg-muted rounded-lg overflow-hidden mb-4">
                  <img 
                    src={displayCommunity.coverImage} 
                    alt="" 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="bg-white/20 backdrop-blur-sm rounded-full p-4">
                      <Play className="h-8 w-8 text-white" />
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-4">
                <span className="flex items-center gap-1">
                  <Lock className="h-4 w-4" />
                  {displayCommunity.isPublic ? "Public" : "Private"}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  {displayCommunity.memberCount?.toLocaleString()} members
                </span>
                {displayCommunity.monthlyPrice && (
                  <span className="flex items-center gap-1">
                    <DollarSign className="h-4 w-4" />
                    LKR {displayCommunity.monthlyPrice.toLocaleString()}/month
                  </span>
                )}
              </div>

              <p className="text-muted-foreground">{displayCommunity.description}</p>
            </div>

            <div>
              <Card>
                {displayCommunity.coverImage && (
                  <img src={displayCommunity.coverImage} alt="" className="w-full h-32 object-cover rounded-t-lg" />
                )}
                <CardContent className="p-4 space-y-4">
                  <div>
                    <h3 className="font-semibold">{displayCommunity.name}</h3>
                    {displayCommunity.websiteUrl && (
                      <a href={displayCommunity.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                        {displayCommunity.websiteUrl}
                      </a>
                    )}
                    <p className="text-sm text-muted-foreground mt-2">{displayCommunity.description}</p>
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
                  <Button className="w-full" variant="outline" data-testid="button-invite-about">
                    <UserPlus className="h-4 w-4 mr-2" /> INVITE PEOPLE
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
