import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { MessageCircle, X, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDistanceToNow } from "date-fns";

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

export function MessagesBar() {
  const [isOpen, setIsOpen] = useState(false);
  const [, navigate] = useLocation();
  const currentUserId = "user-1";

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ["/api/messages"],
  });

  const getOtherParticipant = (conversation: Conversation) => {
    return conversation.participants.find((p) => p.id !== currentUserId) || conversation.participants[0];
  };

  const handleConversationClick = (conversation: Conversation) => {
    const other = getOtherParticipant(conversation);
    navigate(`/messages/${other.id}`);
    setIsOpen(false);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 hidden md:block" data-testid="messages-bar">
      {isOpen ? (
        <Card className="w-80 shadow-lg">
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
