import { Link, useLocation, useSearch } from "wouter";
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
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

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

const industryGroups = [
  { id: "tea-exporters", name: "Tea Exporters Network", icon: Leaf, members: "1,247" },
  { id: "gem-traders", name: "Gem Traders Forum", icon: Gem, members: "892" },
  { id: "freelance-devs", name: "Freelance Developers LK", icon: Code, members: "2,341" },
  { id: "tourism-pros", name: "Tourism Professionals", icon: Plane, members: "1,089" },
  { id: "digital-marketers", name: "Digital Marketers", icon: Megaphone, members: "756" },
  { id: "academic-learners", name: "Academic Learners", icon: GraduationCap, members: "3,412" },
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
                  (item.href !== "/" && location.startsWith(item.href));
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
                    !activeCommunity && location === "/" ? "bg-sidebar-accent" : ""
                  }`}
                  onClick={() => handleCommunityClick(null)}
                  data-testid="community-all"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-muted-foreground text-sm font-bold">
                    <LayoutGrid className="h-4 w-4" />
                  </div>
                  <span className="font-medium text-sm">All Communities</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {communities.map((community) => (
                <SidebarMenuItem key={community.id}>
                  <SidebarMenuButton 
                    className={`w-full justify-start gap-3 px-3 py-2.5 rounded-lg cursor-pointer ${
                      activeCommunity === community.id ? "bg-sidebar-accent" : ""
                    }`}
                    onClick={() => handleCommunityClick(community.id)}
                    data-testid={`community-${community.id}`}
                  >
                    <div className={`flex h-8 w-8 items-center justify-center rounded-md ${community.color} ${community.textColor} text-sm font-bold`}>
                      {community.shortName}
                    </div>
                    <span className="font-medium text-sm">{community.name}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              <SidebarMenuItem>
                <CreateCommunityModal />
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-6">
          <SidebarGroupLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
            Industry Groups
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {industryGroups.map((group) => (
                <SidebarMenuItem key={group.id}>
                  <SidebarMenuButton asChild>
                    <Link 
                      href={`/groups/${group.id}`}
                      data-testid={`group-${group.id}`}
                    >
                      <group.icon className="h-5 w-5" />
                      <span className="font-medium text-sm">{group.name}</span>
                      <Badge variant="secondary" className="ml-auto">{group.members}</Badge>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3">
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
          <div className="flex gap-1">
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8" 
              onClick={handleSettings}
              data-testid="button-settings"
            >
              <Settings className="h-4 w-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8" 
              onClick={handleLogout}
              data-testid="button-logout"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
