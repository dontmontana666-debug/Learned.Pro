import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Form,
  FormControl,
  FormDescription,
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
import { Plus, BookOpen, Users, Shield, Lock, AlertCircle, Check } from "lucide-react";
import { CreateCommunityModal } from "@/components/create-community-modal";
import type { Community, Membership } from "@shared/schema";

const CURRENT_USER_ID = "user-1";

const courseFormSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must be less than 200 characters"),
  description: z.string().min(1, "Description is required").max(2000, "Description must be less than 2000 characters"),
  category: z.string().min(1, "Category is required"),
  communityId: z.string().min(1, "You must select a community"),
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

export default function CreateCourse() {
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "",
      communityId: "",
      thumbnail: "",
      isFree: true,
      price: 0,
    },
  });

  const isFree = form.watch("isFree");
  const selectedCommunityId = form.watch("communityId");

  const { data: communities, isLoading: isLoadingCommunities } = useQuery<Community[]>({
    queryKey: ["/api/communities"],
  });

  const { data: memberships, isLoading: isLoadingMemberships } = useQuery<Membership[]>({
    queryKey: ["/api/memberships"],
  });

  const adminCommunities = communities?.filter(community => {
    const membership = memberships?.find(m => m.communityId === community.id && m.userId === CURRENT_USER_ID);
    return membership?.role === "admin";
  }) || [];

  const memberCommunities = communities?.filter(community => {
    const membership = memberships?.find(m => m.communityId === community.id && m.userId === CURRENT_USER_ID);
    return membership && membership.role !== "admin";
  }) || [];

  const createCourseMutation = useMutation({
    mutationFn: async (data: CourseFormValues) => {
      const response = await apiRequest("POST", "/api/courses", {
        title: data.title,
        description: data.description,
        category: data.category,
        communityId: data.communityId,
        creatorId: CURRENT_USER_ID,
        thumbnail: data.thumbnail || null,
        isFree: data.isFree,
        price: data.isFree ? null : data.price,
        priceLKR: null,
        incomeUSD: null,
        industry: null,
        skillLevel: "beginner",
        language: "english",
        certificationBody: null,
        jobOpenings: null,
        priceTier: data.isFree ? "free" : "entry",
        modulesCount: 0,
        duration: "0 hours",
        enrolledCount: 0,
      });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
      toast({
        title: "Course created!",
        description: "Your course has been created successfully.",
      });
      navigate(`/courses/${data.id}`);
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

  const isLoading = isLoadingCommunities || isLoadingMemberships;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold mb-1">Create Course</h1>
        <p className="text-muted-foreground">
          Create a new course to share your knowledge with the community
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="h-5 w-5" />
                Select Community
              </CardTitle>
              <CardDescription>
                Choose which community will host this course. You must be an admin to create courses.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : adminCommunities.length === 0 ? (
                <div className="text-center py-6">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-muted flex items-center justify-center">
                    <Shield className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="font-medium mb-1">No Admin Communities</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    You need to be an admin of a community to create courses. Create your own community to get started.
                  </p>
                  <CreateCommunityModal>
                    <Button className="gap-2" data-testid="button-create-community-for-course">
                      <Plus className="h-4 w-4" />
                      Create Community
                    </Button>
                  </CreateCommunityModal>
                </div>
              ) : (
                <FormField
                  control={form.control}
                  name="communityId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Community</FormLabel>
                      <div className="space-y-2">
                        {adminCommunities.map((community) => (
                          <div
                            key={community.id}
                            onClick={() => field.onChange(community.id)}
                            className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                              field.value === community.id
                                ? "border-primary bg-primary/5"
                                : "border-border hover-elevate"
                            }`}
                            data-testid={`select-community-${community.id}`}
                          >
                            <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center">
                              <BookOpen className="h-5 w-5 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm">{community.name}</div>
                              <div className="text-xs text-muted-foreground truncate">
                                {community.memberCount} members
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="text-xs">
                                Admin
                              </Badge>
                              {field.value === community.id && (
                                <Check className="h-4 w-4 text-primary" />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      {memberCommunities.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <p className="text-sm text-muted-foreground mb-2 flex items-center gap-1">
                            <Lock className="h-3.5 w-3.5" />
                            Other communities (need admin permission)
                          </p>
                          <div className="space-y-2 opacity-60">
                            {memberCommunities.map((community) => (
                              <div
                                key={community.id}
                                className="flex items-center gap-3 p-3 rounded-lg border border-dashed cursor-not-allowed"
                              >
                                <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center">
                                  <BookOpen className="h-5 w-5 text-muted-foreground" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-sm">{community.name}</div>
                                  <div className="text-xs text-muted-foreground">
                                    Request admin access to create courses
                                  </div>
                                </div>
                                <Badge variant="outline" className="text-xs">
                                  Member
                                </Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </CardContent>
          </Card>

          {(adminCommunities.length > 0 || selectedCommunityId) && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Course Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Course Title</FormLabel>
                        <FormControl>
                          <AISuggestInput
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="Enter course title"
                            context="Educational course for learners"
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
                            placeholder="Describe what students will learn..."
                            context="Educational course description"
                            fieldType="description"
                            className="min-h-[120px]"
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
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-category">
                              <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {defaultCategories.map((category) => (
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
                    name="thumbnail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Thumbnail URL (optional)</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="https://example.com/image.jpg"
                            data-testid="input-thumbnail"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Pricing</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="isFree"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-3">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="checkbox-is-free"
                          />
                        </FormControl>
                        <div className="flex-1">
                          <FormLabel className="cursor-pointer">Free Course</FormLabel>
                          <FormDescription>
                            Make this course available for free to all community members
                          </FormDescription>
                        </div>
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
                              placeholder="e.g. 2500"
                              value={field.value || ""}
                              onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                              data-testid="input-price"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </CardContent>
              </Card>

              <div className="flex gap-3 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/my-courses")}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createCourseMutation.isPending || !selectedCommunityId}
                  className="gap-2"
                  data-testid="button-create-course"
                >
                  {createCourseMutation.isPending ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Create Course
                    </>
                  )}
                </Button>
              </div>
            </>
          )}
        </form>
      </Form>
    </div>
  );
}
