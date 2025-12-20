import { useState, useEffect, useRef } from "react";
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
import { Input } from "@/components/ui/input";
import { AISuggestInput, AISuggestTextarea } from "@/components/ui/ai-suggest-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Loader2, Sparkles } from "lucide-react";

const communityFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  description: z.string().min(1, "Description is required").max(500, "Description must be less than 500 characters"),
  category: z.string().min(1, "Category is required"),
  icon: z.string().min(1, "Icon color is required"),
  isPublic: z.boolean().default(true),
});

type CommunityFormValues = z.infer<typeof communityFormSchema>;

const defaultCategories = [
  "Technology",
  "Education",
  "Business",
  "Arts & Design",
  "Science",
  "Languages",
  "Health & Wellness",
  "Career Development",
  "Programming",
  "Data & Analytics",
  "Marketing",
  "Finance",
  "Personal Development",
  "Other",
];

interface CategorySuggestion {
  label: string;
  category: string;
  count: number;
  isMixed: boolean;
}

const iconColors = [
  { value: "bg-brand-blue", label: "Blue", preview: "bg-blue-500" },
  { value: "bg-brand-teal", label: "Teal", preview: "bg-teal-500" },
  { value: "bg-brand-yellow", label: "Yellow", preview: "bg-yellow-500" },
  { value: "bg-primary", label: "Orange", preview: "bg-orange-500" },
  { value: "bg-purple-500", label: "Purple", preview: "bg-purple-500" },
  { value: "bg-green-500", label: "Green", preview: "bg-green-500" },
  { value: "bg-pink-500", label: "Pink", preview: "bg-pink-500" },
  { value: "bg-red-500", label: "Red", preview: "bg-red-500" },
];

interface CreateCommunityModalProps {
  children?: React.ReactNode;
  fullWidth?: boolean;
}

export function CreateCommunityModal({ children, fullWidth }: CreateCommunityModalProps) {
  const [open, setOpen] = useState(false);
  const [categoryInput, setCategoryInput] = useState("");
  const [suggestions, setSuggestions] = useState<CategorySuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout>();
  const { toast } = useToast();

  const form = useForm<CommunityFormValues>({
    resolver: zodResolver(communityFormSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "",
      icon: "",
      isPublic: true,
    },
  });

  useEffect(() => {
    if (categoryInput.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(async () => {
      setIsLoadingSuggestions(true);
      try {
        const response = await apiRequest("POST", "/api/suggest-community-categories", {
          query: categoryInput,
        });
        const data = await response.json();
        setSuggestions(data.suggestions || []);
        setShowSuggestions(true);
        setSelectedIndex(-1);
      } catch {
        const filtered = defaultCategories
          .filter(cat => cat.toLowerCase().includes(categoryInput.toLowerCase()))
          .map(cat => ({ label: cat, category: cat, count: 0, isMixed: false }));
        setSuggestions(filtered);
        setShowSuggestions(filtered.length > 0);
      } finally {
        setIsLoadingSuggestions(false);
      }
    }, 300);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [categoryInput]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Enter" && selectedIndex >= 0) {
      e.preventDefault();
      selectCategory(suggestions[selectedIndex]);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  const selectCategory = (suggestion: CategorySuggestion) => {
    setCategoryInput(suggestion.category);
    form.setValue("category", suggestion.category);
    setShowSuggestions(false);
    setSelectedIndex(-1);
  };

  const createCommunityMutation = useMutation({
    mutationFn: async (data: CommunityFormValues) => {
      const response = await apiRequest("POST", "/api/communities", {
        ...data,
        creatorId: "user-1",
        coverImage: null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/communities"] });
      toast({
        title: "Community created",
        description: "Your community has been created successfully.",
      });
      handleOpenChange(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create community. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: CommunityFormValues) => {
    createCommunityMutation.mutate(data);
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      form.reset();
      setCategoryInput("");
      setSuggestions([]);
      setShowSuggestions(false);
      setSelectedIndex(-1);
    }
  };

  const selectedIcon = form.watch("icon");

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {children || (fullWidth ? (
          <Button variant="outline" className="w-full gap-2 justify-start" data-testid="button-create-community">
            <Plus className="h-4 w-4" />
            Create Community
          </Button>
        ) : (
          <Button variant="ghost" size="sm" className="w-full justify-start gap-3 px-3 py-2.5" data-testid="button-create-community">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
              <Plus className="h-4 w-4" />
            </div>
            <span className="font-medium text-sm">Create Community</span>
          </Button>
        ))}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]" data-testid="modal-create-community">
        <DialogHeader>
          <DialogTitle className="font-heading">Create Community</DialogTitle>
          <DialogDescription>
            Build a new community to connect learners with similar interests.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Community Name</FormLabel>
                  <FormControl>
                    <AISuggestInput
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Enter community name"
                      context="Educational community for learners in Sri Lanka"
                      fieldType="name"
                      data-testid="input-community-name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <AISuggestTextarea
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Describe what this community is about"
                      className="min-h-[80px] resize-none"
                      context="Educational community description"
                      fieldType="description"
                      rows={3}
                      data-testid="input-community-description"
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
                  <FormLabel className="flex items-center gap-2">
                    Category
                    <span className="flex items-center gap-1 text-xs text-muted-foreground font-normal">
                      <Sparkles className="h-3 w-3" />
                      Suggestions
                    </span>
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        ref={inputRef}
                        placeholder="Type to search or create a category..."
                        value={categoryInput}
                        onChange={(e) => {
                          setCategoryInput(e.target.value);
                          field.onChange(e.target.value);
                        }}
                        onFocus={() => {
                          if (suggestions.length > 0) {
                            setShowSuggestions(true);
                          }
                        }}
                        onKeyDown={handleKeyDown}
                        data-testid="input-community-category"
                        autoComplete="off"
                      />
                      {isLoadingSuggestions && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                        </div>
                      )}
                      {showSuggestions && suggestions.length > 0 && (
                        <div
                          ref={suggestionsRef}
                          className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-md overflow-hidden"
                        >
                          {suggestions.map((suggestion, index) => (
                            <button
                              key={suggestion.category}
                              type="button"
                              className={`w-full px-3 py-2 text-left text-sm hover-elevate ${
                                index === selectedIndex ? "bg-accent" : ""
                              }`}
                              onClick={() => selectCategory(suggestion)}
                              data-testid={`suggestion-community-category-${index}`}
                            >
                              <span className="flex items-center justify-between gap-2">
                                <span className={suggestion.isMixed ? "text-primary" : ""}>
                                  {suggestion.category}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {suggestion.isMixed 
                                    ? `${suggestion.count} combined`
                                    : `${suggestion.count} communit${suggestion.count !== 1 ? 'ies' : 'y'}`
                                  }
                                </span>
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    Start typing to see suggestions or enter your own custom category
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="icon"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Icon Color</FormLabel>
                  <div className="flex flex-wrap gap-2">
                    {iconColors.map((color) => (
                      <button
                        key={color.value}
                        type="button"
                        onClick={() => field.onChange(color.value)}
                        className={`h-10 w-10 rounded-md ${color.preview} transition-all ${
                          selectedIcon === color.value
                            ? "ring-2 ring-primary ring-offset-2"
                            : "opacity-70"
                        }`}
                        data-testid={`icon-color-${color.label.toLowerCase()}`}
                        title={color.label}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isPublic"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center gap-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="checkbox-community-public"
                    />
                  </FormControl>
                  <FormLabel className="font-normal cursor-pointer">
                    Make this community public
                  </FormLabel>
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                data-testid="button-cancel-community"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createCommunityMutation.isPending}
                data-testid="button-submit-community"
              >
                {createCommunityMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Create Community
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
