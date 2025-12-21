import { Link, useLocation } from "wouter";
import { Home, BookOpen, MessageSquare, Users, Plus, Mail, Calendar, Trophy, Info, MoreHorizontal } from "lucide-react";
import { useCommunity, type CommunityTab } from "@/contexts/community-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const globalNavItems = [
  { title: "Feed", href: "/", icon: Home },
  { title: "My Classes", href: "/my-classes", icon: BookOpen },
  { title: "Messages", href: "/messages", icon: Mail },
  { title: "Members", href: "/members", icon: Users },
];

const communityNavItemsMain: { title: string; tab: CommunityTab; icon: typeof Home }[] = [
  { title: "Feed", tab: "feed", icon: Home },
  { title: "Classroom", tab: "classroom", icon: BookOpen },
];

const communityNavItemsMore: { title: string; tab: CommunityTab; icon: typeof Home }[] = [
  { title: "My Classes", tab: "my-classes", icon: BookOpen },
  { title: "Calendar", tab: "calendar", icon: Calendar },
  { title: "Ranks", tab: "ranks", icon: Trophy },
  { title: "About", tab: "about", icon: Info },
];

export function MobileNav() {
  const [location, setLocation] = useLocation();
  const { 
    selectedCommunityId, 
    selectedCommunity, 
    activeTab, 
    navigateToCommunityTab 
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

  const handleCommunityNavClick = (tab: CommunityTab) => {
    if (selectedCommunityId) {
      navigateToCommunityTab(selectedCommunityId, tab);
    }
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden">
      <div className="flex items-center justify-around h-16 px-2">
        {selectedCommunity ? (
          <>
            {communityNavItemsMain.map((item) => {
              const isActive = activeTab === item.tab;
              return (
                <button
                  key={item.tab}
                  onClick={() => handleCommunityNavClick(item.tab)}
                  className={`flex flex-col items-center justify-center gap-1 px-3 py-2 ${
                    isActive ? "text-primary" : "text-muted-foreground"
                  }`}
                  data-testid={`mobile-nav-${item.tab}`}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="text-xs font-medium">{item.title}</span>
                </button>
              );
            })}
            <button
              className="flex flex-col items-center justify-center -mt-6"
              onClick={handleCreatePost}
              data-testid="button-mobile-create"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary shadow-lg">
                <Plus className="h-6 w-6 text-primary-foreground" />
              </div>
            </button>
            <button
              onClick={() => handleCommunityNavClick("ranks")}
              className={`flex flex-col items-center justify-center gap-1 px-3 py-2 ${
                activeTab === "ranks" ? "text-primary" : "text-muted-foreground"
              }`}
              data-testid="mobile-nav-ranks"
            >
              <Trophy className="h-5 w-5" />
              <span className="text-xs font-medium">Ranks</span>
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className={`flex flex-col items-center justify-center gap-1 px-3 py-2 ${
                    communityNavItemsMore.some(i => i.tab === activeTab && i.tab !== "ranks") ? "text-primary" : "text-muted-foreground"
                  }`}
                  data-testid="mobile-nav-more"
                >
                  <MoreHorizontal className="h-5 w-5" />
                  <span className="text-xs font-medium">More</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="mb-2">
                {communityNavItemsMore.filter(i => i.tab !== "ranks").map((item) => (
                  <DropdownMenuItem 
                    key={item.tab} 
                    onClick={() => handleCommunityNavClick(item.tab)}
                    className={activeTab === item.tab ? "bg-muted" : ""}
                    data-testid={`mobile-nav-more-${item.tab}`}
                  >
                    <item.icon className="h-4 w-4 mr-2" />
                    {item.title}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <>
            {globalNavItems.slice(0, 2).map((item) => {
              const isActive = location === item.href || 
                (item.href !== "/" && location.startsWith(item.href));
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-1 px-3 py-2 ${
                    isActive ? "text-primary" : "text-muted-foreground"
                  }`}
                  data-testid={`mobile-nav-${item.title.toLowerCase()}`}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="text-xs font-medium">{item.title}</span>
                </Link>
              );
            })}
            <button
              className="flex flex-col items-center justify-center -mt-6"
              onClick={handleCreatePost}
              data-testid="button-mobile-create"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary shadow-lg">
                <Plus className="h-6 w-6 text-primary-foreground" />
              </div>
            </button>
            {globalNavItems.slice(2).map((item) => {
              const isActive = location === item.href || 
                (item.href !== "/" && location.startsWith(item.href));
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-1 px-3 py-2 ${
                    isActive ? "text-primary" : "text-muted-foreground"
                  }`}
                  data-testid={`mobile-nav-${item.title.toLowerCase()}`}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="text-xs font-medium">{item.title}</span>
                </Link>
              );
            })}
          </>
        )}
      </div>
    </nav>
  );
}
