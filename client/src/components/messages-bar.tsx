import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { MessageCircle, X, ChevronLeft, Send, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { formatDistanceToNow } from "date-fns";
import { apiRequest } from "@/lib/queryClient";

type Conversation = {
  id: string;
  participants: Array<{
    id: string;
    displayName: string;
    avatar: string | null;
  }>;
  lastMessage: {
    content: string;
    createdAt: string;
  } | null;
};

type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
};

type ConversationDetail = {
  id: string;
  participants: Array<{
    id: string;
    displayName: string;
    avatar: string | null;
  }>;
  messages: Message[];
};

export function MessagesBar() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeChat, setActiveChat] = useState<{ odisplay: string; odavatar: string | null; otherId: string; conversationId: string } | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentUserId = "user-1";

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ["/api/messages"],
  });

  const { data: conversationDetail } = useQuery<ConversationDetail>({
    queryKey: ["/api/messages", activeChat?.otherId],
    enabled: !!activeChat?.otherId,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async ({ conversationId, content }: { conversationId: string; content: string }) => {
      const response = await apiRequest("POST", `/api/messages/${conversationId}`, {
        senderId: currentUserId,
        body: content,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/messages", activeChat?.otherId] });
      setMessageInput("");
    },
  });

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [conversationDetail?.messages]);

  const getOtherParticipant = (conversation: Conversation) => {
    return conversation.participants.find((p) => p.id !== currentUserId) || conversation.participants[0];
  };

  const handleConversationClick = (conversation: Conversation) => {
    const other = getOtherParticipant(conversation);
    setActiveChat({
      odisplay: other.displayName,
      odavatar: other.avatar,
      otherId: other.id,
      conversationId: conversation.id,
    });
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeChat?.conversationId) return;
    sendMessageMutation.mutate({
      conversationId: activeChat.conversationId,
      content: messageInput.trim(),
    });
  };

  const handleBack = () => {
    setActiveChat(null);
  };

  const handleOpenFullScreen = () => {
    if (activeChat) {
      navigate(`/messages/${activeChat.otherId}`);
      setIsOpen(false);
      setActiveChat(null);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 hidden md:block" data-testid="messages-bar">
      {isOpen ? (
        <Card className="w-80 shadow-lg">
          {activeChat ? (
            <>
              <div className="flex items-center gap-2 p-3 border-b">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={handleBack}
                  data-testid="button-back-to-conversations"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarImage src={activeChat.odavatar || undefined} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                    {activeChat.odisplay.split(" ").map((n) => n[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <span className="font-semibold text-sm flex-1 truncate">{activeChat.odisplay}</span>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={handleOpenFullScreen}
                  data-testid="button-fullscreen-chat"
                >
                  <Maximize2 className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => { setIsOpen(false); setActiveChat(null); }}
                  data-testid="button-close-chat"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <ScrollArea className="h-72 p-3">
                <div className="space-y-3">
                  {conversationDetail?.messages.map((message) => {
                    const isOwn = message.senderId === currentUserId;
                    return (
                      <div
                        key={message.id}
                        className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                            isOwn
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted"
                          }`}
                          data-testid={`message-bubble-${message.id}`}
                        >
                          {message.body}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              <form onSubmit={handleSendMessage} className="p-2 border-t flex gap-2">
                <Input
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1"
                  data-testid="input-chat-message"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={!messageInput.trim() || sendMessageMutation.isPending}
                  data-testid="button-send-chat-message"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 p-3 border-b">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-primary" />
                  <span className="font-semibold">Messages</span>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setIsOpen(false)}
                  data-testid="button-close-messages-bar"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <ScrollArea className="h-80">
                {conversations.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground text-sm">
                    No conversations yet
                  </div>
                ) : (
                  <div className="p-2">
                    {conversations.map((conversation) => {
                      const other = getOtherParticipant(conversation);
                      return (
                        <button
                          key={conversation.id}
                          onClick={() => handleConversationClick(conversation)}
                          className="w-full flex items-center gap-3 p-2 rounded-md hover-elevate text-left"
                          data-testid={`conversation-item-${conversation.id}`}
                        >
                          <Avatar className="h-10 w-10 shrink-0">
                            <AvatarImage src={other.avatar || undefined} />
                            <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                              {other.displayName.split(" ").map((n) => n[0]).join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm truncate">{other.displayName}</div>
                            {conversation.lastMessage && (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <span className="truncate flex-1">
                                  {conversation.lastMessage.content}
                                </span>
                                <span className="shrink-0">
                                  {formatDistanceToNow(new Date(conversation.lastMessage.createdAt), { addSuffix: false })}
                                </span>
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
              <div className="p-2 border-t">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    navigate("/messages");
                    setIsOpen(false);
                  }}
                  data-testid="button-view-all-messages"
                >
                  View All Messages
                </Button>
              </div>
            </>
          )}
        </Card>
      ) : (
        <Button
          size="lg"
          className="rounded-full shadow-lg h-14 w-14"
          onClick={() => setIsOpen(true)}
          data-testid="button-open-messages-bar"
        >
          <MessageCircle className="h-6 w-6" />
          {conversations.length > 0 && (
            <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center">
              {conversations.length}
            </span>
          )}
        </Button>
      )}
    </div>
  );
}
