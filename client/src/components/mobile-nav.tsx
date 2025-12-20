import { Link, useLocation } from "wouter";
import { Home, BookOpen, MessageSquare, Users, Plus, Mail } from "lucide-react";

const navItems = [
  { title: "Feed", href: "/", icon: Home },
  { title: "Classes", href: "/explore-classes", icon: BookOpen },
  { title: "Post", href: "#", icon: Plus, isAction: true },
  { title: "Messages", href: "/messages", icon: Mail },
  { title: "Members", href: "/members", icon: Users },
];

export function MobileNav() {
  const [location, setLocation] = useLocation();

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

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const isActive = !item.isAction && (
            location === item.href || 
            (item.href !== "/" && location.startsWith(item.href))
          );
          
          if (item.isAction) {
            return (
              <button
                key={item.title}
                className="flex flex-col items-center justify-center -mt-6"
                onClick={handleCreatePost}
                data-testid="button-mobile-create"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary shadow-lg">
                  <item.icon className="h-6 w-6 text-primary-foreground" />
                </div>
              </button>
            );
          }
          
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
      </div>
    </nav>
  );
}
