import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { AISuggestInput, AISuggestTextarea } from "@/components/ui/ai-suggest-input";
import { Image, Link2, Hash, Send } from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";

const postFormSchema = z.object({
  title: z.string().optional(),
  content: z.string().min(1, "Content is required").trim(),
});

type PostFormValues = z.infer<typeof postFormSchema>;

interface CreatePostFormProps {
  onSubmit?: (data: { title?: string; content: string; tags?: string[] }) => void;
  isLoading?: boolean;
}

export function CreatePostForm({ onSubmit, isLoading }: CreatePostFormProps) {
  const [showTitle, setShowTitle] = useState(false);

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
    });
    form.reset();
    setShowTitle(false);
  };

  const contentValue = form.watch("content");

  return (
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
                      <AISuggestTextarea
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="Share something with the community..."
                        className="min-h-[100px] resize-none border-0 focus-visible:ring-0 text-base"
                        context="Community learning platform post content"
                        fieldType="content"
                        data-testid="input-post-content"
                      />
                    </FormControl>
                    <FormMessage data-testid="error-post-content" />
                  </FormItem>
                )}
              />
            </div>
          </CardHeader>

          <CardFooter className="flex items-center justify-between gap-2 pt-0 border-t border-card-border">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-muted-foreground"
                onClick={() => setShowTitle(!showTitle)}
                data-testid="button-toggle-title"
              >
                <Hash className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-muted-foreground"
                data-testid="button-add-image"
              >
                <Image className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-muted-foreground"
                data-testid="button-add-link"
              >
                <Link2 className="h-4 w-4" />
              </Button>
            </div>

            <Button
              type="submit"
              disabled={!contentValue?.trim() || isLoading}
              className="gap-2"
              data-testid="button-submit-post"
            >
              <Send className="h-4 w-4" />
              Post
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
