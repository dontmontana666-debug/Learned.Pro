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
  DollarSign, UserPlus, Mail, Globe, BookOpen
} from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths } from "date-fns";
import type { 
  Community, Post, User, CommunityEvent, PostCategory, Classroom, Class
} from "@shared/schema";

interface ClassroomWithCourses extends Classroom {
  courses: Class[];
}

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

  const { data: classrooms = [], isLoading: classroomsLoading } = useQuery<ClassroomWithCourses[]>({
    queryKey: ["/api/classrooms", communityId],
    queryFn: async () => {
      const res = await fetch(`/api/classrooms?communityId=${communityId}`);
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
          <TabsList className="w-max min-w-full justify-start gap-0.5 bg-transparent border-b rounded-none">
            <TabsTrigger value="community" className="text-xs sm:text-sm px-2 sm:px-3 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-community">
              Feed
            </TabsTrigger>
            {isMember && (
              <>
                <TabsTrigger value="classrooms" className="text-xs sm:text-sm px-2 sm:px-3 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-classrooms">
                  Classrooms
                </TabsTrigger>
                <TabsTrigger value="calendar" className="text-xs sm:text-sm px-2 sm:px-3 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-calendar">
                  Calendar
                </TabsTrigger>
                <TabsTrigger value="members" className="text-xs sm:text-sm px-2 sm:px-3 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-members">
                  Members
                </TabsTrigger>
                <TabsTrigger value="rank" className="text-xs sm:text-sm px-2 sm:px-3 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-rank">
                  Rank
                </TabsTrigger>
                <TabsTrigger value="about" className="text-xs sm:text-sm px-2 sm:px-3 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none" data-testid="tab-about">
                  About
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

        <TabsContent value="classrooms" className="mt-4">
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-lg font-semibold">Community Classrooms</h2>
            </div>
            
            {classroomsLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <Card key={i} className="p-4">
                    <Skeleton className="h-6 w-48 mb-4" />
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {[1, 2, 3].map((j) => (
                        <Skeleton key={j} className="h-48 w-full" />
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            ) : classrooms.length === 0 ? (
              <Card className="p-8 text-center">
                <BookOpen className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <h3 className="font-semibold mb-2">No classrooms yet</h3>
                <p className="text-sm text-muted-foreground">
                  This community hasn't created any classrooms yet.
                </p>
              </Card>
            ) : (
              <div className="space-y-6">
                {classrooms.map((classroom) => (
                  <div key={classroom.id} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold" data-testid={`text-classroom-title-${classroom.id}`}>
                        {classroom.title}
                      </h3>
                      <Badge variant="secondary" className="text-xs">
                        {classroom.courses?.length || 0} courses
                      </Badge>
                    </div>
                    {classroom.description && (
                      <p className="text-sm text-muted-foreground">{classroom.description}</p>
                    )}
                    
                    {classroom.courses?.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {classroom.courses.map((course) => (
                          <Link key={course.id} href={`/course/${course.id}`}>
                            <Card 
                              className="overflow-hidden hover-elevate cursor-pointer"
                              data-testid={`card-course-${course.id}`}
                            >
                              <div className="h-32 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                                {course.thumbnail ? (
                                  <img 
                                    src={course.thumbnail} 
                                    alt={course.title} 
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <BookOpen className="h-12 w-12 text-primary/50" />
                                )}
                              </div>
                              <CardContent className="p-4">
                                <h4 className="font-semibold mb-1 line-clamp-1" data-testid={`text-course-title-${course.id}`}>
                                  {course.title}
                                </h4>
                                <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                                  {course.description}
                                </p>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                  {course.skillLevel && (
                                    <Badge variant="secondary">{course.skillLevel}</Badge>
                                  )}
                                  <span>{course.modulesCount || 0} modules</span>
                                  <span>{course.enrolledCount || 0} enrolled</span>
                                </div>
                              </CardContent>
                            </Card>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <Card className="p-4 text-center text-sm text-muted-foreground">
                        No courses in this classroom yet.
                      </Card>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="rank" className="mt-4">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Community Leaderboard</h2>
            
            <Card>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {[
                    { rank: 1, name: "Kasun Perera", points: 2850, level: 9 },
                    { rank: 2, name: "Nimali Silva", points: 2340, level: 8 },
                    { rank: 3, name: "Amal Fernando", points: 1890, level: 7 },
                    { rank: 4, name: "Sanduni Jayawardena", points: 1560, level: 6 },
                    { rank: 5, name: "Ruwan Kumara", points: 1230, level: 5 },
                  ].map((member) => (
                    <div key={member.rank} className="flex items-center gap-4 p-4">
                      <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm ${
                        member.rank === 1 ? "bg-yellow-500 text-white" :
                        member.rank === 2 ? "bg-gray-400 text-white" :
                        member.rank === 3 ? "bg-amber-600 text-white" :
                        "bg-muted text-muted-foreground"
                      }`}>
                        {member.rank}
                      </div>
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{member.name}</p>
                        <p className="text-xs text-muted-foreground">Level {member.level}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-primary">{member.points.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">points</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-2">
                <h3 className="font-semibold">How to Earn Points</h3>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Create a post</span>
                  <Badge variant="secondary">+10 pts</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Comment on a post</span>
                  <Badge variant="secondary">+5 pts</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Complete a course</span>
                  <Badge variant="secondary">+50 pts</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Attend an event</span>
                  <Badge variant="secondary">+20 pts</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="about" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <h3 className="font-semibold">About This Community</h3>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">{displayCommunity.description}</p>
                
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{displayCommunity.memberCount?.toLocaleString()} Members</p>
                      <p className="text-xs text-muted-foreground">{displayCommunity.onlineCount || 0} online now</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Created</p>
                      <p className="text-xs text-muted-foreground">2024</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Globe className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Access</p>
                      <p className="text-xs text-muted-foreground capitalize">{displayCommunity.accessType || "Free"}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <h3 className="font-semibold">Community Admins</h3>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { name: "Kasun Perera", role: "Founder", bio: "Full-stack developer & educator" },
                ].map((admin, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback>{admin.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{admin.name}</p>
                      <p className="text-xs text-muted-foreground">{admin.role}</p>
                    </div>
                    <Button variant="outline" size="sm">
                      <Mail className="h-4 w-4 mr-1" /> Contact
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
            
            <Card className="lg:col-span-2">
              <CardHeader>
                <h3 className="font-semibold">Community Rules</h3>
              </CardHeader>
              <CardContent>
                <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                  <li>Be respectful and supportive of fellow learners</li>
                  <li>No spam or self-promotion without permission</li>
                  <li>Share knowledge and help others when you can</li>
                  <li>Keep discussions on-topic and constructive</li>
                  <li>Report any inappropriate content to admins</li>
                </ol>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

      </Tabs>
    </div>
  );
}
