import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull(),
  password: text("password").notNull(),
  displayName: text("display_name").notNull(),
  bio: text("bio"),
  avatar: text("avatar"),
  role: text("role").default("member"),
  tagPreference: text("tag_preference").default("friends"), // friends, anyone, admin_only
  isPrivate: boolean("is_private").default(false), // if true, connections require approval
  location: text("location"), // user's location (city, country)
  createdAt: text("created_at"), // when user joined the platform
  websiteUrl: text("website_url"), // personal website
  instagramUrl: text("instagram_url"), // social media links
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Communities table
export const communities = pgTable("communities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description").notNull(),
  coverImage: text("cover_image"),
  icon: text("icon"),
  category: text("category").notNull(),
  language: text("language").default("english"),
  memberCount: integer("member_count").default(0),
  isPublic: boolean("is_public").default(true),
  creatorId: varchar("creator_id").notNull(),
  aboutVideo: text("about_video"),
  monthlyPrice: integer("monthly_price"),
  yearlyPrice: integer("yearly_price"),
  accessType: text("access_type").default("free"), // free, paid, invite_only
  websiteUrl: text("website_url"),
  adminCount: integer("admin_count").default(1),
  onlineCount: integer("online_count").default(0),
  rank: integer("rank"),
  guidelines: text("guidelines"), // Community rules and guidelines
  setupComplete: boolean("setup_complete").default(false), // Whether setup wizard is completed
});

export const insertCommunitySchema = createInsertSchema(communities).omit({ id: true, memberCount: true });
export type InsertCommunity = z.infer<typeof insertCommunitySchema>;
export type Community = typeof communities.$inferSelect;

// Memberships table
export const memberships = pgTable("memberships", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  communityId: varchar("community_id").notNull(),
  role: text("role").default("member"),
  joinedAt: text("joined_at").notNull(),
});

export const insertMembershipSchema = createInsertSchema(memberships).omit({ id: true });
export type InsertMembership = z.infer<typeof insertMembershipSchema>;
export type Membership = typeof memberships.$inferSelect;

// Posts table (community feed)
export const posts = pgTable("posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  communityId: varchar("community_id").notNull(),
  authorId: varchar("author_id").notNull(),
  title: text("title"),
  content: text("content").notNull(),
  type: text("type").default("post"),
  tags: text("tags").array(),
  categoryId: varchar("category_id"),
  isPinned: boolean("is_pinned").default(false),
  likesCount: integer("likes_count").default(0),
  commentsCount: integer("comments_count").default(0),
  createdAt: text("created_at").notNull(),
  privacyLevel: text("privacy_level").default("public"), // private, friends, public, friends_except
  excludedUserIds: text("excluded_user_ids").array(), // for friends_except option
  taggedUserIds: text("tagged_user_ids").array(), // users tagged in the post with @mention
  imageUrl: text("image_url"), // optional image attachment URL
  linkUrl: text("link_url"), // optional link attachment URL
});

export const insertPostSchema = createInsertSchema(posts).omit({ id: true, likesCount: true, commentsCount: true });
export type InsertPost = z.infer<typeof insertPostSchema>;
export type Post = typeof posts.$inferSelect;

// Classrooms table (container for courses within a community)
export const classrooms = pgTable("classrooms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  communityId: varchar("community_id").notNull(),
  creatorId: varchar("creator_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  thumbnail: text("thumbnail"),
  coursesCount: integer("courses_count").default(0),
  order: integer("order").default(0),
  createdAt: text("created_at").notNull(),
});

export const insertClassroomSchema = createInsertSchema(classrooms).omit({ id: true, coursesCount: true });
export type InsertClassroom = z.infer<typeof insertClassroomSchema>;
export type Classroom = typeof classrooms.$inferSelect;

// Courses table (now belongs to a classroom)
export const courses = pgTable("courses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  classroomId: varchar("classroom_id").notNull(),
  communityId: varchar("community_id").notNull(),
  creatorId: varchar("creator_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  thumbnail: text("thumbnail"),
  category: text("category"),
  modulesCount: integer("modules_count").default(0),
  enrolledCount: integer("enrolled_count").default(0),
  skillLevel: text("skill_level").default("beginner"),
  language: text("language").default("english"),
  accessType: text("access_type").default("open"), // open, private, level_locked
  requiredLevel: integer("required_level").default(0),
  createdAt: text("created_at"),
});

export const insertClassSchema = createInsertSchema(courses).omit({ id: true, modulesCount: true, enrolledCount: true });
export type InsertClass = z.infer<typeof insertClassSchema>;
export type Class = typeof courses.$inferSelect;

// Class access requests table (for private classes with manual admin approval)
export const classAccessRequests = pgTable("class_access_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  classId: varchar("class_id").notNull(),
  userId: varchar("user_id").notNull(),
  status: text("status").default("pending"), // pending, approved, denied
  requestedAt: text("requested_at").notNull(),
  reviewedAt: text("reviewed_at"),
  reviewedBy: varchar("reviewed_by"),
});

export const insertClassAccessRequestSchema = createInsertSchema(classAccessRequests).omit({ id: true });
export type InsertClassAccessRequest = z.infer<typeof insertClassAccessRequestSchema>;
export type ClassAccessRequest = typeof classAccessRequests.$inferSelect;

// Course modules table
export const classModules = pgTable("course_modules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  classId: varchar("course_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  order: integer("order").notNull(),
  lessonsCount: integer("lessons_count").default(0),
});

export const insertClassModuleSchema = createInsertSchema(classModules).omit({ id: true, lessonsCount: true });
export type InsertClassModule = z.infer<typeof insertClassModuleSchema>;
export type ClassModule = typeof classModules.$inferSelect;

// Lessons table (inside modules, with video support)
export const lessons = pgTable("lessons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  moduleId: varchar("module_id").notNull(),
  courseId: varchar("course_id").notNull(),
  title: text("title").notNull(),
  content: text("content"),
  videoUrl: text("video_url"),
  videoType: text("video_type"), // youtube, vimeo, upload, stream
  duration: text("duration"),
  order: integer("order").notNull(),
  createdAt: text("created_at"),
  streamVideoId: text("stream_video_id"), // Cloudflare Stream video ID
  streamVideoStatus: text("stream_video_status"), // pending, processing, ready, error
  streamVideoThumb: text("stream_video_thumb"), // Cloudflare Stream thumbnail URL
});

export const insertLessonSchema = createInsertSchema(lessons).omit({ id: true });
export type InsertLesson = z.infer<typeof insertLessonSchema>;
export type Lesson = typeof lessons.$inferSelect;

// Discussions table (forum threads)
export const discussions = pgTable("discussions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  communityId: varchar("community_id").notNull(),
  authorId: varchar("author_id").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  category: text("category"),
  repliesCount: integer("replies_count").default(0),
  lastActivityAt: text("last_activity_at").notNull(),
  createdAt: text("created_at").notNull(),
  isPinned: boolean("is_pinned").default(false),
});

export const insertDiscussionSchema = createInsertSchema(discussions).omit({ id: true, repliesCount: true });
export type InsertDiscussion = z.infer<typeof insertDiscussionSchema>;
export type Discussion = typeof discussions.$inferSelect;

// Comments table (for posts and discussions)
export const comments = pgTable("comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  parentId: varchar("parent_id"),
  parentType: text("parent_type").notNull(),
  authorId: varchar("author_id").notNull(),
  content: text("content").notNull(),
  likesCount: integer("likes_count").default(0),
  createdAt: text("created_at").notNull(),
});

export const insertCommentSchema = createInsertSchema(comments).omit({ id: true, likesCount: true });
export type InsertComment = z.infer<typeof insertCommentSchema>;
export type Comment = typeof comments.$inferSelect;

// Likes table
export const likes = pgTable("likes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  targetId: varchar("target_id").notNull(),
  targetType: text("target_type").notNull(),
});

export const insertLikeSchema = createInsertSchema(likes).omit({ id: true });
export type InsertLike = z.infer<typeof insertLikeSchema>;
export type Like = typeof likes.$inferSelect;

// Class enrollments table
export const enrollments = pgTable("enrollments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  classId: varchar("course_id").notNull(),
  progress: integer("progress").default(0),
  completedModules: text("completed_modules").array(),
  enrolledAt: text("enrolled_at").notNull(),
});

export const insertEnrollmentSchema = createInsertSchema(enrollments).omit({ id: true });
export type InsertEnrollment = z.infer<typeof insertEnrollmentSchema>;
export type Enrollment = typeof enrollments.$inferSelect;

// Bookmarks table
export const bookmarks = pgTable("bookmarks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  postId: varchar("post_id").notNull(),
  createdAt: text("created_at").notNull(),
});

export const insertBookmarkSchema = createInsertSchema(bookmarks).omit({ id: true });
export type InsertBookmark = z.infer<typeof insertBookmarkSchema>;
export type Bookmark = typeof bookmarks.$inferSelect;

// Notifications table
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  type: text("type").notNull(), // like, comment, mention, enrollment, follow
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  createdAt: text("created_at").notNull(),
  relatedPostId: varchar("related_post_id"),
  relatedClassId: varchar("related_course_id"),
  relatedUserId: varchar("related_user_id"),
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true });
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

// Connections (follow system) table
export const connections = pgTable("connections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  followerId: varchar("follower_id").notNull(),
  followingId: varchar("following_id").notNull(),
  createdAt: text("created_at").notNull(),
});

export const insertConnectionSchema = createInsertSchema(connections).omit({ id: true });
export type InsertConnection = z.infer<typeof insertConnectionSchema>;
export type Connection = typeof connections.$inferSelect;

// Connection requests table (for private accounts)
export const connectionRequests = pgTable("connection_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fromUserId: varchar("from_user_id").notNull(),
  toUserId: varchar("to_user_id").notNull(),
  status: text("status").default("pending"), // pending, accepted, rejected
  createdAt: text("created_at").notNull(),
});

export const insertConnectionRequestSchema = createInsertSchema(connectionRequests).omit({ id: true });
export type InsertConnectionRequest = z.infer<typeof insertConnectionRequestSchema>;
export type ConnectionRequest = typeof connectionRequests.$inferSelect;

// Conversations table (for DMs)
export const conversations = pgTable("conversations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  createdAt: text("created_at").notNull(),
});

export const insertConversationSchema = createInsertSchema(conversations).omit({ id: true });
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Conversation = typeof conversations.$inferSelect;

// Conversation participants table
export const conversationParticipants = pgTable("conversation_participants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conversationId: varchar("conversation_id").notNull(),
  userId: varchar("user_id").notNull(),
});

export const insertConversationParticipantSchema = createInsertSchema(conversationParticipants).omit({ id: true });
export type InsertConversationParticipant = z.infer<typeof insertConversationParticipantSchema>;
export type ConversationParticipant = typeof conversationParticipants.$inferSelect;

// Messages table
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conversationId: varchar("conversation_id").notNull(),
  senderId: varchar("sender_id").notNull(),
  body: text("body").notNull(),
  createdAt: text("created_at").notNull(),
});

export const insertMessageSchema = createInsertSchema(messages).omit({ id: true });
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

// Community events table (calendar)
export const communityEvents = pgTable("community_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  communityId: varchar("community_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  eventDate: text("event_date").notNull(),
  eventTime: text("event_time"),
  eventType: text("event_type").default("general"), // general, qa, workshop, live
  createdBy: varchar("created_by").notNull(),
  createdAt: text("created_at").notNull(),
});

export const insertCommunityEventSchema = createInsertSchema(communityEvents).omit({ id: true });
export type InsertCommunityEvent = z.infer<typeof insertCommunityEventSchema>;
export type CommunityEvent = typeof communityEvents.$inferSelect;

// Post categories table (community-specific)
export const postCategories = pgTable("post_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  communityId: varchar("community_id").notNull(),
  name: text("name").notNull(),
  icon: text("icon"),
  color: text("color"),
  order: integer("order").default(0),
});

export const insertPostCategorySchema = createInsertSchema(postCategories).omit({ id: true });
export type InsertPostCategory = z.infer<typeof insertPostCategorySchema>;
export type PostCategory = typeof postCategories.$inferSelect;

// Member levels table (community-specific gamification)
export const memberLevels = pgTable("member_levels", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  communityId: varchar("community_id").notNull(),
  level: integer("level").notNull(),
  name: text("name").notNull(),
  pointsRequired: integer("points_required").notNull(),
  unlockReward: text("unlock_reward"),
  unlockClassId: varchar("unlock_course_id"),
});

export const insertMemberLevelSchema = createInsertSchema(memberLevels).omit({ id: true });
export type InsertMemberLevel = z.infer<typeof insertMemberLevelSchema>;
export type MemberLevel = typeof memberLevels.$inferSelect;

// Member points table (tracks user points per community)
export const memberPoints = pgTable("member_points", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  communityId: varchar("community_id").notNull(),
  points: integer("points").default(0),
  level: integer("level").default(1),
  contributions: integer("contributions").default(0),
});

export const insertMemberPointsSchema = createInsertSchema(memberPoints).omit({ id: true });
export type InsertMemberPoints = z.infer<typeof insertMemberPointsSchema>;
export type MemberPoints = typeof memberPoints.$inferSelect;

// Activity log table (for heatmap and contributions)
export const activityLogs = pgTable("activity_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  communityId: varchar("community_id").notNull(),
  activityType: text("activity_type").notNull(), // post_created, comment_added, like_given, class_completed, class_enrolled, post_liked_by_others, streak_bonus
  activityDate: text("activity_date").notNull(),
  points: integer("points").default(1),
  details: text("details"), // Additional context (e.g., post title, class name)
  referenceId: varchar("reference_id"), // ID of the related entity (post, class, etc.)
});

export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({ id: true });
export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type ActivityLog = typeof activityLogs.$inferSelect;

// Point values configuration
export const POINT_VALUES = {
  // Content creation (highest reward - encourages engagement)
  post_created: 5,
  comment_added: 2,
  discussion_started: 5,
  reply_added: 2,
  
  // Interactions (medium reward)
  like_given: 1,
  like_received: 1,
  post_liked_by_others: 1,
  
  // Learning activities (high reward - encourages learning)
  class_enrolled: 3,
  class_completed: 10,
  module_completed: 2,
  
  // Community engagement
  member_referred: 10,
  profile_completed: 5,
  streak_bonus_7_days: 10,
  streak_bonus_30_days: 25,
  
  // Milestone bonuses
  first_post: 5,
  first_comment: 3,
  first_class: 5,
} as const;

export type ActivityType = keyof typeof POINT_VALUES;

// Human-readable activity descriptions
export const ACTIVITY_DESCRIPTIONS: Record<string, string> = {
  post_created: "Created a post",
  comment_added: "Added a comment",
  discussion_started: "Started a discussion",
  reply_added: "Replied to a discussion",
  like_given: "Liked a post",
  like_received: "Received a like",
  post_liked_by_others: "Your post was liked",
  class_enrolled: "Enrolled in a class",
  class_completed: "Completed a class",
  module_completed: "Completed a module",
  member_referred: "Referred a new member",
  profile_completed: "Completed your profile",
  streak_bonus_7_days: "7-day activity streak",
  streak_bonus_30_days: "30-day activity streak",
  first_post: "Created your first post",
  first_comment: "Added your first comment",
  first_class: "Completed your first class",
  // Legacy support
  post: "Created a post",
  comment: "Added a comment",
  like: "Liked a post",
  course_progress: "Made class progress",
};

// Welcome checklist items (community-specific onboarding)
export const checklistItems = pgTable("checklist_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  communityId: varchar("community_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  actionUrl: text("action_url"),
  order: integer("order").default(0),
});

export const insertChecklistItemSchema = createInsertSchema(checklistItems).omit({ id: true });
export type InsertChecklistItem = z.infer<typeof insertChecklistItemSchema>;
export type ChecklistItem = typeof checklistItems.$inferSelect;

// User checklist progress
export const checklistProgress = pgTable("checklist_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  checklistItemId: varchar("checklist_item_id").notNull(),
  completedAt: text("completed_at").notNull(),
});

export const insertChecklistProgressSchema = createInsertSchema(checklistProgress).omit({ id: true });
export type InsertChecklistProgress = z.infer<typeof insertChecklistProgressSchema>;
export type ChecklistProgress = typeof checklistProgress.$inferSelect;
