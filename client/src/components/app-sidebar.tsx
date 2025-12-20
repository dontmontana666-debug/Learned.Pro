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
import {
  Home,
  BookOpen,
  MessageSquare,
  Users,
  Settings,
  LogOut,
  GraduationCap,
  Plus,
} from "lucide-react";

const navItems = [
  { title: "Feed", href: "/", icon: Home },
  { title: "Courses", href: "/courses", icon: BookOpen },
  { title: "Discussions", href: "/discussions", icon: MessageSquare },
  { title: "Members", href: "/members", icon: Users },
];

const currentUser = {
  id: "user-1",
  displayName: "Kasun Perera",
  username: "kasunp",
  avatar: null,
  role: "Community Admin",
};

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar className="border-r border-sidebar-border">
      <SidebarHeader className="p-5">
        <Link href="/" className="flex items-center gap-3">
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
                <SidebarMenuButton className="w-full justify-start gap-3 px-3 py-2.5 rounded-lg">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-blue text-white text-sm font-bold">
                    WD
                  </div>
                  <span className="font-medium text-sm">Web Development</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton className="w-full justify-start gap-3 px-3 py-2.5 rounded-lg">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-teal text-white text-sm font-bold">
                    DS
                  </div>
                  <span className="font-medium text-sm">Data Science SL</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton className="w-full justify-start gap-3 px-3 py-2.5 rounded-lg">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-yellow text-foreground text-sm font-bold">
                    EL
                  </div>
                  <span className="font-medium text-sm">English Learning</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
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
            <Button variant="ghost" size="icon" className="h-8 w-8" data-testid="button-settings">
              <Settings className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" data-testid="button-logout">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
