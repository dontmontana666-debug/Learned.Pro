import { Link, useLocation } from "wouter";
import { Home, BookOpen, Users, Plus, Mail } from "lucide-react";
import { useCommunity, type CommunityTab } from "@/contexts/community-context";

const globalNavItems = [
  { title: "Feed", href: "/", icon: Home },
  { title: "My Classes", href: "/my-classes", icon: BookOpen },
  { title: "Messages", href: "/messages", icon: Mail },
  { title: "Members", href: "/members", icon: Users },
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
            <button
              onClick={() => handleCommunityNavClick("feed")}
              className={`flex flex-col items-center justify-center gap-1 px-3 py-2 ${
                activeTab === "feed" ? "text-primary" : "text-muted-foreground"
              }`}
              data-testid="mobile-nav-feed"
            >
              <Home className="h-5 w-5" />
              <span className="text-xs font-medium">Feed</span>
            </button>
            <Link
              href="/my-classes"
              className={`flex flex-col items-center justify-center gap-1 px-3 py-2 ${
                location === "/my-classes" ? "text-primary" : "text-muted-foreground"
              }`}
              data-testid="mobile-nav-my-classes"
            >
              <BookOpen className="h-5 w-5" />
              <span className="text-xs font-medium">My Classes</span>
            </Link>
            <button
              className="flex flex-col items-center justify-center -mt-6"
              onClick={handleCreatePost}
              data-testid="button-mobile-create"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary shadow-lg">
                <Plus className="h-6 w-6 text-primary-foreground" />
              </div>
            </button>
            <Link
              href="/messages"
              className={`flex flex-col items-center justify-center gap-1 px-3 py-2 ${
                location === "/messages" ? "text-primary" : "text-muted-foreground"
              }`}
              data-testid="mobile-nav-messages"
            >
              <Mail className="h-5 w-5" />
              <span className="text-xs font-medium">Messages</span>
            </Link>
            <button
              onClick={() => handleCommunityNavClick("members")}
              className={`flex flex-col items-center justify-center gap-1 px-3 py-2 ${
                activeTab === "members" ? "text-primary" : "text-muted-foreground"
              }`}
              data-testid="mobile-nav-members"
            >
              <Users className="h-5 w-5" />
              <span className="text-xs font-medium">Members</span>
            </button>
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
                  data-testid={`mobile-nav-${item.title.toLowerCase().replace(' ', '-')}`}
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
