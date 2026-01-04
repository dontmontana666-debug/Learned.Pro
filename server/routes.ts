import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertPostSchema, insertDiscussionSchema, insertClassSchema, insertCommunitySchema, insertCommunityEventSchema, insertMembershipSchema } from "@shared/schema";
import OpenAI from "openai";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { 
  isCloudflareConfigured, 
  createDirectUploadUrl, 
  getVideoStatus, 
  generateSignedToken,
  deleteVideo 
} from "./cloudflare-stream";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

// Helper to check community membership
async function checkCommunityAccess(userId: string, communityId: string): Promise<boolean> {
  const membership = await storage.getMembership(userId, communityId);
  return !!membership;
}

// Helper to check if user is community admin
async function isCommunityAdmin(userId: string, communityId: string): Promise<boolean> {
  const membership = await storage.getMembership(userId, communityId);
  return membership?.role === "admin";
}

// Helper to get user's community IDs
async function getUserCommunityIds(userId: string): Promise<string[]> {
  const memberships = await storage.getUserMemberships(userId);
  return memberships.map(m => m.communityId);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Setup authentication FIRST (before other routes)
  await setupAuth(app);
  registerAuthRoutes(app);
  
  // Register object storage routes for file uploads
  registerObjectStorageRoutes(app);
  
  // Stats endpoint
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // Posts endpoints
  app.get("/api/posts", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const communityId = req.query.communityId as string | undefined;
      const userCommunityIds = await getUserCommunityIds(userId);
      
      let posts = await storage.getAllPosts();
      const users = await storage.getAllUsers();
      const userMap = new Map(users.map(u => [u.id, u]));
      
      // If specific community selected, filter by that (and verify membership)
      if (communityId) {
        if (!userCommunityIds.includes(communityId)) {
          return res.status(403).json({ error: "Access denied. You must be a community member." });
        }
        posts = posts.filter(post => post.communityId === communityId);
      } else {
        // Otherwise show all posts from user's communities
        posts = posts.filter(post => userCommunityIds.includes(post.communityId));
      }
      
      // Filter by tag if provided (case-insensitive exact match)
      const tag = req.query.tag as string | undefined;
      if (tag) {
        posts = posts.filter(post => 
          post.tags?.some(t => t.toLowerCase() === tag.toLowerCase())
        );
      }
      
      const postsWithAuthors = posts.map(post => ({
        ...post,
        author: userMap.get(post.authorId) || null,
      }));
      
      res.json(postsWithAuthors);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch posts" });
    }
  });

  app.post("/api/posts", async (req, res) => {
    try {
      const validatedData = insertPostSchema.parse(req.body);
      const userId = validatedData.authorId;
      
      // Check if user is a member of the community
      const hasAccess = await checkCommunityAccess(userId, validatedData.communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const post = await storage.createPost(validatedData);
      res.status(201).json(post);
    } catch (error) {
      res.status(400).json({ error: "Invalid post data" });
    }
  });

  // Get user interactions (likes and bookmarks) - must be before :id route
  app.get("/api/posts/interactions", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const posts = await storage.getAllPosts();
      
      const interactions: Record<string, { isLiked: boolean; isBookmarked: boolean }> = {};
      
      for (const post of posts) {
        const like = await storage.getLike(userId, post.id);
        const bookmark = await storage.getBookmark(userId, post.id);
        interactions[post.id] = {
          isLiked: !!like,
          isBookmarked: !!bookmark,
        };
      }
      
      res.json(interactions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch interactions" });
    }
  });

  app.get("/api/posts/:id", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const post = await storage.getPost(req.params.id);
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }
      
      // Check if user is a member of the community
      const hasAccess = await checkCommunityAccess(userId, post.communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const author = await storage.getUser(post.authorId);
      const comments = await storage.getCommentsByParent(post.id, "post");
      
      // Get authors for all comments
      const users = await storage.getAllUsers();
      const userMap = new Map(users.map(u => [u.id, u]));
      const commentsWithAuthors = comments.map(comment => ({
        ...comment,
        author: userMap.get(comment.authorId) || null,
      }));
      
      res.json({ ...post, author, comments: commentsWithAuthors });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch post" });
    }
  });

  // Create a comment on a post
  app.post("/api/posts/:id/comments", async (req, res) => {
    try {
      const postId = req.params.id;
      const post = await storage.getPost(postId);
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }
      
      const { content, authorId } = req.body;
      if (!content || !authorId) {
        return res.status(400).json({ error: "Content and authorId are required" });
      }
      
      // Check if user is a member of the community
      const hasAccess = await checkCommunityAccess(authorId, post.communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const comment = await storage.createComment({
        parentId: postId,
        parentType: "post",
        authorId,
        content,
        createdAt: new Date().toISOString(),
      });
      
      // Update post comments count
      await storage.updatePostComments(postId, 1);
      
      // Get author for the new comment
      const author = await storage.getUser(authorId);
      res.status(201).json({ ...comment, author });
    } catch (error) {
      res.status(500).json({ error: "Failed to create comment" });
    }
  });

  // Classes endpoints
  app.get("/api/classes", async (req, res) => {
    try {
      const communityId = req.query.communityId as string | undefined;
      
      let classes = await storage.getAllClasses();
      const users = await storage.getAllUsers();
      const userMap = new Map(users.map(u => [u.id, u]));
      
      // If specific community selected, filter by that
      if (communityId) {
        classes = classes.filter(classItem => classItem.communityId === communityId);
      }
      // Otherwise show all classes for discovery
      // The frontend will handle showing "Join Community" button for non-member communities
      
      const classesWithCreators = classes.map(classItem => ({
        ...classItem,
        creator: userMap.get(classItem.creatorId) || null,
      }));
      
      res.json(classesWithCreators);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch courses" });
    }
  });

  app.post("/api/classes", async (req, res) => {
    try {
      const validatedData = insertClassSchema.parse(req.body);
      const userId = validatedData.creatorId;
      
      // Check if user is a member of the community
      const hasAccess = await checkCommunityAccess(userId, validatedData.communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const classData = await storage.createClass(validatedData);
      res.status(201).json(classData);
    } catch (error) {
      res.status(400).json({ error: "Invalid course data" });
    }
  });

  app.get("/api/classes/:id", async (req, res) => {
    try {
      const classData = await storage.getClass(req.params.id);
      if (!classData) {
        return res.status(404).json({ error: "Course not found" });
      }
      
      // Allow viewing course details for discovery
      // Enrollment will be gated by membership check on the enroll endpoint
      const creator = await storage.getUser(classData.creatorId);
      const modules = await storage.getClassModules(classData.id);
      
      // Get lessons for each module
      const modulesWithLessons = await Promise.all(
        modules.map(async (module) => {
          const lessons = await storage.getLessons(module.id);
          return { ...module, lessons };
        })
      );
      
      res.json({ ...classData, creator, modules: modulesWithLessons });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch course" });
    }
  });

  // Classrooms endpoints
  app.get("/api/classrooms", async (req, res) => {
    try {
      const communityId = req.query.communityId as string;
      if (!communityId) {
        return res.status(400).json({ error: "communityId is required" });
      }
      
      const classrooms = await storage.getClassroomsByCommunity(communityId);
      
      // Get courses for each classroom
      const classroomsWithCourses = await Promise.all(
        classrooms.map(async (classroom) => {
          const courses = await storage.getClassesByClassroom(classroom.id);
          return { ...classroom, courses };
        })
      );
      
      res.json(classroomsWithCourses);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch classrooms" });
    }
  });

  app.get("/api/classrooms/:id", async (req, res) => {
    try {
      const classroom = await storage.getClassroom(req.params.id);
      if (!classroom) {
        return res.status(404).json({ error: "Classroom not found" });
      }
      
      const courses = await storage.getClassesByClassroom(classroom.id);
      const creator = await storage.getUser(classroom.creatorId);
      
      res.json({ ...classroom, courses, creator });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch classroom" });
    }
  });

  app.post("/api/classrooms", async (req, res) => {
    try {
      const { communityId, creatorId, title, description } = req.body;
      
      // Check if user is admin of the community
      const isAdmin = await isCommunityAdmin(creatorId, communityId);
      if (!isAdmin) {
        return res.status(403).json({ error: "Only admins can create classrooms" });
      }
      
      const classroom = await storage.createClassroom({
        communityId,
        creatorId,
        title,
        description,
        createdAt: new Date().toISOString(),
      });
      
      res.status(201).json(classroom);
    } catch (error) {
      res.status(400).json({ error: "Invalid classroom data" });
    }
  });

  app.patch("/api/classrooms/:id", async (req, res) => {
    try {
      const classroom = await storage.getClassroom(req.params.id);
      if (!classroom) {
        return res.status(404).json({ error: "Classroom not found" });
      }
      
      const updatedClassroom = await storage.updateClassroom(req.params.id, req.body);
      res.json(updatedClassroom);
    } catch (error) {
      res.status(500).json({ error: "Failed to update classroom" });
    }
  });

  app.delete("/api/classrooms/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteClassroom(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Classroom not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete classroom" });
    }
  });

  // Modules endpoints
  app.get("/api/modules/:id", async (req, res) => {
    try {
      const module = await storage.getClassModule(req.params.id);
      if (!module) {
        return res.status(404).json({ error: "Module not found" });
      }
      
      const lessons = await storage.getLessons(module.id);
      res.json({ ...module, lessons });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch module" });
    }
  });

  app.post("/api/modules", async (req, res) => {
    try {
      const { classId, title, description, order } = req.body;
      
      const module = await storage.createClassModule({
        classId,
        title,
        description,
        order: order || 1,
      });
      
      res.status(201).json(module);
    } catch (error) {
      res.status(400).json({ error: "Invalid module data" });
    }
  });

  app.patch("/api/modules/:id", async (req, res) => {
    try {
      const updatedModule = await storage.updateClassModule(req.params.id, req.body);
      if (!updatedModule) {
        return res.status(404).json({ error: "Module not found" });
      }
      res.json(updatedModule);
    } catch (error) {
      res.status(500).json({ error: "Failed to update module" });
    }
  });

  app.delete("/api/modules/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteClassModule(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Module not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete module" });
    }
  });

  // Lessons endpoints
  app.get("/api/lessons/:id", async (req, res) => {
    try {
      const lesson = await storage.getLesson(req.params.id);
      if (!lesson) {
        return res.status(404).json({ error: "Lesson not found" });
      }
      res.json(lesson);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch lesson" });
    }
  });

  app.get("/api/courses/:courseId/lessons", async (req, res) => {
    try {
      const lessons = await storage.getLessonsByCourse(req.params.courseId);
      res.json(lessons);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch lessons" });
    }
  });

  app.post("/api/lessons", async (req, res) => {
    try {
      // Get authenticated user (in production, from session/auth middleware)
      const userId = (req.query.userId as string) || "user-1";
      const { moduleId, courseId, title, content, videoUrl, videoType, duration, order, streamVideoId, streamVideoStatus, streamVideoThumb } = req.body;
      
      // Verify instructor access
      const course = await storage.getClass(courseId);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }

      const membership = await storage.getMembership(userId, course.communityId);
      if (!membership) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }

      const isInstructor = membership.role === "instructor" || membership.role === "admin" || membership.role === "owner";
      if (!isInstructor) {
        return res.status(403).json({ error: "Access denied. Only instructors can create lessons." });
      }
      
      const lesson = await storage.createLesson({
        moduleId,
        courseId,
        title,
        content,
        videoUrl,
        videoType,
        duration,
        order: order || 1,
        streamVideoId,
        streamVideoStatus,
        streamVideoThumb,
        createdAt: new Date().toISOString(),
      });
      
      res.status(201).json(lesson);
    } catch (error) {
      res.status(400).json({ error: "Invalid lesson data" });
    }
  });

  app.patch("/api/lessons/:id", async (req, res) => {
    try {
      // Get authenticated user (in production, from session/auth middleware)
      const userId = (req.query.userId as string) || "user-1";

      // Get the lesson to find the course
      const existingLesson = await storage.getLesson(req.params.id);
      if (!existingLesson) {
        return res.status(404).json({ error: "Lesson not found" });
      }

      // Verify instructor access
      const course = await storage.getClass(existingLesson.courseId);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }

      const membership = await storage.getMembership(userId, course.communityId);
      if (!membership) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }

      const isInstructor = membership.role === "instructor" || membership.role === "admin" || membership.role === "owner";
      if (!isInstructor) {
        return res.status(403).json({ error: "Access denied. Only instructors can update lessons." });
      }

      const updatedLesson = await storage.updateLesson(req.params.id, req.body);
      if (!updatedLesson) {
        return res.status(404).json({ error: "Lesson not found" });
      }
      res.json(updatedLesson);
    } catch (error) {
      res.status(500).json({ error: "Failed to update lesson" });
    }
  });

  app.delete("/api/lessons/:id", async (req, res) => {
    try {
      // Get authenticated user (in production, from session/auth middleware)
      const userId = (req.query.userId as string) || "user-1";

      // Get the lesson to find the course
      const lesson = await storage.getLesson(req.params.id);
      if (!lesson) {
        return res.status(404).json({ error: "Lesson not found" });
      }

      // Verify instructor access
      const course = await storage.getClass(lesson.courseId);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }

      const membership = await storage.getMembership(userId, course.communityId);
      if (!membership) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }

      const isInstructor = membership.role === "instructor" || membership.role === "admin" || membership.role === "owner";
      if (!isInstructor) {
        return res.status(403).json({ error: "Access denied. Only instructors can delete lessons." });
      }

      const deleted = await storage.deleteLesson(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Lesson not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete lesson" });
    }
  });

  // Cloudflare Stream video endpoints
  app.get("/api/stream/status", async (req, res) => {
    res.json({ configured: isCloudflareConfigured() });
  });

  app.post("/api/stream/upload", async (req, res) => {
    try {
      // Get authenticated user - in production this MUST come from session/auth middleware
      // Using demo user-1 for development only - production must use req.session.userId
      const userId = (req.query.userId as string) || "user-1";
      const { maxDurationSeconds, courseId } = req.body;

      // courseId is REQUIRED for authorization - reject requests without it
      if (!courseId) {
        return res.status(400).json({ 
          error: "courseId is required for video upload authorization" 
        });
      }

      // Verify instructor has access to upload to this course
      const course = await storage.getClass(courseId);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }

      const membership = await storage.getMembership(userId, course.communityId);
      if (!membership) {
        return res.status(403).json({ 
          error: "Access denied. You must be a community member." 
        });
      }

      const isInstructor = membership.role === "instructor" || membership.role === "admin" || membership.role === "owner";
      if (!isInstructor) {
        return res.status(403).json({ 
          error: "Access denied. Only instructors can upload videos." 
        });
      }

      if (!isCloudflareConfigured()) {
        return res.status(503).json({ 
          error: "Video streaming not configured. Please add Cloudflare credentials." 
        });
      }

      const result = await createDirectUploadUrl(maxDurationSeconds || 3600);

      if (!result.success) {
        return res.status(500).json({ error: result.error });
      }

      res.json({
        videoId: result.videoId,
        uploadUrl: result.uploadUrl,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to create upload URL" });
    }
  });

  app.get("/api/stream/video/:videoId/status", async (req, res) => {
    try {
      if (!isCloudflareConfigured()) {
        return res.status(503).json({ 
          error: "Video streaming not configured" 
        });
      }

      const result = await getVideoStatus(req.params.videoId);

      if (!result.success) {
        return res.status(500).json({ error: result.error });
      }

      res.json({
        status: result.status,
        duration: result.duration,
        thumbnail: result.thumbnail,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to get video status" });
    }
  });

  app.post("/api/stream/video/:videoId/token", async (req, res) => {
    try {
      // Get authenticated user - in production this MUST come from session/auth middleware
      // Using demo user-1 for development only - production must use req.session.userId
      const userId = (req.query.userId as string) || "user-1";
      const { expiresInSeconds, lessonId } = req.body;

      // lessonId is REQUIRED for authorization - reject requests without it
      if (!lessonId) {
        return res.status(400).json({ 
          error: "lessonId is required for token authorization" 
        });
      }

      // Verify user has access to this lesson
      const lesson = await storage.getLesson(lessonId);
      if (!lesson) {
        return res.status(404).json({ error: "Lesson not found" });
      }

      // Verify the videoId matches the lesson's stream video
      if (lesson.streamVideoId !== req.params.videoId) {
        return res.status(403).json({ 
          error: "Access denied. Video does not belong to this lesson." 
        });
      }

      const course = await storage.getClass(lesson.courseId);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }

      // Check community membership
      const membership = await storage.getMembership(userId, course.communityId);
      if (!membership) {
        return res.status(403).json({ 
          error: "Access denied. You must be a community member." 
        });
      }

      // Check enrollment or instructor role
      const isInstructor = membership.role === "instructor" || membership.role === "admin" || membership.role === "owner";
      const enrollment = await storage.getEnrollment(userId, course.id);
      
      if (!isInstructor && !enrollment) {
        return res.status(403).json({ 
          error: "Access denied. You must be enrolled in this course." 
        });
      }

      if (!isCloudflareConfigured()) {
        return res.status(503).json({ 
          error: "Video streaming not configured" 
        });
      }

      const result = await generateSignedToken(
        req.params.videoId,
        expiresInSeconds || 3600
      );

      if (!result.success) {
        return res.status(500).json({ error: result.error });
      }

      res.json({
        token: result.token,
        playbackUrl: result.playbackUrl,
        expiresIn: expiresInSeconds || 3600,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to generate playback token" });
    }
  });

  app.get("/api/lessons/:id/playback", async (req, res) => {
    try {
      // Get authenticated user - in production this MUST come from session/auth middleware
      // Using demo user-1 for development only - production must use req.session.userId
      // WARNING: In production, remove the query param fallback and require authenticated session
      const userId = (req.query.userId as string) || "user-1";
      
      // 1. Get the lesson
      const lesson = await storage.getLesson(req.params.id);
      if (!lesson) {
        return res.status(404).json({ error: "Lesson not found" });
      }

      // 2. Get the course to find community
      const course = await storage.getClass(lesson.courseId);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }

      // 3. Check community membership
      const membership = await storage.getMembership(userId, course.communityId);
      if (!membership) {
        return res.status(403).json({ 
          error: "Access denied. You must be a community member to view this content." 
        });
      }

      // 4. Check enrollment OR instructor/admin role
      const isInstructor = membership.role === "instructor" || membership.role === "admin" || membership.role === "owner";
      const enrollment = await storage.getEnrollment(userId, course.id);
      
      if (!isInstructor && !enrollment) {
        return res.status(403).json({ 
          error: "Access denied. You must be enrolled in this course to view videos." 
        });
      }

      // 5. Generate playback URL based on video type
      if (lesson.videoType === "stream" && lesson.streamVideoId) {
        if (!isCloudflareConfigured()) {
          return res.status(503).json({ 
            error: "Video streaming not configured" 
          });
        }

        // Generate signed token with 1-hour expiry
        const result = await generateSignedToken(lesson.streamVideoId, 3600);

        if (!result.success) {
          return res.status(500).json({ error: result.error });
        }

        res.json({
          type: "stream",
          playbackUrl: result.playbackUrl,
          thumbnail: lesson.streamVideoThumb,
          expiresIn: 3600,
        });
      } else if (lesson.videoUrl) {
        res.json({
          type: lesson.videoType || "direct",
          playbackUrl: lesson.videoUrl,
        });
      } else {
        res.json({ type: "none" });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to get playback info" });
    }
  });

  // Discussions endpoints
  app.get("/api/discussions", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const communityId = req.query.communityId as string | undefined;
      const userCommunityIds = await getUserCommunityIds(userId);
      
      let discussions = await storage.getAllDiscussions();
      const users = await storage.getAllUsers();
      const userMap = new Map(users.map(u => [u.id, u]));
      
      // If specific community selected, filter by that (and verify membership)
      if (communityId) {
        if (!userCommunityIds.includes(communityId)) {
          return res.status(403).json({ error: "Access denied. You must be a community member." });
        }
        discussions = discussions.filter(discussion => discussion.communityId === communityId);
      } else {
        // Otherwise show all discussions from user's communities
        discussions = discussions.filter(discussion => userCommunityIds.includes(discussion.communityId));
      }
      
      const discussionsWithAuthors = discussions.map(discussion => ({
        ...discussion,
        author: userMap.get(discussion.authorId) || null,
      }));
      
      res.json(discussionsWithAuthors);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch discussions" });
    }
  });

  app.post("/api/discussions", async (req, res) => {
    try {
      const validatedData = insertDiscussionSchema.parse(req.body);
      const userId = validatedData.authorId;
      
      // Check if user is a member of the community
      const hasAccess = await checkCommunityAccess(userId, validatedData.communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const discussion = await storage.createDiscussion(validatedData);
      res.status(201).json(discussion);
    } catch (error) {
      res.status(400).json({ error: "Invalid discussion data" });
    }
  });

  app.get("/api/discussions/:id", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const discussion = await storage.getDiscussion(req.params.id);
      if (!discussion) {
        return res.status(404).json({ error: "Discussion not found" });
      }
      
      // Check if user is a member of the community
      const hasAccess = await checkCommunityAccess(userId, discussion.communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const author = await storage.getUser(discussion.authorId);
      const comments = await storage.getCommentsByParent(discussion.id, "discussion");
      res.json({ ...discussion, author, comments });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch discussion" });
    }
  });

  // Members endpoints
  app.get("/api/members", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const communityId = req.query.communityId as string | undefined;
      const userCommunityIds = await getUserCommunityIds(userId);
      
      let users = await storage.getAllUsers();
      const posts = await storage.getAllPosts();
      const classes = await storage.getAllClasses();
      
      // If specific community selected, filter to members of that community
      if (communityId) {
        if (!userCommunityIds.includes(communityId)) {
          return res.status(403).json({ error: "Access denied. You must be a community member." });
        }
        // Get all memberships for this community
        const allMemberships = await storage.getAllMemberships();
        const communityMemberIds = allMemberships
          .filter(m => m.communityId === communityId)
          .map(m => m.userId);
        users = users.filter(user => communityMemberIds.includes(user.id));
      }
      
      const membersWithStats = users.map(user => {
        const userPosts = posts.filter(p => p.authorId === user.id);
        const userClasses = classes.filter(c => c.creatorId === user.id);
        return {
          ...user,
          postsCount: userPosts.length,
          classesCount: userClasses.length,
        };
      });
      
      res.json(membersWithStats);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch members" });
    }
  });

  // Get current user's memberships
  app.get("/api/memberships", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const memberships = await storage.getUserMemberships(userId);
      res.json(memberships);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch memberships" });
    }
  });

  // Join a community (create membership)
  // Note: In demo mode, this allows joining any community type (free, paid, invite-only)
  // Production would require payment verification for paid communities and admin approval for invite-only
  app.post("/api/memberships", async (req, res) => {
    try {
      // Validate request body with Zod schema
      const parseResult = insertMembershipSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Invalid membership data", 
          details: parseResult.error.errors 
        });
      }
      
      const { userId, communityId, role, joinedAt } = parseResult.data;
      
      // Check if user is already a member
      const existingMembership = await storage.getMembership(userId, communityId);
      if (existingMembership) {
        return res.status(400).json({ error: "Already a member of this community" });
      }
      
      // Check if community exists
      const community = await storage.getCommunity(communityId);
      if (!community) {
        return res.status(404).json({ error: "Community not found" });
      }
      
      const membership = await storage.createMembership({
        userId,
        communityId,
        role: role || "member",
        joinedAt: joinedAt,
      });
      
      res.status(201).json(membership);
    } catch (error) {
      res.status(500).json({ error: "Failed to join community" });
    }
  });

  // Leave a community (delete membership)
  app.delete("/api/memberships/:communityId", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const { communityId } = req.params;
      
      const membership = await storage.getMembership(userId, communityId);
      if (!membership) {
        return res.status(404).json({ error: "Membership not found" });
      }
      
      // Don't allow admins/creators to leave (they must transfer ownership first)
      if (membership.role === "admin") {
        const community = await storage.getCommunity(communityId);
        if (community?.creatorId === userId) {
          return res.status(400).json({ error: "Community creators cannot leave. Transfer ownership first." });
        }
      }
      
      const deleted = await storage.deleteMembership(userId, communityId);
      if (deleted) {
        res.json({ success: true });
      } else {
        res.status(500).json({ error: "Failed to leave community" });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to leave community" });
    }
  });

  // Get connection statuses for current user
  app.get("/api/connections", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const following = await storage.getFollowing(userId);
      
      const connectionStatus: Record<string, boolean> = {};
      for (const conn of following) {
        connectionStatus[conn.followingId] = true;
      }
      
      res.json(connectionStatus);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch connections" });
    }
  });

  app.get("/api/members/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "Member not found" });
      }
      
      const posts = await storage.getAllPosts();
      const classes = await storage.getAllClasses();
      const userPosts = posts.filter(p => p.authorId === user.id);
      const userClasses = classes.filter(c => c.creatorId === user.id);
      
      // Get follower and following counts
      const followersCount = await storage.getFollowersCount(user.id);
      const followingCount = await storage.getFollowingCount(user.id);
      
      res.json({
        ...user,
        postsCount: userPosts.length,
        classesCount: userClasses.length,
        followersCount,
        followingCount,
        recentPosts: userPosts.slice(0, 5),
        createdClasses: userClasses,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch member" });
    }
  });

  // Follow a member (handles private accounts)
  app.post("/api/members/:id/follow", async (req, res) => {
    try {
      const followingId = req.params.id;
      const followerId = req.body.userId || "user-1";
      
      if (followerId === followingId) {
        return res.status(400).json({ error: "Cannot follow yourself" });
      }
      
      const targetUser = await storage.getUser(followingId);
      if (!targetUser) {
        return res.status(404).json({ error: "Member not found" });
      }

      const existingConnection = await storage.getConnection(followerId, followingId);
      if (existingConnection) {
        return res.status(400).json({ error: "Already following this member" });
      }

      // Check if target user has a private account
      if (targetUser.isPrivate) {
        // Check for existing pending request
        const existingRequest = await storage.getConnectionRequest(followerId, followingId);
        if (existingRequest) {
          return res.status(400).json({ error: "Connection request already pending" });
        }

        // Create a connection request instead of direct connection
        await storage.createConnectionRequest({
          fromUserId: followerId,
          toUserId: followingId,
          status: "pending",
          createdAt: new Date().toISOString(),
        });
        
        return res.status(201).json({ requested: true, following: false });
      }

      // Public account - create direct connection
      await storage.createConnection({
        followerId,
        followingId,
        createdAt: new Date().toISOString(),
      });
      
      res.status(201).json({ following: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to follow member" });
    }
  });

  // Unfollow a member
  app.post("/api/members/:id/unfollow", async (req, res) => {
    try {
      const followingId = req.params.id;
      const followerId = req.body.userId || "user-1";
      
      const existingConnection = await storage.getConnection(followerId, followingId);
      if (!existingConnection) {
        return res.status(400).json({ error: "Not following this member" });
      }

      await storage.deleteConnection(followerId, followingId);
      
      res.json({ following: false });
    } catch (error) {
      res.status(500).json({ error: "Failed to unfollow member" });
    }
  });

  // Connection requests endpoints (for private accounts)
  // Note: In production, the userId MUST come from authenticated session context
  // The current implementation uses a default userId for demo purposes only
  app.get("/api/connection-requests", async (req, res) => {
    try {
      // In production, this should come from req.session.userId or auth middleware
      // For demo: locked to current user context, ignoring any query param manipulation attempts
      const authenticatedUserId = "user-1";  // This simulates authenticated user
      const type = req.query.type as string; // "received" or "sent"
      
      let requests;
      if (type === "sent") {
        requests = await storage.getSentConnectionRequests(authenticatedUserId);
      } else {
        requests = await storage.getPendingConnectionRequests(authenticatedUserId);
      }
      
      // Include requester/target user info
      const requestsWithUsers = await Promise.all(
        requests.map(async (r) => {
          const fromUser = await storage.getUser(r.fromUserId);
          const toUser = await storage.getUser(r.toUserId);
          return {
            ...r,
            fromUser: fromUser ? { id: fromUser.id, displayName: fromUser.displayName, username: fromUser.username, avatar: fromUser.profileImageUrl } : null,
            toUser: toUser ? { id: toUser.id, displayName: toUser.displayName, username: toUser.username, avatar: toUser.profileImageUrl } : null,
          };
        })
      );
      
      res.json(requestsWithUsers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch connection requests" });
    }
  });

  app.post("/api/connection-requests/:id/accept", async (req, res) => {
    try {
      const requestId = req.params.id;
      // In production, userId should come from authenticated session
      const userId = req.body.userId || "user-1";
      
      // Only fetch pending requests for this user (ownership check)
      const pendingRequests = await storage.getPendingConnectionRequests(userId);
      const request = pendingRequests.find(r => r.id === requestId);
      
      if (!request) {
        return res.status(404).json({ error: "Connection request not found or you don't have permission" });
      }
      
      // Verify the request is addressed to this user
      if (request.toUserId !== userId) {
        return res.status(403).json({ error: "Cannot accept requests addressed to other users" });
      }
      
      // Update request status to accepted
      await storage.updateConnectionRequestStatus(requestId, "accepted");
      
      // Create the actual connection
      await storage.createConnection({
        followerId: request.fromUserId,
        followingId: request.toUserId,
        createdAt: new Date().toISOString(),
      });
      
      res.json({ accepted: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to accept connection request" });
    }
  });

  app.post("/api/connection-requests/:id/reject", async (req, res) => {
    try {
      const requestId = req.params.id;
      // In production, userId should come from authenticated session
      const userId = req.body.userId || "user-1";
      
      // Only fetch pending requests for this user (ownership check)
      const pendingRequests = await storage.getPendingConnectionRequests(userId);
      const request = pendingRequests.find(r => r.id === requestId);
      
      if (!request) {
        return res.status(404).json({ error: "Connection request not found or you don't have permission" });
      }
      
      // Verify the request is addressed to this user
      if (request.toUserId !== userId) {
        return res.status(403).json({ error: "Cannot reject requests addressed to other users" });
      }
      
      await storage.updateConnectionRequestStatus(requestId, "rejected");
      
      res.json({ rejected: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to reject connection request" });
    }
  });

  app.delete("/api/connection-requests/:id", async (req, res) => {
    try {
      const requestId = req.params.id;
      // In production, userId should come from authenticated session
      const userId = (req.query.userId as string) || "user-1";
      
      // Verify ownership - user can only cancel their own sent requests
      const sentRequests = await storage.getSentConnectionRequests(userId);
      const request = sentRequests.find(r => r.id === requestId);
      
      if (!request) {
        return res.status(404).json({ error: "Connection request not found or you don't have permission" });
      }
      
      if (request.fromUserId !== userId) {
        return res.status(403).json({ error: "Cannot cancel requests sent by other users" });
      }
      
      await storage.deleteConnectionRequest(requestId);
      
      res.json({ cancelled: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to cancel connection request" });
    }
  });

  // Communities endpoints
  app.get("/api/communities", async (req, res) => {
    try {
      const communities = await storage.getAllCommunities();
      res.json(communities);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch communities" });
    }
  });

  app.get("/api/communities/:id", async (req, res) => {
    try {
      const community = await storage.getCommunity(req.params.id);
      if (!community) {
        return res.status(404).json({ error: "Community not found" });
      }
      res.json(community);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch community" });
    }
  });

  app.post("/api/communities", async (req, res) => {
    try {
      const validatedData = insertCommunitySchema.parse(req.body);
      const community = await storage.createCommunity(validatedData);
      res.status(201).json(community);
    } catch (error) {
      res.status(400).json({ error: "Invalid community data" });
    }
  });

  // Community setup endpoint - creates community with levels and checklist items
  app.post("/api/communities/setup", async (req, res) => {
    try {
      const { community: communityData, levels, checklistItems } = req.body;
      
      if (!communityData || !communityData.name || !communityData.description || !communityData.category) {
        return res.status(400).json({ error: "Missing required community fields" });
      }

      // Validate pricing for paid communities
      if (communityData.accessType === "paid") {
        const monthlyPrice = typeof communityData.monthlyPrice === "number" ? communityData.monthlyPrice : null;
        if (!monthlyPrice || monthlyPrice <= 0) {
          return res.status(400).json({ error: "Paid communities must have a valid monthly price" });
        }
      }

      // Safely convert pricing to numbers
      const monthlyPrice = communityData.monthlyPrice ? Number(communityData.monthlyPrice) : null;
      const yearlyPrice = communityData.yearlyPrice ? Number(communityData.yearlyPrice) : null;

      // Create the community
      const community = await storage.createCommunity({
        name: communityData.name,
        description: communityData.description,
        coverImage: communityData.coverImage || null,
        icon: communityData.icon || null,
        category: communityData.category,
        language: communityData.language || "english",
        isPublic: communityData.isPublic ?? true,
        creatorId: communityData.creatorId || "user-1",
        aboutVideo: communityData.aboutVideo || null,
        monthlyPrice: isNaN(monthlyPrice!) ? null : monthlyPrice,
        yearlyPrice: isNaN(yearlyPrice!) ? null : yearlyPrice,
        accessType: communityData.accessType || "free",
        websiteUrl: communityData.websiteUrl || null,
        guidelines: communityData.guidelines || null,
        setupComplete: communityData.setupComplete ?? true,
      });

      // Create membership for creator as admin
      await storage.createMembership({
        userId: communityData.creatorId || "user-1",
        communityId: community.id,
        role: "admin",
        joinedAt: new Date().toISOString(),
      });

      // Create gamification levels
      const createdLevels = [];
      if (levels && Array.isArray(levels)) {
        for (const level of levels) {
          const createdLevel = await storage.createMemberLevel({
            communityId: community.id,
            level: level.level,
            name: level.name,
            pointsRequired: level.pointsRequired,
            unlockReward: level.unlockReward || null,
            unlockClassId: null,
          });
          createdLevels.push(createdLevel);
        }
      }

      // Create welcome checklist items
      const createdChecklist = [];
      if (checklistItems && Array.isArray(checklistItems)) {
        for (const item of checklistItems) {
          const createdItem = await storage.createChecklistItem({
            communityId: community.id,
            title: item.title,
            description: item.description || null,
            actionUrl: null,
            order: item.order || 0,
          });
          createdChecklist.push(createdItem);
        }
      }

      res.status(201).json({
        community,
        levels: createdLevels,
        checklistItems: createdChecklist,
      });
    } catch (error) {
      console.error("Community setup error:", error);
      res.status(400).json({ error: "Failed to create community" });
    }
  });

  // Enrollments endpoints
  app.get("/api/enrollments", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const enrollments = await storage.getUserEnrollments(userId);
      res.json(enrollments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch enrollments" });
    }
  });

  app.post("/api/classes/:id/enroll", async (req, res) => {
    try {
      const classId = req.params.id;
      const userId = req.body.userId || "user-1";
      
      const classData = await storage.getClass(classId);
      if (!classData) {
        return res.status(404).json({ error: "Course not found" });
      }

      // Check if user is a member of the community
      const hasAccess = await checkCommunityAccess(userId, classData.communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }

      const existingEnrollment = await storage.getEnrollment(userId, classId);
      if (existingEnrollment) {
        return res.status(400).json({ error: "Already enrolled in this course" });
      }

      const enrollment = await storage.createEnrollment({
        userId,
        classId,
        progress: 0,
        completedModules: [],
        enrolledAt: new Date().toISOString(),
      });
      
      await storage.updateClassEnrolledCount(classId, 1);
      
      res.status(201).json({ 
        enrolled: true, 
        enrollment,
        enrolledCount: (classData.enrolledCount || 0) + 1 
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to enroll in course" });
    }
  });

  app.post("/api/classes/:id/unenroll", async (req, res) => {
    try {
      const classId = req.params.id;
      const userId = req.body.userId || "user-1";
      
      const classData = await storage.getClass(classId);
      if (!classData) {
        return res.status(404).json({ error: "Course not found" });
      }

      const existingEnrollment = await storage.getEnrollment(userId, classId);
      if (!existingEnrollment) {
        return res.status(400).json({ error: "Not enrolled in this course" });
      }

      await storage.deleteEnrollment(userId, classId);
      await storage.updateClassEnrolledCount(classId, -1);
      
      res.json({ 
        enrolled: false,
        enrolledCount: Math.max(0, (classData.enrolledCount || 0) - 1)
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to unenroll from course" });
    }
  });

  // Class access request endpoints
  app.post("/api/classes/:id/request-access", async (req, res) => {
    try {
      const classId = req.params.id;
      const userId = req.body.userId || "user-1";
      
      const classData = await storage.getClass(classId);
      if (!classData) {
        return res.status(404).json({ error: "Class not found" });
      }

      if (classData.accessType !== "private") {
        return res.status(400).json({ error: "Access requests are only for private classes" });
      }

      const hasAccess = await checkCommunityAccess(userId, classData.communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }

      const existingRequest = await storage.getClassAccessRequest(userId, classId);
      if (existingRequest) {
        return res.status(400).json({ error: "Access request already exists", request: existingRequest });
      }

      const request = await storage.createClassAccessRequest({
        classId,
        userId,
        status: "pending",
        requestedAt: new Date().toISOString(),
      });

      res.status(201).json({ success: true, request });
    } catch (error) {
      res.status(500).json({ error: "Failed to request access" });
    }
  });

  app.get("/api/classes/:id/access-requests", async (req, res) => {
    try {
      const classId = req.params.id;
      const userId = req.query.userId as string || "user-1";
      
      const classData = await storage.getClass(classId);
      if (!classData) {
        return res.status(404).json({ error: "Class not found" });
      }

      const isAdmin = await isCommunityAdmin(userId, classData.communityId);
      if (!isAdmin) {
        return res.status(403).json({ error: "Only community admins can view access requests" });
      }

      const requests = await storage.getPendingClassAccessRequests(classId);
      const users = await storage.getAllUsers();
      const userMap = new Map(users.map(u => [u.id, u]));

      const requestsWithUsers = requests.map(r => ({
        ...r,
        user: userMap.get(r.userId) || null,
      }));

      res.json(requestsWithUsers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch access requests" });
    }
  });

  app.post("/api/class-access-requests/:id/approve", async (req, res) => {
    try {
      const requestId = req.params.id;
      const reviewerId = req.body.userId || "user-1";

      const accessRequest = await storage.getClassAccessRequestById(requestId);
      if (!accessRequest) {
        return res.status(404).json({ error: "Access request not found" });
      }

      const classData = await storage.getClass(accessRequest.classId);
      if (!classData) {
        return res.status(404).json({ error: "Class not found" });
      }

      const isAdmin = await isCommunityAdmin(reviewerId, classData.communityId);
      if (!isAdmin) {
        return res.status(403).json({ error: "Only community admins can approve access requests" });
      }

      const updatedRequest = await storage.updateClassAccessRequestStatus(requestId, "approved", reviewerId);
      
      // Auto-enroll the user
      await storage.createEnrollment({
        userId: accessRequest.userId,
        classId: accessRequest.classId,
        progress: 0,
        completedModules: [],
        enrolledAt: new Date().toISOString(),
      });
      await storage.updateClassEnrolledCount(accessRequest.classId, 1);

      res.json({ success: true, request: updatedRequest });
    } catch (error) {
      res.status(500).json({ error: "Failed to approve access request" });
    }
  });

  app.post("/api/class-access-requests/:id/deny", async (req, res) => {
    try {
      const requestId = req.params.id;
      const reviewerId = req.body.userId || "user-1";

      const accessRequest = await storage.getClassAccessRequestById(requestId);
      if (!accessRequest) {
        return res.status(404).json({ error: "Access request not found" });
      }

      const classData = await storage.getClass(accessRequest.classId);
      if (!classData) {
        return res.status(404).json({ error: "Class not found" });
      }

      const isAdmin = await isCommunityAdmin(reviewerId, classData.communityId);
      if (!isAdmin) {
        return res.status(403).json({ error: "Only community admins can deny access requests" });
      }

      const updatedRequest = await storage.updateClassAccessRequestStatus(requestId, "denied", reviewerId);
      res.json({ success: true, request: updatedRequest });
    } catch (error) {
      res.status(500).json({ error: "Failed to deny access request" });
    }
  });

  app.get("/api/class-access-requests", async (req, res) => {
    try {
      const userId = req.query.userId as string || "user-1";
      const requests = await storage.getUserClassAccessRequests(userId);
      res.json(requests);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user access requests" });
    }
  });

  // Like toggle endpoint
  app.post("/api/posts/:id/like", async (req, res) => {
    try {
      const postId = req.params.id;
      const userId = req.body.userId || "user-1";
      
      const post = await storage.getPost(postId);
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }

      // Check if user is a member of the community
      const hasAccess = await checkCommunityAccess(userId, post.communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }

      const existingLike = await storage.getLike(userId, postId);
      
      if (existingLike) {
        await storage.deleteLike(userId, postId);
        await storage.updatePostLikes(postId, -1);
        res.json({ liked: false, likesCount: (post.likesCount || 0) - 1 });
      } else {
        await storage.createLike({ userId, targetId: postId, targetType: "post" });
        await storage.updatePostLikes(postId, 1);
        res.json({ liked: true, likesCount: (post.likesCount || 0) + 1 });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to toggle like" });
    }
  });

  // Notifications endpoints
  app.get("/api/notifications", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const notifications = await storage.getNotifications(userId);
      const users = await storage.getAllUsers();
      const userMap = new Map(users.map(u => [u.id, u]));
      
      const notificationsWithUsers = notifications.map(notification => ({
        ...notification,
        relatedUser: notification.relatedUserId ? userMap.get(notification.relatedUserId) || null : null,
      }));
      
      res.json(notificationsWithUsers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.patch("/api/notifications/:id/read", async (req, res) => {
    try {
      const notification = await storage.markAsRead(req.params.id);
      if (!notification) {
        return res.status(404).json({ error: "Notification not found" });
      }
      res.json(notification);
    } catch (error) {
      res.status(500).json({ error: "Failed to mark notification as read" });
    }
  });

  app.post("/api/notifications/read-all", async (req, res) => {
    try {
      const userId = req.body.userId || "user-1";
      await storage.markAllAsRead(userId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to mark all notifications as read" });
    }
  });

  // Bookmark toggle endpoint
  app.post("/api/posts/:id/bookmark", async (req, res) => {
    try {
      const postId = req.params.id;
      const userId = req.body.userId || "user-1";
      
      const post = await storage.getPost(postId);
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }

      // Check if user is a member of the community
      const hasAccess = await checkCommunityAccess(userId, post.communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }

      const existingBookmark = await storage.getBookmark(userId, postId);
      
      if (existingBookmark) {
        await storage.deleteBookmark(userId, postId);
        res.json({ bookmarked: false });
      } else {
        await storage.createBookmark({ userId, postId, createdAt: new Date().toISOString() });
        res.json({ bookmarked: true });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to toggle bookmark" });
    }
  });

  // Messaging endpoints
  app.get("/api/messages", async (req, res) => {
    try {
      const currentUserId = "user-1";
      const conversations = await storage.getConversationsByUser(currentUserId);
      const users = await storage.getAllUsers();
      const userMap = new Map(users.map(u => [u.id, u]));
      
      // Enrich conversations with participants and last message
      const enrichedConversations = await Promise.all(conversations.map(async (conv) => {
        const participants = await storage.getConversationParticipants(conv.id);
        const messages = await storage.getMessages(conv.id);
        const lastMessage = messages[messages.length - 1] || null;
        
        const participantUsers = participants
          .map(p => userMap.get(p.userId))
          .filter(Boolean);
        
        return {
          ...conv,
          participants: participantUsers,
          lastMessage,
        };
      }));
      
      res.json(enrichedConversations);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.get("/api/messages/:userId", async (req, res) => {
    try {
      const currentUserId = "user-1";
      const targetUserId = req.params.userId;
      
      const targetUser = await storage.getUser(targetUserId);
      if (!targetUser) {
        return res.status(404).json({ error: "User not found" });
      }
      
      const conversation = await storage.getOrCreateConversation(currentUserId, targetUserId);
      const messages = await storage.getMessages(conversation.id);
      const participants = await storage.getConversationParticipants(conversation.id);
      
      const users = await storage.getAllUsers();
      const userMap = new Map(users.map(u => [u.id, u]));
      
      const messagesWithSenders = messages.map(msg => ({
        ...msg,
        sender: userMap.get(msg.senderId) || null,
      }));
      
      const participantUsers = participants
        .map(p => userMap.get(p.userId))
        .filter(Boolean);
      
      res.json({
        ...conversation,
        participants: participantUsers,
        messages: messagesWithSenders,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch conversation" });
    }
  });

  app.post("/api/messages/:conversationId", async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { body, senderId } = req.body;
      
      if (!body || !senderId) {
        return res.status(400).json({ error: "Body and senderId are required" });
      }
      
      const conversation = await storage.getConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      
      const message = await storage.sendMessage(conversationId, senderId, body);
      const sender = await storage.getUser(senderId);
      
      res.status(201).json({ ...message, sender });
    } catch (error) {
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  // AI-powered category suggestions for courses with counts and mixed category support
  app.post("/api/suggest-categories", async (req, res) => {
    try {
      const { query } = req.body;
      
      if (!query || query.trim().length < 2) {
        return res.json({ suggestions: [] });
      }

      // Get current category stats from the platform
      const categoryStats = await storage.getClassCategoryStats();
      const categoryCountMap = new Map(categoryStats.map(s => [s.category.toLowerCase(), s]));
      
      // Get all unique categories with their counts
      const existingCategories = categoryStats.map(s => s.category);
      
      // Default categories for when platform is new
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
        "IT & Software",
        "Digital Marketing",
        "Tourism & Hospitality",
        "Agriculture & Export",
        "Gems & Jewelry",
      ];

      // Combine existing and default categories
      const allCategories = Array.from(new Set([...existingCategories, ...defaultCategories]));
      
      // Find matching categories from existing ones
      const matchingExisting = categoryStats
        .filter(s => s.category.toLowerCase().includes(query.toLowerCase()))
        .map(s => ({
          label: `${s.category} (${s.count} course${s.count !== 1 ? 's' : ''})`,
          category: s.category,
          count: s.count,
          isMixed: false,
        }));
      
      // Find matching default categories (not yet used)
      const matchingDefaults = defaultCategories
        .filter(cat => 
          cat.toLowerCase().includes(query.toLowerCase()) &&
          !categoryCountMap.has(cat.toLowerCase())
        )
        .map(cat => ({
          label: `${cat} (0 courses)`,
          category: cat,
          count: 0,
          isMixed: false,
        }));

      // Generate mixed category suggestions
      const mixedSuggestions: { label: string; category: string; count: number; isMixed: boolean }[] = [];
      const topCategories = categoryStats.slice(0, 5);
      
      // Create mixed suggestions by combining query-matching categories with top categories
      for (const match of matchingExisting.slice(0, 2)) {
        for (const top of topCategories) {
          if (top.category !== match.category) {
            const mixedCategory = `${match.category}, ${top.category}`;
            const totalCount = match.count + top.count;
            mixedSuggestions.push({
              label: `${mixedCategory} (${totalCount} courses combined)`,
              category: mixedCategory,
              count: totalCount,
              isMixed: true,
            });
            break; // Only one mixed per match
          }
        }
      }

      // If we have enough existing matches, prioritize those
      if (matchingExisting.length >= 3) {
        const combined = [...matchingExisting, ...mixedSuggestions.slice(0, 1), ...matchingDefaults]
          .slice(0, 6);
        return res.json({ suggestions: combined });
      }

      // Call AI for additional suggestions
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a course category suggestion assistant. Given a partial search query, suggest relevant course categories. 
            
Return ONLY a JSON array of 3-5 category name strings. Categories should be:
- Concise (2-4 words max)
- Professional and suitable for an educational platform
- Focus on practical skills relevant to Sri Lanka and global markets
- You can suggest mixed/combined categories using comma separation (e.g., "IT & Software, Digital Marketing")

IMPORTANT: Prefer existing categories when relevant to encourage consistency. Existing categories on the platform: ${allCategories.join(", ")}`
          },
          {
            role: "user", 
            content: `Suggest course categories matching: "${query}"`
          }
        ],
        max_tokens: 200,
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content || "[]";
      let aiSuggestions: string[] = [];
      
      try {
        const parsed = JSON.parse(content);
        if (Array.isArray(parsed)) {
          aiSuggestions = parsed.filter((s): s is string => typeof s === "string");
        }
      } catch {
        const matches = content.match(/"([^"]+)"/g);
        if (matches) {
          aiSuggestions = matches.map(m => m.replace(/"/g, ""));
        }
      }

      // Process AI suggestions to add counts
      const aiProcessed = aiSuggestions.map(suggestion => {
        const isMixed = suggestion.includes(",");
        if (isMixed) {
          const parts = suggestion.split(",").map(s => s.trim());
          let totalCount = 0;
          for (const part of parts) {
            const stat = categoryCountMap.get(part.toLowerCase());
            if (stat) totalCount += stat.count;
          }
          return {
            label: `${suggestion} (${totalCount} courses combined)`,
            category: suggestion,
            count: totalCount,
            isMixed: true,
          };
        } else {
          const stat = categoryCountMap.get(suggestion.toLowerCase());
          const count = stat?.count || 0;
          return {
            label: `${suggestion} (${count} course${count !== 1 ? 's' : ''})`,
            category: suggestion,
            count,
            isMixed: false,
          };
        }
      });

      // Combine all suggestions, prioritize by count, then limit
      const allSuggestions = [...matchingExisting, ...matchingDefaults, ...aiProcessed, ...mixedSuggestions];
      
      // Deduplicate by category (case-insensitive)
      const seen = new Set<string>();
      const unique = allSuggestions.filter(s => {
        const key = s.category.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      
      // Sort by count (descending), then take top 6
      const sorted = unique.sort((a, b) => b.count - a.count).slice(0, 6);
      
      res.json({ suggestions: sorted });
    } catch (error) {
      console.error("Category suggestion error:", error);
      res.json({ suggestions: [] });
    }
  });

  // AI-powered category suggestions for communities with counts
  app.post("/api/suggest-community-categories", async (req, res) => {
    try {
      const { query } = req.body;
      
      if (!query || query.trim().length < 2) {
        return res.json({ suggestions: [] });
      }

      // Get current category stats from the platform
      const categoryStats = await storage.getCommunityCategoryStats();
      const categoryCountMap = new Map(categoryStats.map(s => [s.category.toLowerCase(), s]));
      
      // Get all unique categories with their counts
      const existingCategories = categoryStats.map(s => s.category);
      
      // Default categories for communities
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

      // Combine existing and default categories
      const allCategories = Array.from(new Set([...existingCategories, ...defaultCategories]));
      
      // Find matching categories from existing ones
      const matchingExisting = categoryStats
        .filter(s => s.category.toLowerCase().includes(query.toLowerCase()))
        .map(s => ({
          label: `${s.category} (${s.count} communit${s.count !== 1 ? 'ies' : 'y'})`,
          category: s.category,
          count: s.count,
          isMixed: false,
        }));
      
      // Find matching default categories (not yet used)
      const matchingDefaults = defaultCategories
        .filter(cat => 
          cat.toLowerCase().includes(query.toLowerCase()) &&
          !categoryCountMap.has(cat.toLowerCase())
        )
        .map(cat => ({
          label: `${cat} (0 communities)`,
          category: cat,
          count: 0,
          isMixed: false,
        }));

      // If we have enough existing matches, prioritize those
      if (matchingExisting.length >= 3) {
        const combined = [...matchingExisting, ...matchingDefaults].slice(0, 6);
        return res.json({ suggestions: combined });
      }

      // Call AI for additional suggestions
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a community category suggestion assistant. Given a partial search query, suggest relevant community categories for an educational platform.
            
Return ONLY a JSON array of 3-5 category name strings. Categories should be:
- Concise (1-3 words max)
- Professional and suitable for an educational community platform
- Focus on learning topics, industries, or skills relevant to Sri Lanka and global markets

IMPORTANT: Prefer existing categories when relevant to encourage consistency. Existing categories on the platform: ${allCategories.join(", ")}`
          },
          {
            role: "user", 
            content: `Suggest community categories matching: "${query}"`
          }
        ],
        max_tokens: 150,
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content || "[]";
      let aiSuggestions: string[] = [];
      
      try {
        const parsed = JSON.parse(content);
        if (Array.isArray(parsed)) {
          aiSuggestions = parsed.filter((s): s is string => typeof s === "string");
        }
      } catch {
        const matches = content.match(/"([^"]+)"/g);
        if (matches) {
          aiSuggestions = matches.map(m => m.replace(/"/g, ""));
        }
      }

      // Process AI suggestions to add counts
      const aiProcessed = aiSuggestions.map(suggestion => {
        const stat = categoryCountMap.get(suggestion.toLowerCase());
        const count = stat?.count || 0;
        return {
          label: `${suggestion} (${count} communit${count !== 1 ? 'ies' : 'y'})`,
          category: suggestion,
          count,
          isMixed: false,
        };
      });

      // Combine all suggestions, prioritize by count, then limit
      const allSuggestions = [...matchingExisting, ...matchingDefaults, ...aiProcessed];
      
      // Deduplicate by category (case-insensitive)
      const seen = new Set<string>();
      const unique = allSuggestions.filter(s => {
        const key = s.category.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      
      // Sort by count (descending), then take top 6
      const sorted = unique.sort((a, b) => b.count - a.count).slice(0, 6);
      
      res.json({ suggestions: sorted });
    } catch (error) {
      console.error("Community category suggestion error:", error);
      res.json({ suggestions: [] });
    }
  });

  // Writing tools endpoint for on-demand text transformation
  app.post("/api/writing-tools", async (req, res) => {
    try {
      const { text, tool } = req.body;
      
      const toolPrompts: Record<string, string> = {
        describe: `Describe this change or update in a clear, informative way. If the text is a brief note or topic, expand it into a proper description. Keep it concise but complete.`,
        proofread: `Proofread and fix any grammar, spelling, or punctuation errors in the following text. Keep the original meaning and tone. Only fix errors, don't rewrite.`,
        rewrite: `Rewrite the following text to improve clarity and flow while maintaining the same meaning. Make it more engaging and well-structured.`,
        friendly: `Rewrite the following text in a more casual, friendly, and approachable tone. Keep it warm and conversational.`,
        professional: `Rewrite the following text in a more formal, professional tone. Keep it clear and business-appropriate.`,
        concise: `Make the following text more concise and direct. Remove unnecessary words while keeping the key message clear.`,
        summary: `Provide a brief summary of the following text. Capture the main points in 2-3 sentences.`,
        keypoints: `Extract the key points from the following text. Format as a bullet list with the most important takeaways.`,
        list: `Convert the following text into a well-organized bullet list. Each point should be clear and concise.`,
        table: `Convert the following information into a simple markdown table format if applicable. If not suitable for a table, organize it in a structured way.`,
        compose: `You are a helpful writing assistant. The user wants help composing content. If they provided a topic or brief notes, expand it into a well-written piece. If empty, ask what they'd like to write about. Keep it relevant for an educational learning platform.`,
      };

      const systemPrompt = toolPrompts[tool] || toolPrompts.rewrite;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `${systemPrompt}\n\nRespond with ONLY the transformed text, no explanations or preamble.`
          },
          {
            role: "user",
            content: text || "(empty - help me compose something)"
          }
        ],
        max_tokens: 1000,
        temperature: 0.7,
      });

      const result = response.choices[0]?.message?.content || text;
      res.json({ result });
    } catch (error) {
      console.error("Writing tools error:", error);
      res.status(500).json({ error: "Failed to process text" });
    }
  });

  // Generic AI text suggestions endpoint
  app.post("/api/suggest-text", async (req, res) => {
    try {
      const { query, context, fieldType } = req.body;
      
      if (!query || query.trim().length < 3) {
        return res.json({ suggestions: [] });
      }

      const systemPrompts: Record<string, string> = {
        title: `You are a helpful assistant that suggests engaging titles for educational content. Given a partial title, suggest 2-3 improved or completed versions. Return ONLY a JSON array of strings. Titles should be:
- Clear and descriptive
- Engaging but professional
- 5-15 words max
- Suitable for a learning platform in Sri Lanka`,
        
        content: `You are a helpful writing assistant for an educational platform. Given partial content, suggest 2-3 ways to complete or improve the text. Return ONLY a JSON array of strings. Each suggestion should:
- Continue naturally from what's written
- Be informative and engaging
- Be appropriate for educational/learning context
- Be 1-3 sentences max`,
        
        description: `You are a helpful assistant that writes compelling descriptions. Given a partial description, suggest 2-3 improved or completed versions. Return ONLY a JSON array of strings. Descriptions should:
- Be clear and informative
- Highlight key benefits or features
- Be 2-4 sentences max
- Appeal to learners in Sri Lanka`,
        
        name: `You are a helpful assistant that suggests names for educational communities or courses. Given a partial name, suggest 2-3 improved or completed versions. Return ONLY a JSON array of strings. Names should:
- Be memorable and professional
- Be 2-6 words max
- Be appropriate for Sri Lankan learners`,
      };

      const systemPrompt = systemPrompts[fieldType] || systemPrompts.content;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user", 
            content: `Context: ${context}\n\nComplete or improve this ${fieldType}: "${query}"`
          }
        ],
        max_tokens: 300,
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content || "[]";
      let suggestions: string[] = [];
      
      try {
        const parsed = JSON.parse(content);
        if (Array.isArray(parsed)) {
          suggestions = parsed.filter((s): s is string => typeof s === "string");
        }
      } catch {
        const matches = content.match(/"([^"]+)"/g);
        if (matches) {
          suggestions = matches.map(m => m.replace(/"/g, ""));
        }
      }

      res.json({ suggestions: suggestions.slice(0, 3) });
    } catch (error) {
      console.error("Text suggestion error:", error);
      res.json({ suggestions: [] });
    }
  });

  // ============================================
  // Community-Exclusive Entity Routes
  // ============================================

  // Community Events (Calendar)
  app.get("/api/communities/:communityId/events", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const { communityId } = req.params;
      
      const hasAccess = await checkCommunityAccess(userId, communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const events = await storage.getCommunityEvents(communityId);
      res.json(events);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch community events" });
    }
  });

  app.post("/api/communities/:communityId/events", async (req, res) => {
    try {
      const userId = (req.body.createdBy as string) || "user-1";
      const { communityId } = req.params;
      
      const isAdmin = await isCommunityAdmin(userId, communityId);
      if (!isAdmin) {
        return res.status(403).json({ error: "Only community admins can create events." });
      }
      
      const validatedData = insertCommunityEventSchema.parse({
        ...req.body,
        communityId,
        createdAt: new Date().toISOString(),
      });
      
      const event = await storage.createCommunityEvent(validatedData);
      res.status(201).json(event);
    } catch (error) {
      res.status(400).json({ error: "Invalid event data" });
    }
  });

  // Post Categories
  app.get("/api/communities/:communityId/categories", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const { communityId } = req.params;
      
      const hasAccess = await checkCommunityAccess(userId, communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const categories = await storage.getPostCategories(communityId);
      res.json(categories);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch post categories" });
    }
  });

  // Member Levels
  app.get("/api/communities/:communityId/levels", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const { communityId } = req.params;
      
      const hasAccess = await checkCommunityAccess(userId, communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const levels = await storage.getMemberLevels(communityId);
      res.json(levels);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch member levels" });
    }
  });

  // Member Points
  app.get("/api/communities/:communityId/members/:userId/points", async (req, res) => {
    try {
      const requestingUserId = (req.query.requestingUserId as string) || "user-1";
      const { communityId, userId } = req.params;
      
      const hasAccess = await checkCommunityAccess(requestingUserId, communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const points = await storage.getMemberPoints(userId, communityId);
      if (!points) {
        return res.json({ userId, communityId, points: 0, level: 1, contributions: 0 });
      }
      res.json(points);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch member points" });
    }
  });

  // Leaderboard
  app.get("/api/communities/:communityId/leaderboard", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const { communityId } = req.params;
      const period = (req.query.period as '7-day' | '30-day' | 'all-time') || 'all-time';
      
      const hasAccess = await checkCommunityAccess(userId, communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const leaderboard = await storage.getLeaderboard(communityId, period);
      
      const users = await storage.getAllUsers();
      const userMap = new Map(users.map(u => [u.id, u]));
      
      const leaderboardWithUsers = leaderboard.map((entry, index) => ({
        rank: index + 1,
        ...entry,
        user: userMap.get(entry.userId) || null,
      }));
      
      res.json(leaderboardWithUsers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
  });

  // Activity Logs (for heatmap)
  app.get("/api/users/:userId/activity", async (req, res) => {
    try {
      const { userId } = req.params;
      const communityId = req.query.communityId as string | undefined;
      
      if (communityId) {
        const logs = await storage.getActivityLogs(userId, communityId);
        res.json(logs);
      } else {
        const userMemberships = await storage.getUserMemberships(userId);
        const allLogs = await Promise.all(
          userMemberships.map(m => storage.getActivityLogs(userId, m.communityId))
        );
        res.json(allLogs.flat());
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch activity logs" });
    }
  });

  // User's Memberships (communities they belong to)
  app.get("/api/users/:userId/memberships", async (req, res) => {
    try {
      const { userId } = req.params;
      
      const memberships = await storage.getUserMemberships(userId);
      const communities = await storage.getAllCommunities();
      const communityMap = new Map(communities.map(c => [c.id, c]));
      
      const membershipsWithCommunities = memberships.map(m => ({
        ...m,
        community: communityMap.get(m.communityId) || null,
      }));
      
      res.json(membershipsWithCommunities);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user memberships" });
    }
  });

  // Communities owned by user (where user is creator)
  app.get("/api/users/:userId/owned-communities", async (req, res) => {
    try {
      const { userId } = req.params;
      
      const communities = await storage.getAllCommunities();
      const ownedCommunities = communities.filter(c => c.creatorId === userId);
      
      res.json(ownedCommunities);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch owned communities" });
    }
  });

  // User Contributions per Community
  app.get("/api/users/:userId/contributions", async (req, res) => {
    try {
      const { userId } = req.params;
      
      const userMemberships = await storage.getUserMemberships(userId);
      const communities = await storage.getAllCommunities();
      const communityMap = new Map(communities.map(c => [c.id, c]));
      
      const contributions = await Promise.all(
        userMemberships.map(async (m) => {
          const points = await storage.getMemberPoints(userId, m.communityId);
          return {
            communityId: m.communityId,
            communityName: communityMap.get(m.communityId)?.name || "Unknown",
            contributions: points?.contributions || 0,
            points: points?.points || 0,
            level: points?.level || 1,
          };
        })
      );
      
      res.json(contributions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user contributions" });
    }
  });

  // Checklist Items
  app.get("/api/communities/:communityId/checklist", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const { communityId } = req.params;
      
      const hasAccess = await checkCommunityAccess(userId, communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const items = await storage.getChecklistItems(communityId);
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch checklist items" });
    }
  });

  // User's Checklist Progress
  app.get("/api/communities/:communityId/checklist/progress", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const { communityId } = req.params;
      
      const hasAccess = await checkCommunityAccess(userId, communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const progress = await storage.getUserChecklistProgress(userId, communityId);
      res.json(progress);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch checklist progress" });
    }
  });

  // Mark Checklist Item Complete
  app.post("/api/communities/:communityId/checklist/:itemId/complete", async (req, res) => {
    try {
      const userId = (req.body.userId as string) || "user-1";
      const { communityId, itemId } = req.params;
      
      const hasAccess = await checkCommunityAccess(userId, communityId);
      if (!hasAccess) {
        return res.status(403).json({ error: "Access denied. You must be a community member." });
      }
      
      const items = await storage.getChecklistItems(communityId);
      const item = items.find(i => i.id === itemId);
      if (!item) {
        return res.status(404).json({ error: "Checklist item not found" });
      }
      
      const existingProgress = await storage.getUserChecklistProgress(userId, communityId);
      const alreadyCompleted = existingProgress.some(p => p.checklistItemId === itemId);
      if (alreadyCompleted) {
        return res.status(400).json({ error: "Item already completed" });
      }
      
      const progress = await storage.createChecklistProgress({
        userId,
        checklistItemId: itemId,
        completedAt: new Date().toISOString(),
      });
      
      res.status(201).json(progress);
    } catch (error) {
      res.status(500).json({ error: "Failed to complete checklist item" });
    }
  });

  // Get community levels
  app.get("/api/communities/:communityId/levels", async (req, res) => {
    try {
      const { communityId } = req.params;
      const levels = await storage.getMemberLevels(communityId);
      res.json(levels);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch levels" });
    }
  });

  // Admin: Update all levels for a community
  app.put("/api/communities/:communityId/levels", async (req, res) => {
    try {
      const userId = (req.body.userId as string) || "user-1";
      const { communityId } = req.params;
      const { levels } = req.body;
      
      const isAdmin = await isCommunityAdmin(userId, communityId);
      if (!isAdmin) {
        return res.status(403).json({ error: "Only community admins can update gamification levels" });
      }
      
      if (!Array.isArray(levels) || levels.length === 0) {
        return res.status(400).json({ error: "Levels array is required" });
      }
      
      for (const level of levels) {
        if (typeof level.name !== "string" || level.name.trim() === "") {
          return res.status(400).json({ error: "Each level must have a valid name" });
        }
        if (typeof level.pointsRequired !== "number" || level.pointsRequired < 0) {
          return res.status(400).json({ error: "Each level must have valid pointsRequired (non-negative number)" });
        }
      }
      
      const updatedLevels = await storage.replaceCommunityLevels(communityId, levels.map((l: any, idx: number) => ({
        communityId,
        level: idx + 1,
        name: l.name,
        pointsRequired: l.pointsRequired,
        unlockReward: l.unlockReward || null,
        unlockCourseId: l.unlockCourseId || null,
      })));
      
      res.json(updatedLevels);
    } catch (error) {
      res.status(500).json({ error: "Failed to update levels" });
    }
  });

  // Admin: Add a new level
  app.post("/api/communities/:communityId/levels", async (req, res) => {
    try {
      const userId = (req.body.userId as string) || "user-1";
      const { communityId } = req.params;
      
      const isAdmin = await isCommunityAdmin(userId, communityId);
      if (!isAdmin) {
        return res.status(403).json({ error: "Only community admins can add gamification levels" });
      }
      
      if (req.body.name !== undefined && (typeof req.body.name !== "string" || req.body.name.trim() === "")) {
        return res.status(400).json({ error: "Level name must be a non-empty string" });
      }
      if (req.body.pointsRequired !== undefined && (typeof req.body.pointsRequired !== "number" || req.body.pointsRequired < 0)) {
        return res.status(400).json({ error: "pointsRequired must be a non-negative number" });
      }
      
      const existingLevels = await storage.getMemberLevels(communityId);
      const newLevelNumber = existingLevels.length + 1;
      const highestPoints = existingLevels.length > 0 
        ? Math.max(...existingLevels.map(l => l.pointsRequired))
        : 0;
      
      const newLevel = await storage.createMemberLevel({
        communityId,
        level: newLevelNumber,
        name: req.body.name || `Level ${newLevelNumber}`,
        pointsRequired: req.body.pointsRequired ?? highestPoints + 500,
        unlockReward: req.body.unlockReward || null,
        unlockClassId: req.body.unlockClassId || null,
      });
      
      res.status(201).json(newLevel);
    } catch (error) {
      res.status(500).json({ error: "Failed to create level" });
    }
  });

  // Admin: Update a specific level
  app.patch("/api/communities/:communityId/levels/:levelId", async (req, res) => {
    try {
      const userId = (req.body.userId as string) || "user-1";
      const { communityId, levelId } = req.params;
      
      const isAdmin = await isCommunityAdmin(userId, communityId);
      if (!isAdmin) {
        return res.status(403).json({ error: "Only community admins can update gamification levels" });
      }
      
      const updated = await storage.updateMemberLevel(levelId, {
        name: req.body.name,
        pointsRequired: req.body.pointsRequired,
        unlockReward: req.body.unlockReward,
        unlockClassId: req.body.unlockClassId,
      });
      
      if (!updated) {
        return res.status(404).json({ error: "Level not found" });
      }
      
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Failed to update level" });
    }
  });

  // Admin: Delete a level
  app.delete("/api/communities/:communityId/levels/:levelId", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "user-1";
      const { communityId, levelId } = req.params;
      
      const isAdmin = await isCommunityAdmin(userId, communityId);
      if (!isAdmin) {
        return res.status(403).json({ error: "Only community admins can delete gamification levels" });
      }
      
      const deleted = await storage.deleteMemberLevel(levelId);
      if (!deleted) {
        return res.status(404).json({ error: "Level not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete level" });
    }
  });

  // Discover communities (public endpoint)
  app.get("/api/discover", async (req, res) => {
    try {
      const search = (req.query.search as string) || "";
      const category = req.query.category as string;
      const language = req.query.language as string;
      
      let communities = await storage.getAllCommunities();
      
      // Filter by public communities only
      communities = communities.filter(c => c.isPublic);
      
      // Filter by search query
      if (search) {
        const searchLower = search.toLowerCase();
        communities = communities.filter(c => 
          c.name.toLowerCase().includes(searchLower) ||
          c.description.toLowerCase().includes(searchLower)
        );
      }
      
      // Filter by category
      if (category && category !== "All") {
        communities = communities.filter(c => c.category === category);
      }
      
      // Filter by language
      if (language && language !== "All") {
        communities = communities.filter(c => c.language === language);
      }
      
      // Sort by rank (if exists) then by member count
      communities = communities.sort((a, b) => {
        if (a.rank && b.rank) return a.rank - b.rank;
        if (a.rank) return -1;
        if (b.rank) return 1;
        return (b.memberCount || 0) - (a.memberCount || 0);
      });
      
      res.json(communities);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch communities" });
    }
  });

  // Get available categories
  app.get("/api/discover/categories", async (req, res) => {
    try {
      const categories = [
        "All", "Hobbies", "Music", "Money", "Spirituality", 
        "Tech", "Health", "Sports", "Self-improvement", "Relationships"
      ];
      res.json(categories);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  // Get available languages
  app.get("/api/discover/languages", async (req, res) => {
    try {
      const languages = [
        "All", "English", "Sinhala", "Tamil", "German", 
        "Spanish", "French", "Chinese", "Italian", "Dutch"
      ];
      res.json(languages);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch languages" });
    }
  });

  return httpServer;
}
