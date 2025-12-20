import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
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
import { MessageSquare, Send, Home, ArrowLeft } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { User, Message as MessageType } from "@shared/schema";

interface ConversationWithDetails {
  id: string;
  createdAt: string;
  participants: User[];
  lastMessage: MessageType | null;
}

interface MessageWithSender extends MessageType {
  sender: User | null;
}

interface ConversationDetail {
  id: string;
  createdAt: string;
  participants: User[];
  messages: MessageWithSender[];
}

export default function Messages() {
  const [, setLocation] = useLocation();
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const currentUserId = "user-1";

  const { data: conversations, isLoading } = useQuery<ConversationWithDetails[]>({
    queryKey: ["/api/messages"],
  });

  const selectedConversation = conversations?.find(c => c.id === selectedConversationId);

  const { data: conversationDetail, isLoading: isLoadingMessages } = useQuery<ConversationDetail>({
    queryKey: ["/api/messages", selectedConversation?.participants.find(p => p.id !== currentUserId)?.id],
    enabled: !!selectedConversation,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (body: string) => {
      if (!selectedConversationId) return;
      const response = await apiRequest("POST", `/api/messages/${selectedConversationId}`, {
        body,
        senderId: currentUserId,
      });
      return response.json();
    },
    onSuccess: () => {
      setMessageInput("");
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (messageInput.trim() && selectedConversationId) {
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

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <div className="flex gap-4 h-[600px]">
            <Skeleton className="w-80 h-full" />
            <Skeleton className="flex-1 h-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <Breadcrumb className="mb-6">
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
            <BreadcrumbPage>Messages</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <h1 className="font-heading text-2xl font-bold mb-6" data-testid="text-messages-title">
        Messages
      </h1>

      <div className="flex gap-4 h-[calc(100vh-240px)] min-h-[500px]">
        <Card className="w-80 shrink-0 flex flex-col">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-sm text-muted-foreground">Conversations</h2>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-2">
              {conversations?.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">No conversations yet</p>
                  <p className="text-xs mt-1">Start a conversation from a member's profile</p>
                </div>
              )}
              {conversations?.map(conversation => {
                const otherUser = getOtherParticipant(conversation.participants);
                if (!otherUser) return null;
                
                const isSelected = selectedConversationId === conversation.id;
                
                return (
                  <button
                    key={conversation.id}
                    onClick={() => setSelectedConversationId(conversation.id)}
                    className={`w-full flex items-center gap-3 p-3 rounded-md text-left transition-colors ${
                      isSelected ? "bg-accent" : "hover-elevate"
                    }`}
                    data-testid={`button-conversation-${conversation.id}`}
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={otherUser.avatar || undefined} />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {otherUser.displayName.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-sm truncate">
                          {otherUser.displayName}
                        </span>
                        {conversation.lastMessage && (
                          <span className="text-xs text-muted-foreground shrink-0">
                            {formatTimeAgo(conversation.lastMessage.createdAt)}
                          </span>
                        )}
                      </div>
                      {conversation.lastMessage && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {conversation.lastMessage.body}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        </Card>

        <Card className="flex-1 flex flex-col">
          {selectedConversation && conversationDetail ? (
            <>
              <div className="p-4 border-b flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  onClick={() => setSelectedConversationId(null)}
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                {(() => {
                  const otherUser = getOtherParticipant(conversationDetail.participants);
                  if (!otherUser) return null;
                  return (
                    <>
                      <Link href={`/members/${otherUser.id}`}>
                        <Avatar className="h-9 w-9 cursor-pointer">
                          <AvatarImage src={otherUser.avatar || undefined} />
                          <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                            {otherUser.displayName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                      </Link>
                      <div>
                        <Link
                          href={`/members/${otherUser.id}`}
                          className="font-semibold text-sm hover:underline"
                          data-testid={`link-user-${otherUser.id}`}
                        >
                          {otherUser.displayName}
                        </Link>
                        <p className="text-xs text-muted-foreground">@{otherUser.username}</p>
                      </div>
                    </>
                  );
                })()}
              </div>

              <ScrollArea className="flex-1 p-4">
                <div className="space-y-4">
                  {conversationDetail.messages.map(message => {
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
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <MessageSquare className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">Select a conversation</p>
                <p className="text-sm mt-1">Choose from your existing conversations or start a new one</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
