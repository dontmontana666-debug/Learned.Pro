import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AISuggestInput } from "@/components/ui/ai-suggest-input";
import { WritingToolsTextarea } from "@/components/ui/writing-tools-textarea";
import { FileUpload } from "@/components/FileUpload";
import { Image, Link2, Hash, Send, Globe, Lock, Users, UserMinus, ChevronDown, Check, X, AtSign, ExternalLink, Film } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { User } from "@shared/schema";

type ConnectionStatus = Record<string, boolean>;

const postFormSchema = z.object({
  title: z.string().optional(),
  content: z.string().min(1, "Content is required").trim(),
});

type PostFormValues = z.infer<typeof postFormSchema>;

type PrivacyLevel = "private" | "friends" | "public" | "friends_except";

const privacyOptions = [
  { value: "public" as PrivacyLevel, label: "Public", description: "Everyone can see", icon: Globe },
  { value: "friends" as PrivacyLevel, label: "Friends (Classmates)", description: "Only your connections", icon: Users },
  { value: "friends_except" as PrivacyLevel, label: "Friends except...", description: "Exclude specific friends", icon: UserMinus },
  { value: "private" as PrivacyLevel, label: "Only me", description: "Only you can see", icon: Lock },
];

interface CreatePostFormProps {
  onSubmit?: (data: { 
    title?: string; 
    content: string; 
    tags?: string[];
    privacyLevel?: PrivacyLevel;
    excludedUserIds?: string[];
    taggedUserIds?: string[];
    imageUrl?: string;
    linkUrl?: string;
  }) => void;
  isLoading?: boolean;
  communityId?: string;
}

export function CreatePostForm({ onSubmit, isLoading, communityId }: CreatePostFormProps) {
  const [showTitle, setShowTitle] = useState(false);
  const [privacyLevel, setPrivacyLevel] = useState<PrivacyLevel>("public");
  const [excludedUserIds, setExcludedUserIds] = useState<string[]>([]);
  const [showExcludeModal, setShowExcludeModal] = useState(false);
  const [taggedUserIds, setTaggedUserIds] = useState<string[]>([]);
  const [showTagModal, setShowTagModal] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [showMediaUpload, setShowMediaUpload] = useState(false);
  const [mediaType, setMediaType] = useState<"image" | "video" | null>(null);
  const [linkUrl, setLinkUrl] = useState("");
  const [showLinkInput, setShowLinkInput] = useState(false);

  const { data: connections } = useQuery<ConnectionStatus>({
    queryKey: ["/api/connections"],
  });

  const { data: members } = useQuery<User[]>({
    queryKey: ["/api/members"],
  });

  const friends = members?.filter(member => 
    connections && connections[member.id]
  ) || [];

  const taggedMembers = members?.filter(member => taggedUserIds.includes(member.id)) || [];

  const form = useForm<PostFormValues>({
    resolver: zodResolver(postFormSchema),
    defaultValues: {
      title: "",
      content: "",
    },
  });

  const handleFormSubmit = (data: PostFormValues) => {
    onSubmit?.({
      title: showTitle && data.title ? data.title : undefined,
      content: data.content.trim(),
      privacyLevel,
      excludedUserIds: privacyLevel === "friends_except" ? excludedUserIds : undefined,
      taggedUserIds: taggedUserIds.length > 0 ? taggedUserIds : undefined,
      imageUrl: imageUrl.trim() || videoUrl.trim() || undefined,
      linkUrl: linkUrl.trim() || undefined,
    });
    form.reset();
    setShowTitle(false);
    setPrivacyLevel("public");
    setExcludedUserIds([]);
    setTaggedUserIds([]);
    setImageUrl("");
    setVideoUrl("");
    setShowMediaUpload(false);
    setMediaType(null);
    setLinkUrl("");
    setShowLinkInput(false);
  };
  
  const handleMediaUpload = (objectPath: string, fileName: string, fileType: string) => {
    const publicUrl = objectPath.startsWith("/") ? objectPath : `/${objectPath}`;
    if (fileType.startsWith("image/")) {
      setImageUrl(publicUrl);
      setMediaType("image");
    } else if (fileType.startsWith("video/")) {
      setVideoUrl(publicUrl);
      setMediaType("video");
    }
    setShowMediaUpload(false);
  };
  
  const handleRemoveMedia = () => {
    setImageUrl("");
    setVideoUrl("");
    setMediaType(null);
    setShowMediaUpload(false);
  };

  const toggleTagUser = (userId: string) => {
    setTaggedUserIds(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const removeTaggedUser = (userId: string) => {
    setTaggedUserIds(prev => prev.filter(id => id !== userId));
  };

  const handlePrivacySelect = (value: PrivacyLevel) => {
    setPrivacyLevel(value);
    if (value === "friends_except") {
      setShowExcludeModal(true);
    }
  };

  const toggleExcludeUser = (userId: string) => {
    setExcludedUserIds(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const contentValue = form.watch("content");
  const selectedPrivacy = privacyOptions.find(opt => opt.value === privacyLevel);
  const PrivacyIcon = selectedPrivacy?.icon || Globe;

  return (
    <>
      <Card className="animate-fade-in" data-testid="create-post-form">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleFormSubmit)}>
            <CardHeader className="flex flex-row items-start gap-4 space-y-0 pb-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={undefined} />
                <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                  KP
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                {showTitle && (
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem className="mb-3">
                        <FormControl>
                          <AISuggestInput
                            value={field.value || ""}
                            onChange={field.onChange}
                            placeholder="Post title (optional)"
                            className="font-semibold"
                            context="Community learning platform post"
                            fieldType="title"
                            data-testid="input-post-title"
                          />
                        </FormControl>
                        <FormMessage data-testid="error-post-title" />
                      </FormItem>
                    )}
                  />
                )}
                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <WritingToolsTextarea
                          value={field.value}
                          onChange={field.onChange}
                          placeholder="Share something with the community..."
                          className="min-h-[100px] resize-none border-0 focus-visible:ring-0 text-base"
                          data-testid="input-post-content"
                        />
                      </FormControl>
                      <FormMessage data-testid="error-post-content" />
                    </FormItem>
                  )}
                />

                {showMediaUpload && (
                  <div className="mt-3">
                    <FileUpload
                      accept="image/*,video/*"
                      onUploadComplete={handleMediaUpload}
                      onRemove={handleRemoveMedia}
                      label="Upload image or video"
                    />
                  </div>
                )}

                {showLinkInput && (
                  <div className="flex items-center gap-2 mt-3 p-2 rounded-md bg-muted/50">
                    <ExternalLink className="h-4 w-4 text-muted-foreground shrink-0" />
                    <Input
                      type="url"
                      placeholder="Paste link URL..."
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      className="flex-1 h-8 text-sm"
                      data-testid="input-link-url"
                    />
                    {linkUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => { setLinkUrl(""); setShowLinkInput(false); }}
                        data-testid="button-remove-link"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                )}

                {imageUrl && !showMediaUpload && mediaType === "image" && (
                  <div className="mt-3 relative rounded-md overflow-hidden border border-border">
                    <img 
                      src={imageUrl} 
                      alt="Preview" 
                      className="max-h-48 w-full object-cover"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={handleRemoveMedia}
                      data-testid="button-remove-image-preview"
                    >
                      <X className="h-3 w-3 mr-1" />
                      Remove
                    </Button>
                  </div>
                )}
                
                {videoUrl && !showMediaUpload && mediaType === "video" && (
                  <div className="mt-3 relative rounded-md overflow-hidden border border-border">
                    <video
                      src={videoUrl}
                      controls
                      className="max-h-48 w-full"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={handleRemoveMedia}
                      data-testid="button-remove-video-preview"
                    >
                      <X className="h-3 w-3 mr-1" />
                      Remove
                    </Button>
                  </div>
                )}

                {linkUrl && !showLinkInput && (
                  <div className="mt-3 flex items-center gap-2 p-2 rounded-md bg-muted/50">
                    <ExternalLink className="h-4 w-4 text-primary shrink-0" />
                    <a 
                      href={linkUrl} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-sm text-primary hover:underline truncate flex-1"
                    >
                      {linkUrl}
                    </a>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => setLinkUrl("")}
                      data-testid="button-remove-link-preview"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>

            <CardFooter className="flex flex-wrap items-center justify-between gap-2 pt-0 border-t border-card-border">
              <div className="flex items-center gap-1 flex-wrap min-w-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground shrink-0"
                  onClick={() => setShowTitle(!showTitle)}
                  data-testid="button-toggle-title"
                >
                  <Hash className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={`shrink-0 ${imageUrl || videoUrl || showMediaUpload ? "text-primary" : "text-muted-foreground"}`}
                  onClick={() => setShowMediaUpload(!showMediaUpload)}
                  data-testid="button-add-media"
                >
                  {videoUrl ? <Film className="h-4 w-4" /> : <Image className="h-4 w-4" />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={`shrink-0 ${linkUrl || showLinkInput ? "text-primary" : "text-muted-foreground"}`}
                  onClick={() => setShowLinkInput(!showLinkInput)}
                  data-testid="button-add-link"
                >
                  <Link2 className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={`shrink-0 ${taggedUserIds.length > 0 ? "text-primary" : "text-muted-foreground"}`}
                  onClick={() => setShowTagModal(true)}
                  data-testid="button-tag-friends"
                >
                  <AtSign className="h-4 w-4" />
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="gap-1 text-muted-foreground shrink-0"
                      data-testid="button-privacy-selector"
                    >
                      <PrivacyIcon className="h-4 w-4" />
                      <span className="text-xs hidden sm:inline">{selectedPrivacy?.label}</span>
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-56">
                    {privacyOptions.map((option) => (
                      <DropdownMenuItem
                        key={option.value}
                        onClick={() => handlePrivacySelect(option.value)}
                        className="flex items-start gap-3 py-2"
                        data-testid={`privacy-option-${option.value}`}
                      >
                        <option.icon className="h-4 w-4 mt-0.5 shrink-0" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{option.label}</span>
                            {privacyLevel === option.value && (
                              <Check className="h-3 w-3 text-primary" />
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{option.description}</p>
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>

                {privacyLevel === "friends_except" && excludedUserIds.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-xs text-muted-foreground shrink-0"
                    onClick={() => setShowExcludeModal(true)}
                    data-testid="button-edit-excluded"
                  >
                    ({excludedUserIds.length} excluded)
                  </Button>
                )}

                {taggedUserIds.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-xs text-primary shrink-0"
                    onClick={() => setShowTagModal(true)}
                    data-testid="button-edit-tagged"
                  >
                    ({taggedUserIds.length} tagged)
                  </Button>
                )}
              </div>

              <Button
                type="submit"
                disabled={!contentValue?.trim() || isLoading}
                className="gap-2 shrink-0"
                data-testid="button-submit-post"
              >
                <Send className="h-4 w-4" />
                Post
              </Button>
            </CardFooter>

            {taggedMembers.length > 0 && (
              <div className="px-4 pb-3 flex flex-wrap gap-1.5" data-testid="tagged-users-list">
                {taggedMembers.map(member => (
                  <Badge
                    key={member.id}
                    variant="secondary"
                    className="gap-1 pr-1"
                  >
                    <AtSign className="h-3 w-3" />
                    {member.displayName}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-4 w-4 ml-1"
                      onClick={() => removeTaggedUser(member.id)}
                      data-testid={`remove-tagged-${member.id}`}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            )}
          </form>
        </Form>
      </Card>

      <Dialog open={showExcludeModal} onOpenChange={setShowExcludeModal}>
        <DialogContent className="sm:max-w-[400px]" data-testid="modal-exclude-friends">
          <DialogHeader>
            <DialogTitle>Exclude Friends</DialogTitle>
            <DialogDescription>
              Select friends who won't be able to see this post.
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="max-h-[300px] pr-4">
            {friends.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-10 w-10 mx-auto mb-2 opacity-50" />
                <p className="text-sm">You don't have any connections yet.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {friends.map((friend) => (
                  <div
                    key={friend.id}
                    className="flex items-center gap-3 p-2 rounded-md hover-elevate cursor-pointer"
                    onClick={() => toggleExcludeUser(friend.id)}
                    data-testid={`exclude-friend-${friend.id}`}
                  >
                    <Checkbox
                      checked={excludedUserIds.includes(friend.id)}
                      onCheckedChange={() => toggleExcludeUser(friend.id)}
                    />
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={friend.avatar || undefined} />
                      <AvatarFallback className="text-xs">
                        {friend.displayName?.substring(0, 2).toUpperCase() || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{friend.displayName}</p>
                      <p className="text-xs text-muted-foreground truncate">@{friend.username}</p>
                    </div>
                    {excludedUserIds.includes(friend.id) && (
                      <X className="h-4 w-4 text-destructive shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setExcludedUserIds([]);
                setShowExcludeModal(false);
              }}
              data-testid="button-clear-excluded"
            >
              Clear All
            </Button>
            <Button
              onClick={() => setShowExcludeModal(false)}
              data-testid="button-confirm-excluded"
            >
              Done ({excludedUserIds.length} selected)
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showTagModal} onOpenChange={setShowTagModal}>
        <DialogContent className="sm:max-w-[400px]" data-testid="modal-tag-friends">
          <DialogHeader>
            <DialogTitle>Tag Friends</DialogTitle>
            <DialogDescription>
              Select friends to mention in this post. They will be notified.
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="max-h-[300px] pr-4">
            {friends.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-10 w-10 mx-auto mb-2 opacity-50" />
                <p className="text-sm">You don't have any connections yet.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {friends.map((friend) => (
                  <div
                    key={friend.id}
                    className="flex items-center gap-3 p-2 rounded-md hover-elevate cursor-pointer"
                    onClick={() => toggleTagUser(friend.id)}
                    data-testid={`tag-friend-${friend.id}`}
                  >
                    <Checkbox
                      checked={taggedUserIds.includes(friend.id)}
                      onCheckedChange={() => toggleTagUser(friend.id)}
                    />
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={friend.avatar || undefined} />
                      <AvatarFallback className="text-xs">
                        {friend.displayName?.substring(0, 2).toUpperCase() || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{friend.displayName}</p>
                      <p className="text-xs text-muted-foreground truncate">@{friend.username}</p>
                    </div>
                    {taggedUserIds.includes(friend.id) && (
                      <AtSign className="h-4 w-4 text-primary shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setTaggedUserIds([]);
                setShowTagModal(false);
              }}
              data-testid="button-clear-tagged"
            >
              Clear All
            </Button>
            <Button
              onClick={() => setShowTagModal(false)}
              data-testid="button-confirm-tagged"
            >
              Done ({taggedUserIds.length} tagged)
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
