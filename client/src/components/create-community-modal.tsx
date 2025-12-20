import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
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
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AISuggestInput, AISuggestTextarea } from "@/components/ui/ai-suggest-input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Plus, 
  Loader2, 
  Sparkles, 
  Check, 
  ChevronRight, 
  ChevronLeft,
  Trophy,
  Shield,
  Users,
  DollarSign,
  BookOpen,
  Target,
  Trash2,
  GripVertical
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STEPS = [
  { id: 1, title: "Basic Info", description: "Name and description", icon: BookOpen },
  { id: 2, title: "Access & Pricing", description: "Who can join", icon: DollarSign },
  { id: 3, title: "Guidelines", description: "Community rules", icon: Shield },
  { id: 4, title: "Levels", description: "Gamification setup", icon: Trophy },
  { id: 5, title: "Onboarding", description: "Welcome checklist", icon: Target },
];

const communityFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  description: z.string().min(1, "Description is required").max(500, "Description must be less than 500 characters"),
  category: z.string().min(1, "Category is required"),
  icon: z.string().min(1, "Icon color is required"),
  language: z.string().default("english"),
  accessType: z.enum(["free", "paid", "invite_only"]).default("free"),
  monthlyPrice: z.number().optional(),
  yearlyPrice: z.number().optional(),
  guidelines: z.string().optional(),
});

type CommunityFormValues = z.infer<typeof communityFormSchema>;

interface LevelConfig {
  level: number;
  name: string;
  pointsRequired: number;
  unlockReward: string;
}

interface ChecklistItemConfig {
  title: string;
  description: string;
  order: number;
}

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

const defaultLevels: LevelConfig[] = [
  { level: 1, name: "Newcomer", pointsRequired: 0, unlockReward: "Welcome to the community!" },
  { level: 2, name: "Active Member", pointsRequired: 100, unlockReward: "Access to exclusive discussions" },
  { level: 3, name: "Contributor", pointsRequired: 300, unlockReward: "Can create polls" },
  { level: 4, name: "Rising Star", pointsRequired: 600, unlockReward: "Profile badge" },
  { level: 5, name: "Expert", pointsRequired: 1000, unlockReward: "Access to premium content" },
  { level: 6, name: "Leader", pointsRequired: 2000, unlockReward: "Can host events" },
  { level: 7, name: "Champion", pointsRequired: 4000, unlockReward: "Featured member spotlight" },
  { level: 8, name: "Legend", pointsRequired: 6000, unlockReward: "All courses unlocked" },
];

const defaultChecklist: ChecklistItemConfig[] = [
  { title: "Complete your profile", description: "Add a photo and bio to introduce yourself", order: 1 },
  { title: "Read community guidelines", description: "Understand our community values and rules", order: 2 },
  { title: "Introduce yourself", description: "Create your first post in the community", order: 3 },
  { title: "Explore courses", description: "Browse available learning content", order: 4 },
];

const defaultGuidelines = `Welcome to our community! Please follow these guidelines:

1. **Be Respectful**: Treat all members with kindness and respect. No harassment, discrimination, or hate speech.

2. **Stay On Topic**: Keep discussions relevant to our community's focus and purpose.

3. **No Spam**: Avoid excessive self-promotion or repetitive content.

4. **Share Knowledge**: Help others learn by sharing your expertise and experiences.

5. **Protect Privacy**: Don't share personal information about yourself or others without consent.

6. **Give Credit**: When sharing others' work, always give proper attribution.

7. **Report Issues**: If you see content that violates these guidelines, please report it to moderators.`;

interface CreateCommunityModalProps {
  children?: React.ReactNode;
  fullWidth?: boolean;
}

export function CreateCommunityModal({ children, fullWidth }: CreateCommunityModalProps) {
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [levels, setLevels] = useState<LevelConfig[]>(defaultLevels);
  const [checklist, setChecklist] = useState<ChecklistItemConfig[]>(defaultChecklist);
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
      language: "english",
      accessType: "free",
      monthlyPrice: undefined,
      yearlyPrice: undefined,
      guidelines: defaultGuidelines,
    },
  });

  const accessType = form.watch("accessType");
  const selectedIcon = form.watch("icon");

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
      // Recalculate checklist orders based on current array position
      const orderedChecklist = checklist
        .filter(item => item.title.trim() !== "")
        .map((item, index) => ({
          ...item,
          order: index + 1,
        }));

      // Filter out levels with empty names
      const validLevels = levels.filter(level => level.name.trim() !== "");

      const response = await apiRequest("POST", "/api/communities/setup", {
        community: {
          ...data,
          creatorId: "user-1",
          coverImage: null,
          isPublic: data.accessType !== "invite_only",
          setupComplete: true,
        },
        levels: validLevels,
        checklistItems: orderedChecklist,
      });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/communities"] });
      queryClient.invalidateQueries({ queryKey: ["/api/memberships"] });
      toast({
        title: "Community created!",
        description: "Your community has been set up successfully.",
      });
      handleOpenChange(false);
      if (data.community?.id) {
        navigate(`/community/${data.community.id}`);
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create community. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    const data = form.getValues();
    createCommunityMutation.mutate(data);
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      form.reset();
      setCurrentStep(1);
      setLevels(defaultLevels);
      setChecklist(defaultChecklist);
      setCategoryInput("");
      setSuggestions([]);
      setShowSuggestions(false);
      setSelectedIndex(-1);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return form.watch("name") && form.watch("description") && form.watch("category") && form.watch("icon");
      case 2:
        if (accessType === "paid") {
          return form.watch("monthlyPrice") && form.watch("monthlyPrice")! > 0;
        }
        return true;
      case 3:
        return true;
      case 4:
        return levels.length > 0;
      case 5:
        return true;
      default:
        return true;
    }
  };

  const goNext = () => {
    if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const goBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const addLevel = () => {
    const maxLevel = Math.max(...levels.map(l => l.level), 0);
    const lastPoints = levels.length > 0 ? levels[levels.length - 1].pointsRequired : 0;
    setLevels([...levels, {
      level: maxLevel + 1,
      name: `Level ${maxLevel + 1}`,
      pointsRequired: lastPoints + 1000,
      unlockReward: "",
    }]);
  };

  const removeLevel = (index: number) => {
    setLevels(levels.filter((_, i) => i !== index));
  };

  const updateLevel = (index: number, field: keyof LevelConfig, value: string | number) => {
    const newLevels = [...levels];
    newLevels[index] = { ...newLevels[index], [field]: value };
    setLevels(newLevels);
  };

  const addChecklistItem = () => {
    const maxOrder = Math.max(...checklist.map(c => c.order), 0);
    setChecklist([...checklist, {
      title: "",
      description: "",
      order: maxOrder + 1,
    }]);
  };

  const removeChecklistItem = (index: number) => {
    setChecklist(checklist.filter((_, i) => i !== index));
  };

  const updateChecklistItem = (index: number, field: keyof ChecklistItemConfig, value: string | number) => {
    const newChecklist = [...checklist];
    newChecklist[index] = { ...newChecklist[index], [field]: value };
    setChecklist(newChecklist);
  };

  const progressPercent = (currentStep / STEPS.length) * 100;

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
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
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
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
                          className={`h-8 w-8 rounded-md ${color.preview} transition-all ${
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
                name="language"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Language</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-language">
                          <SelectValue placeholder="Select language" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="english">English</SelectItem>
                        <SelectItem value="sinhala">Sinhala</SelectItem>
                        <SelectItem value="tamil">Tamil</SelectItem>
                        <SelectItem value="mixed">Mixed</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="accessType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Access Type</FormLabel>
                  <FormDescription>Choose who can join your community</FormDescription>
                  <div className="grid grid-cols-3 gap-3 pt-2">
                    {[
                      { value: "free", label: "Free", desc: "Anyone can join", icon: Users },
                      { value: "paid", label: "Paid", desc: "Subscription required", icon: DollarSign },
                      { value: "invite_only", label: "Invite Only", desc: "Approval required", icon: Shield },
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => field.onChange(option.value)}
                        className={`p-4 rounded-lg border-2 text-left transition-all ${
                          field.value === option.value
                            ? "border-primary bg-primary/5"
                            : "border-border hover-elevate"
                        }`}
                        data-testid={`access-type-${option.value}`}
                      >
                        <option.icon className={`h-5 w-5 mb-2 ${field.value === option.value ? "text-primary" : "text-muted-foreground"}`} />
                        <div className="font-medium text-sm">{option.label}</div>
                        <div className="text-xs text-muted-foreground">{option.desc}</div>
                      </button>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {accessType === "paid" && (
              <div className="space-y-4 pt-4 border-t">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Subscription Pricing (LKR)
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="monthlyPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Monthly Price</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="e.g. 500"
                            value={field.value || ""}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                            data-testid="input-monthly-price"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="yearlyPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Yearly Price (optional)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="e.g. 5000"
                            value={field.value || ""}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                            data-testid="input-yearly-price"
                          />
                        </FormControl>
                        <FormDescription>Offer a discount for annual billing</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            )}
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Shield className="h-4 w-4" />
              <span>Set clear rules to maintain a healthy community</span>
            </div>
            <FormField
              control={form.control}
              name="guidelines"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Community Guidelines</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Enter your community guidelines..."
                      className="min-h-[250px] resize-none font-mono text-sm"
                      data-testid="textarea-guidelines"
                    />
                  </FormControl>
                  <FormDescription>
                    Use markdown formatting for headers and lists
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Trophy className="h-4 w-4" />
                <span>Reward members as they engage with your community</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addLevel}
                data-testid="button-add-level"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Level
              </Button>
            </div>
            <ScrollArea className="h-[300px] pr-4">
              <div className="space-y-3">
                {levels.map((level, index) => (
                  <div
                    key={index}
                    className="p-3 border rounded-lg space-y-3"
                    data-testid={`level-config-${index}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <GripVertical className="h-4 w-4 text-muted-foreground" />
                        <Badge variant="secondary">Level {level.level}</Badge>
                      </div>
                      {levels.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeLevel(index)}
                          data-testid={`button-remove-level-${index}`}
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-muted-foreground">Name</label>
                        <Input
                          value={level.name}
                          onChange={(e) => updateLevel(index, "name", e.target.value)}
                          placeholder="Level name"
                          className="mt-1"
                          data-testid={`input-level-name-${index}`}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Points Required</label>
                        <Input
                          type="number"
                          value={level.pointsRequired}
                          onChange={(e) => updateLevel(index, "pointsRequired", parseInt(e.target.value) || 0)}
                          placeholder="0"
                          className="mt-1"
                          data-testid={`input-level-points-${index}`}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Unlock Reward</label>
                      <Input
                        value={level.unlockReward}
                        onChange={(e) => updateLevel(index, "unlockReward", e.target.value)}
                        placeholder="What do members unlock at this level?"
                        className="mt-1"
                        data-testid={`input-level-reward-${index}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        );

      case 5:
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Target className="h-4 w-4" />
                <span>Help new members get started with your community</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addChecklistItem}
                data-testid="button-add-checklist"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Task
              </Button>
            </div>
            <ScrollArea className="h-[300px] pr-4">
              <div className="space-y-3">
                {checklist.map((item, index) => (
                  <div
                    key={index}
                    className="p-3 border rounded-lg space-y-3"
                    data-testid={`checklist-item-${index}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <GripVertical className="h-4 w-4 text-muted-foreground" />
                        <Badge variant="outline">{index + 1}</Badge>
                      </div>
                      {checklist.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeChecklistItem(index)}
                          data-testid={`button-remove-checklist-${index}`}
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      )}
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Task Title</label>
                      <Input
                        value={item.title}
                        onChange={(e) => updateChecklistItem(index, "title", e.target.value)}
                        placeholder="What should members do?"
                        className="mt-1"
                        data-testid={`input-checklist-title-${index}`}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Description</label>
                      <Input
                        value={item.description}
                        onChange={(e) => updateChecklistItem(index, "description", e.target.value)}
                        placeholder="Brief explanation of this task"
                        className="mt-1"
                        data-testid={`input-checklist-desc-${index}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        );

      default:
        return null;
    }
  };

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
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-hidden flex flex-col" data-testid="modal-create-community">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="font-heading flex items-center gap-2">
            {(() => {
              const StepIcon = STEPS[currentStep - 1].icon;
              return <StepIcon className="h-5 w-5 text-primary" />;
            })()}
            {STEPS[currentStep - 1].title}
          </DialogTitle>
          <DialogDescription>
            {STEPS[currentStep - 1].description} - Step {currentStep} of {STEPS.length}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-shrink-0 space-y-3">
          <Progress value={progressPercent} className="h-2" />
          <div className="flex justify-between px-1">
            {STEPS.map((step) => (
              <div
                key={step.id}
                className={`flex flex-col items-center gap-1 ${
                  step.id === currentStep
                    ? "text-primary"
                    : step.id < currentStep
                    ? "text-primary/60"
                    : "text-muted-foreground"
                }`}
              >
                <div
                  className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-medium ${
                    step.id < currentStep
                      ? "bg-primary text-primary-foreground"
                      : step.id === currentStep
                      ? "bg-primary/20 text-primary border-2 border-primary"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {step.id < currentStep ? <Check className="h-3 w-3" /> : step.id}
                </div>
              </div>
            ))}
          </div>
        </div>

        <Form {...form}>
          <form className="flex-1 overflow-hidden flex flex-col">
            <div className="flex-1 overflow-y-auto py-4">
              {renderStepContent()}
            </div>

            <div className="flex-shrink-0 flex justify-between gap-3 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={currentStep === 1 ? () => handleOpenChange(false) : goBack}
                data-testid="button-back-step"
              >
                {currentStep === 1 ? (
                  "Cancel"
                ) : (
                  <>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back
                  </>
                )}
              </Button>

              {currentStep < STEPS.length ? (
                <Button
                  type="button"
                  onClick={goNext}
                  disabled={!canProceed()}
                  data-testid="button-next-step"
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={createCommunityMutation.isPending || !canProceed()}
                  data-testid="button-create-community-submit"
                >
                  {createCommunityMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : null}
                  Create Community
                </Button>
              )}
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
