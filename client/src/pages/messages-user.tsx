import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useEffect, useRef } from "react";
import { Link, useParams } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Breadcrumb, 
  BreadcrumbList, 
  BreadcrumbItem, 
  BreadcrumbLink, 
  BreadcrumbSeparator, 
  BreadcrumbPage 
} from "@/components/ui/breadcrumb";
import { Send, Home, ArrowLeft } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { User, Message as MessageType } from "@shared/schema";

interface MessageWithSender extends MessageType {
  sender: User | null;
}

interface ConversationDetail {
  id: string;
  createdAt: string;
  participants: User[];
  messages: MessageWithSender[];
}

export default function MessagesUser() {
  const { userId } = useParams<{ userId: string }>();
  const [messageInput, setMessageInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const currentUserId = "user-1";

  const { data: conversation, isLoading, error } = useQuery<ConversationDetail>({
    queryKey: ["/api/messages", userId],
    enabled: !!userId,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (body: string) => {
      if (!conversation?.id) return;
      const response = await apiRequest("POST", `/api/messages/${conversation.id}`, {
        body,
        senderId: currentUserId,
      });
      return response.json();
    },
    onSuccess: () => {
      setMessageInput("");
      queryClient.invalidateQueries({ queryKey: ["/api/messages", userId] });
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (messageInput.trim() && conversation?.id) {
      sendMessageMutation.mutate(messageInput.trim());
    }
  };

  const getOtherParticipant = (participants: User[]): User | undefined => {
    return participants.find(p => p.id !== currentUserId);
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversation?.messages]);

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-[600px] w-full" />
        </div>
      </div>
    );
  }

  if (error || !conversation) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/messages">
            <Button variant="ghost" className="gap-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              Back to Messages
            </Button>
          </Link>
        </div>
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">Unable to load conversation</p>
        </Card>
      </div>
    );
  }

  const otherUser = getOtherParticipant(conversation.participants);

  return (
    <div className="max-w-3xl mx-auto h-[calc(100vh-180px)] flex flex-col">
      <Breadcrumb className="mb-4">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/" className="flex items-center gap-1">
                <Home className="h-4 w-4" />
                Home
              </Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/messages">Messages</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{otherUser?.displayName || "Conversation"}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <Card className="flex-1 flex flex-col min-h-0">
        <div className="p-4 border-b flex items-center gap-3">
          <Link href="/messages">
            <Button variant="ghost" size="icon" data-testid="button-back-icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          {otherUser && (
            <>
              <Link href={`/members/${otherUser.id}`}>
                <Avatar className="h-10 w-10 cursor-pointer">
                  <AvatarImage src={otherUser.avatar || undefined} />
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {otherUser.displayName.charAt(0)}
                  </AvatarFallback>
                </Avatar>
              </Link>
              <div>
                <Link
                  href={`/members/${otherUser.id}`}
                  className="font-semibold hover:underline"
                  data-testid={`link-user-profile-${otherUser.id}`}
                >
                  {otherUser.displayName}
                </Link>
                <p className="text-sm text-muted-foreground">@{otherUser.username}</p>
              </div>
            </>
          )}
        </div>

        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          <div className="space-y-4">
            {conversation.messages.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <p className="text-sm">No messages yet</p>
                <p className="text-xs mt-1">Start the conversation!</p>
              </div>
            )}
            {conversation.messages.map(message => {
              const isOwnMessage = message.senderId === currentUserId;
              return (
                <div
                  key={message.id}
                  className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                  data-testid={`message-${message.id}`}
                >
                  <div className="flex items-end gap-2 max-w-[75%]">
                    {!isOwnMessage && message.sender && (
                      <Avatar className="h-7 w-7">
                        <AvatarImage src={message.sender.avatar || undefined} />
                        <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                          {message.sender.displayName.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={`rounded-lg px-4 py-2 ${
                        isOwnMessage
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      }`}
                    >
                      <p className="text-sm">{message.body}</p>
                      <p className={`text-xs mt-1 ${
                        isOwnMessage ? "text-primary-foreground/70" : "text-muted-foreground"
                      }`}>
                        {formatTimeAgo(message.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>

        <form onSubmit={handleSendMessage} className="p-4 border-t">
          <div className="flex gap-2">
            <Input
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder="Type a message..."
              className="flex-1"
              data-testid="input-message"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!messageInput.trim() || sendMessageMutation.isPending}
              data-testid="button-send-message"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
