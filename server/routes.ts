import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertPostSchema, insertDiscussionSchema, insertCourseSchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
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
      const posts = await storage.getAllPosts();
      const users = await storage.getAllUsers();
      const userMap = new Map(users.map(u => [u.id, u]));
      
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
      const post = await storage.createPost(validatedData);
      res.status(201).json(post);
    } catch (error) {
      res.status(400).json({ error: "Invalid post data" });
    }
  });

  app.get("/api/posts/:id", async (req, res) => {
    try {
      const post = await storage.getPost(req.params.id);
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }
      
      const author = await storage.getUser(post.authorId);
      res.json({ ...post, author });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch post" });
    }
  });

  // Courses endpoints
  app.get("/api/courses", async (req, res) => {
    try {
      const courses = await storage.getAllCourses();
      const users = await storage.getAllUsers();
      const userMap = new Map(users.map(u => [u.id, u]));
      
      const coursesWithCreators = courses.map(course => ({
        ...course,
        creator: userMap.get(course.creatorId) || null,
      }));
      
      res.json(coursesWithCreators);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch courses" });
    }
  });

  app.post("/api/courses", async (req, res) => {
    try {
      const validatedData = insertCourseSchema.parse(req.body);
      const course = await storage.createCourse(validatedData);
      res.status(201).json(course);
    } catch (error) {
      res.status(400).json({ error: "Invalid course data" });
    }
  });

  app.get("/api/courses/:id", async (req, res) => {
    try {
      const course = await storage.getCourse(req.params.id);
      if (!course) {
        return res.status(404).json({ error: "Course not found" });
      }
      
      const creator = await storage.getUser(course.creatorId);
      const modules = await storage.getCourseModules(course.id);
      res.json({ ...course, creator, modules });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch course" });
    }
  });

  // Discussions endpoints
  app.get("/api/discussions", async (req, res) => {
    try {
      const discussions = await storage.getAllDiscussions();
      const users = await storage.getAllUsers();
      const userMap = new Map(users.map(u => [u.id, u]));
      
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
      const discussion = await storage.createDiscussion(validatedData);
      res.status(201).json(discussion);
    } catch (error) {
      res.status(400).json({ error: "Invalid discussion data" });
    }
  });

  app.get("/api/discussions/:id", async (req, res) => {
    try {
      const discussion = await storage.getDiscussion(req.params.id);
      if (!discussion) {
        return res.status(404).json({ error: "Discussion not found" });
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
      const users = await storage.getAllUsers();
      const posts = await storage.getAllPosts();
      const courses = await storage.getAllCourses();
      
      const membersWithStats = users.map(user => {
        const userPosts = posts.filter(p => p.authorId === user.id);
        const userCourses = courses.filter(c => c.creatorId === user.id);
        return {
          ...user,
          postsCount: userPosts.length,
          coursesCount: userCourses.length,
        };
      });
      
      res.json(membersWithStats);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch members" });
    }
  });

  app.get("/api/members/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "Member not found" });
      }
      
      const posts = await storage.getAllPosts();
      const courses = await storage.getAllCourses();
      const userPosts = posts.filter(p => p.authorId === user.id);
      const userCourses = courses.filter(c => c.creatorId === user.id);
      
      res.json({
        ...user,
        postsCount: userPosts.length,
        coursesCount: userCourses.length,
        recentPosts: userPosts.slice(0, 5),
        createdCourses: userCourses,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch member" });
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

  return httpServer;
}
