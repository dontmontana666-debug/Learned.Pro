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
import { Button } from "@/components/ui/button";
import { AISuggestInput, AISuggestTextarea } from "@/components/ui/ai-suggest-input";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Loader2, Sparkles } from "lucide-react";

const courseFormSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must be less than 200 characters"),
  description: z.string().min(1, "Description is required").max(2000, "Description must be less than 2000 characters"),
  category: z.string().min(1, "Category is required"),
  thumbnail: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  isFree: z.boolean().default(true),
  price: z.number().min(0, "Price must be positive").optional(),
});

type CourseFormValues = z.infer<typeof courseFormSchema>;

const defaultCategories = [
  "Web Development",
  "Mobile Development",
  "Data Science",
  "Design",
  "Business",
  "Language",
  "Marketing",
  "Photography",
  "Music",
  "Health & Fitness",
];

interface CreateCourseModalProps {
  children?: React.ReactNode;
  communityId?: string;
}

interface CategorySuggestion {
  label: string;
  category: string;
  count: number;
  isMixed: boolean;
}

export function CreateCourseModal({ children, communityId }: CreateCourseModalProps) {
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

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "",
      thumbnail: "",
      isFree: true,
      price: 0,
    },
  });

  const isFree = form.watch("isFree");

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
        const response = await apiRequest("POST", "/api/suggest-categories", {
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

  const createCourseMutation = useMutation({
    mutationFn: async (data: CourseFormValues) => {
      const response = await apiRequest("POST", "/api/courses", {
        ...data,
        communityId: communityId || "community-1",
        creatorId: "user-1",
        thumbnail: data.thumbnail || null,
        price: data.isFree ? 0 : (data.price || 0),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
      toast({
        title: "Course created",
        description: "Your course has been created successfully.",
      });
      form.reset();
      setCategoryInput("");
      setOpen(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create course. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: CourseFormValues) => {
    createCourseMutation.mutate(data);
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      form.reset();
      setCategoryInput("");
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {children || (
          <Button className="gap-2" data-testid="button-create-course">
            <Plus className="h-4 w-4" />
            Create Course
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]" data-testid="modal-create-course">
        <DialogHeader>
          <DialogTitle className="font-heading">Create Course</DialogTitle>
          <DialogDescription>
            Share your knowledge by creating a new course for the community.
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
                      placeholder="Enter course title"
                      context="Educational course for learners in Sri Lanka"
                      fieldType="title"
                      data-testid="input-course-title"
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
                      placeholder="Describe what students will learn"
                      className="min-h-[100px] resize-none"
                      context="Educational course description for learners"
                      fieldType="description"
                      rows={4}
                      data-testid="input-course-description"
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
                      AI suggestions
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
                        data-testid="input-course-category"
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
                              data-testid={`suggestion-category-${index}`}
                            >
                              <span className="flex items-center justify-between gap-2">
                                <span className={suggestion.isMixed ? "text-primary" : ""}>
                                  {suggestion.category}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {suggestion.isMixed 
                                    ? `${suggestion.count} combined`
                                    : `${suggestion.count} course${suggestion.count !== 1 ? 's' : ''}`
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
              name="thumbnail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Thumbnail URL (optional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="https://example.com/image.jpg"
                      data-testid="input-course-thumbnail"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isFree"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center gap-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="checkbox-course-free"
                    />
                  </FormControl>
                  <FormLabel className="font-normal cursor-pointer">
                    This is a free course
                  </FormLabel>
                </FormItem>
              )}
            />

            {!isFree && (
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price (LKR)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Enter price"
                        data-testid="input-course-price"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                data-testid="button-cancel-course"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createCourseMutation.isPending}
                data-testid="button-submit-course"
              >
                {createCourseMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Create Course
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
