import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AISuggestInput, AISuggestTextarea } from "@/components/ui/ai-suggest-input";
import { Button } from "@/components/ui/button";
import { Plus, Loader2 } from "lucide-react";

const discussionFormSchema = z.object({
  title: z.string().min(1, "Title is required").max(300, "Title must be less than 300 characters"),
  content: z.string().min(1, "Content is required").max(5000, "Content must be less than 5000 characters"),
  category: z.string().min(1, "Category is required"),
});

type DiscussionFormValues = z.infer<typeof discussionFormSchema>;

const categories = [
  "Questions",
  "Resources",
  "Announcements",
  "General",
];

interface CreateDiscussionModalProps {
  children?: React.ReactNode;
  communityId?: string;
}

export function CreateDiscussionModal({ children, communityId }: CreateDiscussionModalProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<DiscussionFormValues>({
    resolver: zodResolver(discussionFormSchema),
    defaultValues: {
      title: "",
      content: "",
      category: "",
    },
  });

  const createDiscussionMutation = useMutation({
    mutationFn: async (data: DiscussionFormValues) => {
      const now = new Date().toISOString();
      const response = await apiRequest("POST", "/api/discussions", {
        ...data,
        communityId: communityId || "community-1",
        authorId: "user-1",
        lastActivityAt: now,
        createdAt: now,
        isPinned: false,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discussions"] });
      toast({
        title: "Discussion started",
        description: "Your discussion has been created successfully.",
      });
      form.reset();
      setOpen(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create discussion. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: DiscussionFormValues) => {
    createDiscussionMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button className="gap-2" data-testid="button-new-discussion">
            <Plus className="h-4 w-4" />
            Start Discussion
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]" data-testid="modal-create-discussion">
        <DialogHeader>
          <DialogTitle className="font-heading">Start Discussion</DialogTitle>
          <DialogDescription>
            Ask a question, share resources, or start a conversation with the community.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <AISuggestInput
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="What would you like to discuss?"
                      context="Community discussion forum"
                      fieldType="title"
                      data-testid="input-discussion-title"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-discussion-category">
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Content</FormLabel>
                  <FormControl>
                    <AISuggestTextarea
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Share your thoughts, questions, or resources..."
                      className="min-h-[150px] resize-none"
                      context="Community discussion forum post"
                      fieldType="content"
                      rows={6}
                      data-testid="input-discussion-content"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                data-testid="button-cancel-discussion"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createDiscussionMutation.isPending}
                data-testid="button-submit-discussion"
              >
                {createDiscussionMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Start Discussion
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
