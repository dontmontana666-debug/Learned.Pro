import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { MobileNav } from "@/components/mobile-nav";
import { NotificationsDropdown } from "@/components/notifications-dropdown";
import { MessagesBar } from "@/components/messages-bar";
import { CommunityProvider } from "@/contexts/community-context";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

import Home from "@/pages/home";
import ExploreClasses from "@/pages/explore-classes";
import MyClasses from "@/pages/my-classes";
import CreateClass from "@/pages/create-class";
import Discussions from "@/pages/discussions";
import Members from "@/pages/members";
import PostDetail from "@/pages/post-detail";
import ClassDetail from "@/pages/class-detail";
import DiscussionDetail from "@/pages/discussion-detail";
import MemberProfile from "@/pages/member-profile";
import Settings from "@/pages/settings";
import Messages from "@/pages/messages";
import MessagesUser from "@/pages/messages-user";
import CommunityPage from "@/pages/community";
import Discover from "@/pages/discover";
import Notifications from "@/pages/notifications";
import LessonPage from "@/pages/lesson";
import LoginPage from "@/pages/login";
import NotFound from "@/pages/not-found";
import { AuthGuard } from "@/components/auth-guard";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/discover" component={Discover} />
      <Route path="/community/:id" component={CommunityPage} />
      <Route path="/community" component={CommunityPage} />
      <Route path="/posts/:id" component={PostDetail} />
      <Route path="/my-classes" component={MyClasses} />
      <Route path="/classes/create" component={CreateClass} />
      <Route path="/explore-classes" component={ExploreClasses} />
      <Route path="/classes/:id" component={ClassDetail} />
      <Route path="/course/:id" component={ClassDetail} />
      <Route path="/lesson/:id" component={LessonPage} />
      <Route path="/discussions" component={Discussions} />
      <Route path="/discussions/:id" component={DiscussionDetail} />
      <Route path="/members" component={Members} />
      <Route path="/members/:id" component={MemberProfile} />
      <Route path="/settings" component={Settings} />
      <Route path="/messages" component={Messages} />
      <Route path="/messages/:userId" component={MessagesUser} />
      <Route path="/notifications" component={Notifications} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthRouter() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/signup" component={LoginPage} />
      <Route>
        <AuthGuard>
          <AppLayout />
        </AuthGuard>
      </Route>
    </Switch>
  );
}

function AppLayout() {
  const [location] = useLocation();
  const isHomePage = location === "/";
  
  const sidebarStyle = {
    "--sidebar-width": "280px",
    "--sidebar-width-icon": "4rem",
  };

  const handleBack = () => {
    window.history.back();
  };

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 px-4 md:px-6">
            <div className="flex items-center gap-2">
              {!isHomePage && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleBack}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              )}
              <SidebarTrigger 
                className="md:hidden" 
                data-testid="button-sidebar-toggle"
              />
              <div className="hidden md:block">
                <h2 className="font-heading font-semibold text-lg">Welcome back!</h2>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <NotificationsDropdown />
              <ThemeToggle />
            </div>
          </header>
          <main className="flex-1 overflow-auto p-4 md:p-6 pb-24 md:pb-6">
            <Router />
          </main>
        </div>
      </div>
      <MobileNav />
      <MessagesBar />
    </SidebarProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="learnlk-theme">
        <TooltipProvider>
          <CommunityProvider>
            <AuthRouter />
          </CommunityProvider>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
