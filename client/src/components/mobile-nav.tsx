import { Link, useLocation } from "wouter";
import { Home, BookOpen, MessageSquare, Users, Plus } from "lucide-react";

const navItems = [
  { title: "Feed", href: "/", icon: Home },
  { title: "Courses", href: "/courses", icon: BookOpen },
  { title: "Post", href: "#", icon: Plus, isAction: true },
  { title: "Discuss", href: "/discussions", icon: MessageSquare },
  { title: "Members", href: "/members", icon: Users },
];

export function MobileNav() {
  const [location] = useLocation();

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
