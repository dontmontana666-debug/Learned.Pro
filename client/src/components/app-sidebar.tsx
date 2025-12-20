import { Link, useLocation, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CreateCommunityModal } from "@/components/create-community-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Home,
  BookOpen,
  MessageSquare,
  Users,
  Settings,
  LogOut,
  GraduationCap,
  Plus,
  LayoutGrid,
  Leaf,
  Gem,
  Code,
  Plane,
  Megaphone,
  User,
  Mail,
  Settings as SettingsIcon,
  LogOut as LogOutIcon,
  Check,
  ArrowRight,
  TreePalm,
  Shirt,
  Fish,
  HardHat,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface IndustryGroup {
  id: string;
  slug: string;
  name: string;
  icon: string;
  memberCount: number;
  isVerified: boolean;
}

interface GroupMembership {
  id: string;
  userId: string;
  groupId: string;
  joinedAt: string;
  status: string;
}

const iconMap: Record<string, any> = {
  Leaf, Gem, Code, Plane, Megaphone, GraduationCap, TreePalm, Shirt, Fish, HardHat
};

const navItems = [
  { title: "Feed", href: "/", icon: Home },
  { title: "Courses", href: "/courses", icon: BookOpen },
  { title: "Discussions", href: "/discussions", icon: MessageSquare },
  { title: "Members", href: "/members", icon: Users },
];

const communities = [
  { id: "community-1", name: "Web Development", shortName: "WD", color: "bg-brand-blue", textColor: "text-white" },
  { id: "community-2", name: "Data Science SL", shortName: "DS", color: "bg-brand-teal", textColor: "text-white" },
  { id: "community-3", name: "English Learning", shortName: "EL", color: "bg-brand-yellow", textColor: "text-foreground" },
];

const currentUser = {
  id: "user-1",
  displayName: "Kasun Perera",
  username: "kasunp",
  avatar: null,
  role: "Community Admin",
};

export function AppSidebar() {
  const [location, setLocation] = useLocation();
  const searchString = useSearch();
  const { toast } = useToast();

  const searchParams = new URLSearchParams(searchString);
  const activeCommunity = searchParams.get("community");

  // Fetch all industry groups
  const { data: allGroups } = useQuery<IndustryGroup[]>({
    queryKey: ["/api/groups"],
  });

  // Fetch user's group memberships
  const { data: memberships } = useQuery<GroupMembership[]>({
    queryKey: ["/api/group-memberships"],
  });

  // Get groups the user has joined
  const joinedGroupIds = new Set(memberships?.map(m => m.groupId) || []);
  const joinedGroups = allGroups?.filter(g => joinedGroupIds.has(g.id)) || [];

  const handleCreatePost = () => {
    if (location !== "/") {
      setLocation("/");
      setTimeout(() => {
        scrollToAndFocusCreatePost();
      }, 100);
    } else {
      scrollToAndFocusCreatePost();
    }
  };

  const scrollToAndFocusCreatePost = () => {
    const form = document.querySelector('[data-testid="create-post-form"]');
    if (form) {
      form.scrollIntoView({ behavior: "smooth", block: "center" });
      const textarea = form.querySelector('[data-testid="input-post-content"]') as HTMLTextAreaElement;
      if (textarea) {
        setTimeout(() => textarea.focus(), 300);
      }
    }
  };

  const handleCommunityClick = (communityId: string | null) => {
    if (communityId) {
      setLocation(`/?community=${communityId}`);
    } else {
      setLocation("/");
    }
  };

  const handleSettings = () => {
    setLocation("/settings");
  };

  const handleLogout = () => {
    toast({
      title: "Logged out successfully",
      description: "You have been signed out of your account.",
    });
  };

  return (
    <Sidebar className="border-r border-sidebar-border">
      <SidebarHeader className="p-5">
        <Link href="/" className="flex items-center gap-3" data-testid="link-home-logo">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <GraduationCap className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-heading text-lg font-bold text-foreground">
              LearnLK
            </h1>
            <p className="text-xs text-muted-foreground">Community Learning</p>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3">
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = location === item.href || 
                  (item.href !== "/" && location.startsWith(item.href + "/"));
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      className={`w-full justify-start gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "text-sidebar-foreground"
                      }`}
                    >
                      <Link href={item.href} data-testid={`nav-${item.title.toLowerCase()}`}>
                        <item.icon className="h-5 w-5" />
                        <span className="font-medium">{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="mt-6 px-2">
          <Button 
            className="w-full gap-2 font-semibold" 
            size="lg"
            onClick={handleCreatePost}
            data-testid="button-create-post"
          >
            <Plus className="h-4 w-4" />
            Create Post
          </Button>
        </div>

        <SidebarGroup className="mt-6">
          <SidebarGroupLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
            My Communities
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  className={`w-full justify-start gap-3 px-3 py-2.5 rounded-lg cursor-pointer ${
                    !activeCommunity && location === "/" ? "bg-primary/10 border border-primary/20" : ""
                  }`}
                  onClick={() => handleCommunityClick(null)}
                  data-testid="community-all"
                >
                  <div className={`flex h-8 w-8 items-center justify-center rounded-md text-sm font-bold ${
                    !activeCommunity && location === "/" 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-muted text-muted-foreground"
                  }`}>
                    <LayoutGrid className="h-4 w-4" />
                  </div>
                  <span className="font-medium text-sm flex-1">All Communities</span>
                  {!activeCommunity && location === "/" && (
                    <Check className="h-4 w-4 text-primary" />
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
              {communities.map((community) => {
                const isSelected = activeCommunity === community.id;
                return (
                  <SidebarMenuItem key={community.id}>
                    <SidebarMenuButton 
                      className={`w-full justify-start gap-3 px-3 py-2.5 rounded-lg cursor-pointer ${
                        isSelected ? "bg-primary/10 border border-primary/20" : ""
                      }`}
                      onClick={() => handleCommunityClick(community.id)}
                      data-testid={`community-${community.id}`}
                    >
                      <div className={`flex h-8 w-8 items-center justify-center rounded-md ${community.color} ${community.textColor} text-sm font-bold ${
                        isSelected ? "ring-2 ring-primary ring-offset-2 ring-offset-sidebar" : ""
                      }`}>
                        {community.shortName}
                      </div>
                      <span className="font-medium text-sm flex-1">{community.name}</span>
                      {isSelected && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
              <SidebarMenuItem>
                <CreateCommunityModal />
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <SidebarGroupLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-0">
              My Industry Groups
            </SidebarGroupLabel>
            <Link href="/groups">
              <Button variant="ghost" size="sm" className="h-6 px-2 text-xs gap-1" data-testid="link-explore-groups">
                Explore
                <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </div>
          <SidebarGroupContent>
            <SidebarMenu>
              {joinedGroups.length > 0 ? (
                joinedGroups.map((group) => {
                  const IconComponent = iconMap[group.icon] || Users;
                  const isActive = location === `/groups/${group.slug}`;
                  return (
                    <SidebarMenuItem key={group.id}>
                      <SidebarMenuButton 
                        asChild
                        className={isActive ? "bg-primary/10 border border-primary/20" : ""}
                      >
                        <Link 
                          href={`/groups/${group.slug}`}
                          data-testid={`group-${group.slug}`}
                        >
                          <IconComponent className="h-5 w-5" />
                          <span className="font-medium text-sm flex-1">{group.name}</span>
                          {group.isVerified && (
                            <Badge variant="outline" className="text-xs px-1">V</Badge>
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })
              ) : (
                <SidebarMenuItem>
                  <div className="px-3 py-4 text-center text-sm text-muted-foreground">
                    <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No groups joined yet</p>
                    <Link href="/groups">
                      <Button variant="outline" size="sm" className="mt-2" data-testid="button-browse-groups">
                        Browse Groups
                      </Button>
                    </Link>
                  </div>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="flex items-center gap-3 cursor-pointer hover-elevate rounded-lg p-2 -m-2" data-testid="user-menu-trigger">
              <Avatar className="h-10 w-10">
                <AvatarImage src={currentUser.avatar || undefined} />
                <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                  {currentUser.displayName.split(" ").map(n => n[0]).join("")}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{currentUser.displayName}</p>
                <p className="text-xs text-muted-foreground truncate">{currentUser.role}</p>
              </div>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuItem onClick={() => setLocation(`/members/${currentUser.id}`)} data-testid="menu-my-profile">
              <User className="mr-2 h-4 w-4" />
              My Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => toast({ title: "Messages", description: "Messaging feature coming soon!" })} data-testid="menu-messages">
              <Mail className="mr-2 h-4 w-4" />
              Messages
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleSettings} data-testid="menu-settings">
              <SettingsIcon className="mr-2 h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} data-testid="menu-logout">
              <LogOutIcon className="mr-2 h-4 w-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
