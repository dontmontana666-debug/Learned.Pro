import { Link, useLocation } from "wouter";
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
  Plus,
  User,
  Mail,
  Settings as SettingsIcon,
  LogOut as LogOutIcon,
  Check,
  Compass,
  Calendar,
  Trophy,
  Info,
  X,
} from "lucide-react";
import learnedLogo from "@assets/IMG_4415_1766214261810.png";
import { useToast } from "@/hooks/use-toast";
import { useCommunity, type CommunityTab } from "@/contexts/community-context";

const globalNavItems = [
  { title: "Feed", href: "/", icon: Home },
  { title: "My Classes", href: "/my-classes", icon: BookOpen },
  { title: "Discussions", href: "/discussions", icon: MessageSquare },
  { title: "Members", href: "/members", icon: Users },
];

const communityNavItems: { title: string; tab: CommunityTab; icon: typeof Home }[] = [
  { title: "Feed", tab: "feed", icon: Home },
  { title: "Classroom", tab: "classroom", icon: BookOpen },
  { title: "My Classes", tab: "my-classes", icon: BookOpen },
  { title: "Calendar", tab: "calendar", icon: Calendar },
  { title: "Ranks", tab: "ranks", icon: Trophy },
  { title: "About", tab: "about", icon: Info },
];

const communityColors: Record<string, { color: string; textColor: string; shortName: string }> = {
  "community-1": { color: "bg-brand-blue", textColor: "text-white", shortName: "WD" },
  "community-2": { color: "bg-brand-teal", textColor: "text-white", shortName: "DS" },
  "community-3": { color: "bg-brand-yellow", textColor: "text-foreground", shortName: "EL" },
};

const currentUser = {
  id: "user-1",
  displayName: "Kasun Perera",
  username: "kasunp",
  avatar: null,
  role: "Community Admin",
};

export function AppSidebar() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const { 
    selectedCommunityId, 
    setSelectedCommunityId, 
    memberships, 
    communities,
    isLoading,
    selectedCommunity,
    activeTab,
    navigateToCommunityTab,
    clearCommunitySelection,
  } = useCommunity();

  const handleCreatePost = () => {
    if (selectedCommunityId) {
      navigateToCommunityTab(selectedCommunityId, "feed");
      setTimeout(() => {
        scrollToAndFocusCreatePost();
      }, 100);
    } else if (location !== "/") {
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

  const handleCommunityClick = (communityId: string) => {
    setSelectedCommunityId(communityId);
    setLocation(`/community/${communityId}`);
  };

  const handleCommunityNavClick = (tab: CommunityTab) => {
    if (selectedCommunityId) {
      navigateToCommunityTab(selectedCommunityId, tab);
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

  const userCommunityIds = memberships.map(m => m.communityId);
  const userCommunities = communities.filter(c => userCommunityIds.includes(c.id));

  return (
    <Sidebar className="border-r border-sidebar-border">
      <SidebarHeader className="p-5">
        <Link href="/" className="flex items-center gap-3" data-testid="link-home-logo">
          <img 
            src={learnedLogo} 
            alt="Learned" 
            className="h-8 w-auto"
          />
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 sidebar-scrollbar">
        {/* Community Header (when community is selected) */}
        {selectedCommunity && (
          <SidebarGroup>
            <div className="flex items-center gap-3 px-2 py-2 mb-2 bg-muted/50 rounded-lg">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                  {selectedCommunity.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <span className="font-semibold text-sm flex-1 truncate">{selectedCommunity.name}</span>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-6 w-6"
                onClick={clearCommunitySelection}
                aria-label="Exit community"
                data-testid="button-exit-community"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </SidebarGroup>
        )}

        {/* Navigation Section */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
            {selectedCommunity ? "Community" : "Navigation"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {selectedCommunity ? (
                communityNavItems.map((item) => {
                  const isActive = activeTab === item.tab;
                  return (
                    <SidebarMenuItem key={item.tab}>
                      <SidebarMenuButton
                        className={`w-full justify-start gap-3 px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "text-sidebar-foreground"
                        }`}
                        onClick={() => handleCommunityNavClick(item.tab)}
                        data-testid={`nav-${item.tab}`}
                      >
                        <item.icon className="h-4 w-4" />
                        <span className="font-medium text-sm">{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })
              ) : (
                globalNavItems.map((item) => {
                  const isActive = location === item.href || 
                    (item.href !== "/" && location.startsWith(item.href + "/"));
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        className={`w-full justify-start gap-3 px-3 py-2 rounded-lg transition-colors ${
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "text-sidebar-foreground"
                        }`}
                      >
                        <Link href={item.href} data-testid={`nav-${item.title.toLowerCase()}`}>
                          <item.icon className="h-4 w-4" />
                          <span className="font-medium text-sm">{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Communities Section */}
        <SidebarGroup className="mt-3">
          <SidebarGroupLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
            Communities
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <CreateCommunityModal fullWidth />
              </SidebarMenuItem>
              <SidebarMenuItem>
                <Link href="/classes/create" className="w-full">
                  <Button 
                    variant="outline"
                    className="w-full gap-2 justify-start"
                    data-testid="button-create-class-sidebar"
                  >
                    <Plus className="h-4 w-4" />
                    Create Class
                  </Button>
                </Link>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <Link href="/discover" className="w-full">
                  <Button 
                    variant="outline" 
                    className="w-full gap-2 justify-start"
                    data-testid="button-discover-communities"
                  >
                    <Compass className="h-4 w-4" />
                    Discover Communities
                  </Button>
                </Link>
              </SidebarMenuItem>
            </SidebarMenu>
            
            {/* My Communities Subsection */}
            <div className="mt-3">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-2 mb-1">
                My Communities
              </p>
              <SidebarMenu>
                {!isLoading && userCommunities.length === 0 && (
                  <p className="text-xs text-muted-foreground px-3 py-1.5">
                    No communities yet
                  </p>
                )}
                {!isLoading && userCommunities.map((community) => {
                  const isSelected = selectedCommunityId === community.id;
                  const colorConfig = communityColors[community.id] || { 
                    color: "bg-muted", 
                    textColor: "text-foreground",
                    shortName: community.name.substring(0, 2).toUpperCase()
                  };
                  return (
                    <SidebarMenuItem key={community.id}>
                      <SidebarMenuButton 
                        className={`w-full justify-start gap-2 px-2 py-1.5 rounded-lg cursor-pointer ${
                          isSelected ? "bg-primary/10 border border-primary/20" : ""
                        }`}
                        onClick={() => handleCommunityClick(community.id)}
                        data-testid={`community-${community.id}`}
                      >
                        <div className={`flex h-6 w-6 items-center justify-center rounded-md ${colorConfig.color} ${colorConfig.textColor} text-xs font-bold ${
                          isSelected ? "ring-2 ring-primary ring-offset-1 ring-offset-sidebar" : ""
                        }`}>
                          {colorConfig.shortName}
                        </div>
                        <span className="font-medium text-sm flex-1 truncate">{community.name}</span>
                        {isSelected && (
                          <Check className="h-3 w-3 text-primary flex-shrink-0" />
                        )}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </div>
          </SidebarGroupContent>
        </SidebarGroup>

      </SidebarContent>

      <SidebarFooter className="flex flex-col gap-3 p-4 border-t border-sidebar-border">
        <Button 
          className="w-full gap-2 font-semibold" 
          onClick={handleCreatePost}
          data-testid="button-create-post"
        >
          <Plus className="h-4 w-4" />
          Create Post
        </Button>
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
            <DropdownMenuItem onClick={() => setLocation("/messages")} data-testid="menu-messages">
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
