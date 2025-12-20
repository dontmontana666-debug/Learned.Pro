import { 
  type User, type InsertUser,
  type Community, type InsertCommunity,
  type Post, type InsertPost,
  type Course, type InsertCourse,
  type CourseModule, type InsertCourseModule,
  type Discussion, type InsertDiscussion,
  type Comment, type InsertComment,
  type Membership, type InsertMembership,
  type Like, type InsertLike,
  type Enrollment, type InsertEnrollment,
  type Bookmark, type InsertBookmark,
  type Notification, type InsertNotification,
  type Connection, type InsertConnection,
  type IndustryGroup, type InsertIndustryGroup,
  type GroupMembership, type InsertGroupMembership,
  type Conversation, type InsertConversation,
  type ConversationParticipant, type InsertConversationParticipant,
  type Message, type InsertMessage,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  
  // Communities
  getCommunity(id: string): Promise<Community | undefined>;
  getAllCommunities(): Promise<Community[]>;
  createCommunity(community: InsertCommunity): Promise<Community>;
  
  // Posts
  getPost(id: string): Promise<Post | undefined>;
  getPostsByCommunity(communityId: string): Promise<Post[]>;
  getAllPosts(): Promise<Post[]>;
  createPost(post: InsertPost): Promise<Post>;
  updatePostLikes(id: string, increment: number): Promise<Post | undefined>;
  updatePostComments(id: string, increment: number): Promise<Post | undefined>;
  
  // Courses
  getCourse(id: string): Promise<Course | undefined>;
  getCoursesByCommunity(communityId: string): Promise<Course[]>;
  getAllCourses(): Promise<Course[]>;
  createCourse(course: InsertCourse): Promise<Course>;
  
  // Course Modules
  getCourseModules(courseId: string): Promise<CourseModule[]>;
  createCourseModule(module: InsertCourseModule): Promise<CourseModule>;
  
  // Discussions
  getDiscussion(id: string): Promise<Discussion | undefined>;
  getDiscussionsByCommunity(communityId: string): Promise<Discussion[]>;
  getAllDiscussions(): Promise<Discussion[]>;
  createDiscussion(discussion: InsertDiscussion): Promise<Discussion>;
  
  // Comments
  getCommentsByParent(parentId: string, parentType: string): Promise<Comment[]>;
  createComment(comment: InsertComment): Promise<Comment>;
  
  // Memberships
  getMembership(userId: string, communityId: string): Promise<Membership | undefined>;
  getUserMemberships(userId: string): Promise<Membership[]>;
  getCommunityMembers(communityId: string): Promise<Membership[]>;
  createMembership(membership: InsertMembership): Promise<Membership>;
  
  // Likes
  getLike(userId: string, targetId: string): Promise<Like | undefined>;
  createLike(like: InsertLike): Promise<Like>;
  deleteLike(userId: string, targetId: string): Promise<boolean>;
  
  // Enrollments
  getEnrollment(userId: string, courseId: string): Promise<Enrollment | undefined>;
  getUserEnrollments(userId: string): Promise<Enrollment[]>;
  createEnrollment(enrollment: InsertEnrollment): Promise<Enrollment>;
  deleteEnrollment(userId: string, courseId: string): Promise<boolean>;
  updateCourseEnrolledCount(courseId: string, increment: number): Promise<Course | undefined>;
  
  // Bookmarks
  getBookmark(userId: string, postId: string): Promise<Bookmark | undefined>;
  getUserBookmarks(userId: string): Promise<Bookmark[]>;
  createBookmark(bookmark: InsertBookmark): Promise<Bookmark>;
  deleteBookmark(userId: string, postId: string): Promise<boolean>;
  
  // Notifications
  getNotifications(userId: string): Promise<Notification[]>;
  markAsRead(id: string): Promise<Notification | undefined>;
  markAllAsRead(userId: string): Promise<void>;
  
  // Connections (follow system)
  getConnection(followerId: string, followingId: string): Promise<Connection | undefined>;
  createConnection(connection: InsertConnection): Promise<Connection>;
  deleteConnection(followerId: string, followingId: string): Promise<boolean>;
  getFollowers(userId: string): Promise<Connection[]>;
  getFollowing(userId: string): Promise<Connection[]>;
  getFollowersCount(userId: string): Promise<number>;
  getFollowingCount(userId: string): Promise<number>;
  
  // Stats
  getStats(): Promise<{
    totalMembers: number;
    totalCourses: number;
    totalPosts: number;
    activeToday: number;
  }>;
  
  // Industry Groups
  getIndustryGroups(): Promise<IndustryGroup[]>;
  getIndustryGroupBySlug(slug: string): Promise<IndustryGroup | undefined>;
  getGroupMemberships(userId: string): Promise<GroupMembership[]>;
  joinGroup(userId: string, groupId: string): Promise<GroupMembership>;
  leaveGroup(userId: string, groupId: string): Promise<void>;
  isUserInGroup(userId: string, groupId: string): Promise<boolean>;
  getGroupPosts(groupId: string): Promise<(Post & { author: User })[]>;
  
  // Messaging
  getConversationsByUser(userId: string): Promise<Conversation[]>;
  getOrCreateConversation(userId1: string, userId2: string): Promise<Conversation>;
  getMessages(conversationId: string): Promise<Message[]>;
  sendMessage(conversationId: string, senderId: string, body: string): Promise<Message>;
  getConversationParticipants(conversationId: string): Promise<ConversationParticipant[]>;
  getConversation(id: string): Promise<Conversation | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private communities: Map<string, Community>;
  private posts: Map<string, Post>;
  private courses: Map<string, Course>;
  private courseModules: Map<string, CourseModule>;
  private discussions: Map<string, Discussion>;
  private comments: Map<string, Comment>;
  private memberships: Map<string, Membership>;
  private likes: Map<string, Like>;
  private enrollments: Map<string, Enrollment>;
  private bookmarks: Map<string, Bookmark>;
  private notifications: Map<string, Notification>;
  private connections: Map<string, Connection>;
  private industryGroups: Map<string, IndustryGroup>;
  private groupMemberships: Map<string, GroupMembership>;
  private conversations: Map<string, Conversation>;
  private conversationParticipants: Map<string, ConversationParticipant>;
  private messages: Map<string, Message>;

  constructor() {
    this.users = new Map();
    this.communities = new Map();
    this.posts = new Map();
    this.courses = new Map();
    this.courseModules = new Map();
    this.discussions = new Map();
    this.comments = new Map();
    this.memberships = new Map();
    this.likes = new Map();
    this.enrollments = new Map();
    this.bookmarks = new Map();
    this.notifications = new Map();
    this.connections = new Map();
    this.industryGroups = new Map();
    this.groupMemberships = new Map();
    this.conversations = new Map();
    this.conversationParticipants = new Map();
    this.messages = new Map();
    
    this.seedData();
  }

  private seedData() {
    const now = new Date().toISOString();
    const yesterday = new Date(Date.now() - 86400000).toISOString();
    const twoDaysAgo = new Date(Date.now() - 172800000).toISOString();

    // Seed users
    const users: User[] = [
      {
        id: "user-1",
        username: "kasunp",
        email: "kasun@example.com",
        password: "hashed",
        displayName: "Kasun Perera",
        bio: "Full-stack developer & educator. Passionate about teaching web development.",
        avatar: null,
        role: "Admin",
      },
      {
        id: "user-2",
        username: "nimali",
        email: "nimali@example.com",
        password: "hashed",
        displayName: "Nimali Silva",
        bio: "Data scientist and ML enthusiast. Love sharing knowledge!",
        avatar: null,
        role: "Instructor",
      },
      {
        id: "user-3",
        username: "sameera",
        email: "sameera@example.com",
        password: "hashed",
        displayName: "Sameera Fernando",
        bio: "UI/UX designer turned developer. Creating beautiful interfaces.",
        avatar: null,
        role: "Moderator",
      },
      {
        id: "user-4",
        username: "dilshan",
        email: "dilshan@example.com",
        password: "hashed",
        displayName: "Dilshan Jayawardena",
        bio: "Mobile app developer. Building apps for Sri Lankan businesses.",
        avatar: null,
        role: "member",
      },
      {
        id: "user-5",
        username: "ayesha",
        email: "ayesha@example.com",
        password: "hashed",
        displayName: "Ayesha Rahman",
        bio: "English language instructor with 10+ years experience.",
        avatar: null,
        role: "Instructor",
      },
      {
        id: "user-6",
        username: "chaminda",
        email: "chaminda@example.com",
        password: "hashed",
        displayName: "Chaminda Wijesinghe",
        bio: "Backend engineer specializing in Node.js and Python.",
        avatar: null,
        role: "member",
      },
    ];
    users.forEach(u => this.users.set(u.id, u));

    // Seed communities
    const communities: Community[] = [
      {
        id: "community-1",
        name: "Web Development Sri Lanka",
        description: "Learn modern web development with fellow Sri Lankan developers. From HTML basics to advanced React and Node.js.",
        coverImage: null,
        icon: null,
        category: "Technology",
        memberCount: 1247,
        isPublic: true,
        creatorId: "user-1",
      },
      {
        id: "community-2",
        name: "Data Science SL",
        description: "Master data science, machine learning, and AI. Share projects, learn from experts, and grow together.",
        coverImage: null,
        icon: null,
        category: "Technology",
        memberCount: 856,
        isPublic: true,
        creatorId: "user-2",
      },
      {
        id: "community-3",
        name: "English Learning Hub",
        description: "Improve your English speaking and writing skills. Perfect for students preparing for IELTS, TOEFL, or professional communication.",
        coverImage: null,
        icon: null,
        category: "Language",
        memberCount: 2341,
        isPublic: true,
        creatorId: "user-5",
      },
    ];
    communities.forEach(c => this.communities.set(c.id, c));

    // Seed posts
    const posts: Post[] = [
      {
        id: "post-1",
        communityId: "community-1",
        authorId: "user-1",
        title: "Welcome to our Web Development community!",
        content: "Hey everyone! Welcome to Web Development Sri Lanka. This is a space for all of us to learn, share, and grow together. Whether you're just starting your coding journey or you're a seasoned developer, there's something here for everyone.\n\nFeel free to introduce yourself in the comments. Tell us what you're learning and what you hope to achieve!",
        type: "announcement",
        tags: ["welcome", "introduction"],
        likesCount: 45,
        commentsCount: 23,
        createdAt: twoDaysAgo,
      },
      {
        id: "post-2",
        communityId: "community-1",
        authorId: "user-3",
        title: "5 Essential CSS Tips Every Developer Should Know",
        content: "After years of working with CSS, I've compiled my top 5 tips that have made my life so much easier:\n\n1. Use CSS Custom Properties (Variables) for consistent theming\n2. Flexbox for one-dimensional layouts, Grid for two-dimensional\n3. The clamp() function for responsive typography\n4. Prefer rem units over px for better accessibility\n5. Use @layer for better specificity management\n\nWhat are your favorite CSS tips? Share in the comments!",
        type: "resource",
        tags: ["CSS", "tips", "frontend"],
        likesCount: 32,
        commentsCount: 15,
        createdAt: yesterday,
      },
      {
        id: "post-3",
        communityId: "community-2",
        authorId: "user-2",
        title: "Getting Started with Python for Data Science",
        content: "Just published a new resource for beginners! This guide covers:\n\n- Setting up your Python environment\n- Essential libraries: NumPy, Pandas, Matplotlib\n- Your first data analysis project\n- Common pitfalls and how to avoid them\n\nPerfect for anyone looking to transition into data science. Link in the comments!",
        type: "resource",
        tags: ["Python", "data-science", "beginner"],
        likesCount: 67,
        commentsCount: 28,
        createdAt: yesterday,
      },
      {
        id: "post-4",
        communityId: "community-3",
        authorId: "user-5",
        title: "Daily English Practice Challenge",
        content: "Good morning everyone! Here's today's challenge:\n\nWrite 3 sentences using the phrasal verb 'to look forward to'. Remember, this is followed by a noun or gerund (-ing form).\n\nExample: I am looking forward to meeting you next week.\n\nShare your sentences in the comments. I'll provide feedback on each one!",
        type: "post",
        tags: ["practice", "phrasal-verbs", "daily-challenge"],
        likesCount: 89,
        commentsCount: 56,
        createdAt: now,
      },
      {
        id: "post-5",
        communityId: "community-1",
        authorId: "user-4",
        title: "Need help with React useEffect cleanup",
        content: "I'm building a chat app and running into memory leak warnings. Here's my code:\n\n```javascript\nuseEffect(() => {\n  const socket = io(serverUrl);\n  socket.on('message', handleMessage);\n}, []);\n```\n\nHow should I properly clean up the socket connection? Any help would be appreciated!",
        type: "question",
        tags: ["React", "hooks", "help"],
        likesCount: 12,
        commentsCount: 8,
        createdAt: now,
      },
    ];
    posts.forEach(p => this.posts.set(p.id, p));

    // Seed courses - Sri Lankan market-specific courses
    const courses: Course[] = [
      {
        id: "course-1",
        communityId: "community-1",
        creatorId: "user-1",
        title: "Ceylon Tea Certification & Quality Control",
        description: "Become a certified tea professional with comprehensive training in Ceylon tea grading, quality assessment, and export standards. Learn from industry experts and gain recognition from the Sri Lanka Tea Board.",
        thumbnail: null,
        category: "Agriculture & Export",
        modulesCount: 28,
        enrolledCount: 342,
        price: 49900,
        isFree: false,
        priceLKR: 49900,
        priceTier: "premium",
        incomeMin: 300,
        incomeMax: 700,
        industryTag: "tea",
        skillLevel: "intermediate",
        language: "english",
        certificationBody: "Sri Lanka Tea Board",
        jobOpenings: 450,
      },
      {
        id: "course-2",
        communityId: "community-1",
        creatorId: "user-2",
        title: "Gem Identification & Valuation Certification",
        description: "Master the art of gemstone identification, grading, and valuation. This comprehensive certification program covers sapphires, rubies, and other precious stones found in Sri Lanka's rich gem industry.",
        thumbnail: null,
        category: "Gems & Jewelry",
        modulesCount: 36,
        enrolledCount: 187,
        price: 89900,
        isFree: false,
        priceLKR: 89900,
        priceTier: "premium",
        incomeMin: 500,
        incomeMax: 1500,
        industryTag: "gems",
        skillLevel: "advanced",
        language: "english",
        certificationBody: "National Gem and Jewellery Authority",
        jobOpenings: 280,
      },
      {
        id: "course-3",
        communityId: "community-1",
        creatorId: "user-1",
        title: "Full-Stack Web Development Bootcamp",
        description: "Transform your career with comprehensive full-stack development training. Learn React, Node.js, PostgreSQL, and modern deployment practices to land high-paying remote jobs or freelance globally.",
        thumbnail: null,
        category: "IT & Software",
        modulesCount: 48,
        enrolledCount: 1256,
        price: 29900,
        isFree: false,
        priceLKR: 29900,
        priceTier: "mid",
        incomeMin: 500,
        incomeMax: 2000,
        industryTag: "it-software",
        skillLevel: "beginner",
        language: "english",
        certificationBody: "SLASSCOM",
        jobOpenings: 3500,
      },
      {
        id: "course-4",
        communityId: "community-2",
        creatorId: "user-2",
        title: "Python Programming for Freelancers",
        description: "Build a successful freelance career with Python. Learn web scraping, automation, data analysis, and API development - skills in high demand on international freelance platforms.",
        thumbnail: null,
        category: "IT & Software",
        modulesCount: 32,
        enrolledCount: 892,
        price: 19900,
        isFree: false,
        priceLKR: 19900,
        priceTier: "mid",
        incomeMin: 300,
        incomeMax: 1000,
        industryTag: "it-software",
        skillLevel: "beginner",
        language: "english",
        certificationBody: null,
        jobOpenings: 2800,
      },
      {
        id: "course-5",
        communityId: "community-1",
        creatorId: "user-3",
        title: "Freelance Digital Marketing Mastery",
        description: "Master SEO, social media marketing, Google Ads, and content marketing. Build a portfolio and learn to acquire international clients from platforms like Upwork and Fiverr.",
        thumbnail: null,
        category: "Digital Marketing",
        modulesCount: 24,
        enrolledCount: 678,
        price: 24900,
        isFree: false,
        priceLKR: 24900,
        priceTier: "mid",
        incomeMin: 300,
        incomeMax: 800,
        industryTag: "digital-marketing",
        skillLevel: "beginner",
        language: "english",
        certificationBody: null,
        jobOpenings: 1200,
      },
      {
        id: "course-6",
        communityId: "community-1",
        creatorId: "user-4",
        title: "Hotel Management Professional Diploma",
        description: "Prepare for a rewarding career in Sri Lanka's booming tourism industry. Learn hospitality management, guest relations, and operational excellence from industry veterans.",
        thumbnail: null,
        category: "Tourism & Hospitality",
        modulesCount: 40,
        enrolledCount: 445,
        price: 39900,
        isFree: false,
        priceLKR: 39900,
        priceTier: "mid",
        incomeMin: 400,
        incomeMax: 1000,
        industryTag: "tourism",
        skillLevel: "intermediate",
        language: "english",
        certificationBody: "SLTDA",
        jobOpenings: 1800,
      },
      {
        id: "course-7",
        communityId: "community-3",
        creatorId: "user-5",
        title: "O-Level Mathematics Complete Course",
        description: "Free comprehensive O-Level mathematics preparation covering algebra, geometry, statistics, and problem-solving. Perfect for students preparing for local and international examinations.",
        thumbnail: null,
        category: "Academic",
        modulesCount: 56,
        enrolledCount: 4521,
        price: 0,
        isFree: true,
        priceLKR: null,
        priceTier: "free",
        incomeMin: null,
        incomeMax: null,
        industryTag: "education",
        skillLevel: "beginner",
        language: "english",
        certificationBody: null,
        jobOpenings: null,
      },
      {
        id: "course-8",
        communityId: "community-3",
        creatorId: "user-5",
        title: "Professional English for Global Work",
        description: "Free course designed to enhance your business English skills for international remote work opportunities. Master professional communication, email writing, and presentation skills.",
        thumbnail: null,
        category: "Language",
        modulesCount: 20,
        enrolledCount: 3892,
        price: 0,
        isFree: true,
        priceLKR: null,
        priceTier: "free",
        incomeMin: null,
        incomeMax: null,
        industryTag: "language",
        skillLevel: "beginner",
        language: "english",
        certificationBody: null,
        jobOpenings: null,
      },
    ];
    courses.forEach(c => this.courses.set(c.id, c));

    // Seed discussions
    const discussions: Discussion[] = [
      {
        id: "discussion-1",
        communityId: "community-1",
        authorId: "user-1",
        title: "What's the best way to learn JavaScript in 2024?",
        content: "With so many resources available, what would you recommend for someone just starting their JavaScript journey? Should they start with vanilla JS or jump into frameworks?",
        category: "Questions",
        repliesCount: 34,
        lastActivityAt: now,
        createdAt: twoDaysAgo,
        isPinned: true,
      },
      {
        id: "discussion-2",
        communityId: "community-1",
        authorId: "user-3",
        title: "Portfolio showcase thread - Share your work!",
        content: "Let's create a thread where everyone can share their portfolio websites. This is a great opportunity for feedback and inspiration. I'll start - my portfolio is live at...",
        category: "General",
        repliesCount: 45,
        lastActivityAt: yesterday,
        createdAt: twoDaysAgo,
        isPinned: true,
      },
      {
        id: "discussion-3",
        communityId: "community-2",
        authorId: "user-2",
        title: "Free datasets for practice projects",
        content: "I've compiled a list of free datasets that are perfect for practice. Includes everything from Sri Lankan weather data to global economic indicators.",
        category: "Resources",
        repliesCount: 23,
        lastActivityAt: yesterday,
        createdAt: yesterday,
        isPinned: false,
      },
      {
        id: "discussion-4",
        communityId: "community-3",
        authorId: "user-5",
        title: "Weekly Speaking Practice Session",
        content: "Join us every Saturday at 6 PM for a virtual speaking practice session. All levels welcome! We'll practice common IELTS topics and give each other feedback.",
        category: "Announcements",
        repliesCount: 67,
        lastActivityAt: now,
        createdAt: yesterday,
        isPinned: true,
      },
      {
        id: "discussion-5",
        communityId: "community-1",
        authorId: "user-6",
        title: "Need recommendations for Node.js hosting in Sri Lanka",
        content: "I'm looking to deploy my first Node.js application. What hosting options work well for developers in Sri Lanka? Looking for good performance and reasonable pricing.",
        category: "Questions",
        repliesCount: 12,
        lastActivityAt: now,
        createdAt: now,
        isPinned: false,
      },
    ];
    discussions.forEach(d => this.discussions.set(d.id, d));

    // Seed notifications for user-1
    const oneHourAgo = new Date(Date.now() - 3600000).toISOString();
    const threeHoursAgo = new Date(Date.now() - 10800000).toISOString();
    const notifications: Notification[] = [
      {
        id: "notif-1",
        userId: "user-1",
        type: "like",
        message: "Nimali Silva liked your post",
        isRead: false,
        createdAt: oneHourAgo,
        relatedPostId: "post-1",
        relatedCourseId: null,
        relatedUserId: "user-2",
      },
      {
        id: "notif-2",
        userId: "user-1",
        type: "comment",
        message: "Sameera Fernando commented on your post",
        isRead: false,
        createdAt: threeHoursAgo,
        relatedPostId: "post-1",
        relatedCourseId: null,
        relatedUserId: "user-3",
      },
      {
        id: "notif-3",
        userId: "user-1",
        type: "enrollment",
        message: "New course enrollment in Web Dev Fundamentals",
        isRead: true,
        createdAt: yesterday,
        relatedPostId: null,
        relatedCourseId: "course-1",
        relatedUserId: "user-4",
      },
      {
        id: "notif-4",
        userId: "user-1",
        type: "follow",
        message: "Dilshan Jayawardena started following you",
        isRead: false,
        createdAt: now,
        relatedPostId: null,
        relatedCourseId: null,
        relatedUserId: "user-4",
      },
      {
        id: "notif-5",
        userId: "user-1",
        type: "mention",
        message: "Ayesha Rahman mentioned you in a discussion",
        isRead: true,
        createdAt: twoDaysAgo,
        relatedPostId: null,
        relatedCourseId: null,
        relatedUserId: "user-5",
      },
    ];
    notifications.forEach(n => this.notifications.set(n.id, n));

    // Seed industry groups
    const industryGroupsData: IndustryGroup[] = [
      {
        id: "tea-exporters",
        slug: "tea-exporters",
        name: "Tea Exporters Network",
        description: "Connect with Ceylon tea exporters, share market insights, discuss quality standards, and find international buyers. Exclusive network for Sri Lanka Tea Board registered exporters.",
        icon: "Leaf",
        memberCount: 1247,
        isVerified: true,
        category: "agriculture",
        requirements: "Sri Lanka Tea Board registration, Active export license",
        recentActivity: "China market update: Demand up 15%",
      },
      {
        id: "gem-traders",
        slug: "gem-traders",
        name: "Gem Traders Forum",
        description: "Sri Lanka's premier network for gem and jewellery professionals. Share cutting techniques, discuss pricing, and connect with international buyers.",
        icon: "Gem",
        memberCount: 892,
        isVerified: true,
        category: "mining",
        requirements: "Gem & Jewellery Authority license",
        recentActivity: "New sapphire grading standards discussion",
      },
      {
        id: "freelance-devs",
        slug: "freelance-devs",
        name: "Freelance Developers LK",
        description: "Community for Sri Lankan developers earning in USD through freelance work. Share opportunities, discuss rates, and learn from experienced freelancers.",
        icon: "Code",
        memberCount: 2341,
        isVerified: false,
        category: "technology",
        requirements: null,
        recentActivity: "Best practices for Upwork proposals",
      },
      {
        id: "tourism-pros",
        slug: "tourism-pros",
        name: "Tourism Professionals",
        description: "Network for tour guides, hotel managers, and tourism business owners. Share travel trends, discuss regulations, and promote Sri Lankan tourism.",
        icon: "Plane",
        memberCount: 1089,
        isVerified: true,
        category: "services",
        requirements: "SLTDA registration or tourism business license",
        recentActivity: "Post-pandemic recovery strategies",
      },
      {
        id: "digital-marketers",
        slug: "digital-marketers",
        name: "Digital Marketers",
        description: "Sri Lankan digital marketing professionals sharing strategies, tools, and opportunities. From SEO to social media marketing.",
        icon: "Megaphone",
        memberCount: 756,
        isVerified: false,
        category: "technology",
        requirements: null,
        recentActivity: "Facebook ads algorithm changes 2024",
      },
      {
        id: "academic-learners",
        slug: "academic-learners",
        name: "Academic Learners",
        description: "Students and educators sharing study resources, exam tips, and academic opportunities in Sri Lanka and abroad.",
        icon: "GraduationCap",
        memberCount: 3412,
        isVerified: false,
        category: "education",
        requirements: null,
        recentActivity: "A/L exam preparation resources",
      },
      {
        id: "coconut-exporters",
        slug: "coconut-exporters",
        name: "Coconut & Spice Exporters",
        description: "Network for coconut products and spice exporters. Discuss organic certifications, international markets, and sustainable practices.",
        icon: "TreePalm",
        memberCount: 543,
        isVerified: true,
        category: "agriculture",
        requirements: "Export Development Board registration",
        recentActivity: "New organic certification requirements",
      },
      {
        id: "textile-apparel",
        slug: "textile-apparel",
        name: "Textile & Apparel Manufacturers",
        description: "Sri Lanka's garment and textile industry network. Share manufacturing best practices, find suppliers, and discuss export opportunities.",
        icon: "Shirt",
        memberCount: 1876,
        isVerified: true,
        category: "manufacturing",
        requirements: "BOI registration or manufacturing license",
        recentActivity: "Sustainable fashion trends 2024",
      },
      {
        id: "fisheries-seafood",
        slug: "fisheries-seafood",
        name: "Fisheries & Seafood Professionals",
        description: "Connect with fisheries operators, seafood exporters, and aquaculture professionals in Sri Lanka.",
        icon: "Fish",
        memberCount: 412,
        isVerified: true,
        category: "agriculture",
        requirements: "Fisheries Ministry registration",
        recentActivity: "EU export regulations update",
      },
      {
        id: "construction-engineering",
        slug: "construction-engineering",
        name: "Construction & Engineering",
        description: "Network for contractors, engineers, and construction professionals. Discuss projects, regulations, and industry trends.",
        icon: "HardHat",
        memberCount: 987,
        isVerified: true,
        category: "construction",
        requirements: "ICTAD registration or professional license",
        recentActivity: "New building codes implementation",
      },
    ];
    industryGroupsData.forEach(g => this.industryGroups.set(g.id, g));

    // Seed group memberships for user-1
    const groupMembershipsData: GroupMembership[] = [
      { id: "gm-1", userId: "user-1", groupId: "freelance-devs", joinedAt: now, status: "active" },
      { id: "gm-2", userId: "user-1", groupId: "digital-marketers", joinedAt: now, status: "active" },
    ];
    groupMembershipsData.forEach(gm => this.groupMemberships.set(gm.id, gm));

    // Seed conversations and messages
    const conversationsData: Conversation[] = [
      { id: "conv-1", createdAt: yesterday },
    ];
    conversationsData.forEach(c => this.conversations.set(c.id, c));

    const participantsData: ConversationParticipant[] = [
      { id: "cp-1", conversationId: "conv-1", userId: "user-1" },
      { id: "cp-2", conversationId: "conv-1", userId: "user-2" },
    ];
    participantsData.forEach(p => this.conversationParticipants.set(p.id, p));

    const messagesData: Message[] = [
      { id: "msg-1", conversationId: "conv-1", senderId: "user-2", body: "Hi Kasun! I saw your post about React hooks. Great tips!", createdAt: yesterday },
      { id: "msg-2", conversationId: "conv-1", senderId: "user-1", body: "Thanks Nimali! Glad you found it helpful. Let me know if you have any questions.", createdAt: yesterday },
      { id: "msg-3", conversationId: "conv-1", senderId: "user-2", body: "Actually, I'm working on a data visualization project. Would love your input on the best charting libraries.", createdAt: now },
    ];
    messagesData.forEach(m => this.messages.set(m.id, m));
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  // Communities
  async getCommunity(id: string): Promise<Community | undefined> {
    return this.communities.get(id);
  }

  async getAllCommunities(): Promise<Community[]> {
    return Array.from(this.communities.values());
  }

  async createCommunity(insertCommunity: InsertCommunity): Promise<Community> {
    const id = randomUUID();
    const community: Community = { ...insertCommunity, id, memberCount: 1 };
    this.communities.set(id, community);
    return community;
  }

  // Posts
  async getPost(id: string): Promise<Post | undefined> {
    return this.posts.get(id);
  }

  async getPostsByCommunity(communityId: string): Promise<Post[]> {
    return Array.from(this.posts.values())
      .filter(p => p.communityId === communityId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getAllPosts(): Promise<Post[]> {
    return Array.from(this.posts.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createPost(insertPost: InsertPost): Promise<Post> {
    const id = randomUUID();
    const post: Post = { ...insertPost, id, likesCount: 0, commentsCount: 0 };
    this.posts.set(id, post);
    return post;
  }

  async updatePostLikes(id: string, increment: number): Promise<Post | undefined> {
    const post = this.posts.get(id);
    if (!post) return undefined;
    post.likesCount = (post.likesCount || 0) + increment;
    return post;
  }

  async updatePostComments(id: string, increment: number): Promise<Post | undefined> {
    const post = this.posts.get(id);
    if (!post) return undefined;
    post.commentsCount = (post.commentsCount || 0) + increment;
    return post;
  }

  // Courses
  async getCourse(id: string): Promise<Course | undefined> {
    return this.courses.get(id);
  }

  async getCoursesByCommunity(communityId: string): Promise<Course[]> {
    return Array.from(this.courses.values()).filter(c => c.communityId === communityId);
  }

  async getAllCourses(): Promise<Course[]> {
    return Array.from(this.courses.values());
  }

  async createCourse(insertCourse: InsertCourse): Promise<Course> {
    const id = randomUUID();
    const course: Course = { ...insertCourse, id, modulesCount: 0, enrolledCount: 0 };
    this.courses.set(id, course);
    return course;
  }

  // Course Modules
  async getCourseModules(courseId: string): Promise<CourseModule[]> {
    return Array.from(this.courseModules.values())
      .filter(m => m.courseId === courseId)
      .sort((a, b) => a.order - b.order);
  }

  async createCourseModule(insertModule: InsertCourseModule): Promise<CourseModule> {
    const id = randomUUID();
    const module: CourseModule = { ...insertModule, id };
    this.courseModules.set(id, module);
    return module;
  }

  // Discussions
  async getDiscussion(id: string): Promise<Discussion | undefined> {
    return this.discussions.get(id);
  }

  async getDiscussionsByCommunity(communityId: string): Promise<Discussion[]> {
    return Array.from(this.discussions.values())
      .filter(d => d.communityId === communityId)
      .sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime();
      });
  }

  async getAllDiscussions(): Promise<Discussion[]> {
    return Array.from(this.discussions.values())
      .sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime();
      });
  }

  async createDiscussion(insertDiscussion: InsertDiscussion): Promise<Discussion> {
    const id = randomUUID();
    const discussion: Discussion = { ...insertDiscussion, id, repliesCount: 0 };
    this.discussions.set(id, discussion);
    return discussion;
  }

  // Comments
  async getCommentsByParent(parentId: string, parentType: string): Promise<Comment[]> {
    return Array.from(this.comments.values())
      .filter(c => c.parentId === parentId && c.parentType === parentType)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async createComment(insertComment: InsertComment): Promise<Comment> {
    const id = randomUUID();
    const comment: Comment = { ...insertComment, id, likesCount: 0 };
    this.comments.set(id, comment);
    return comment;
  }

  // Memberships
  async getMembership(userId: string, communityId: string): Promise<Membership | undefined> {
    return Array.from(this.memberships.values()).find(
      m => m.userId === userId && m.communityId === communityId
    );
  }

  async getUserMemberships(userId: string): Promise<Membership[]> {
    return Array.from(this.memberships.values()).filter(m => m.userId === userId);
  }

  async getCommunityMembers(communityId: string): Promise<Membership[]> {
    return Array.from(this.memberships.values()).filter(m => m.communityId === communityId);
  }

  async createMembership(insertMembership: InsertMembership): Promise<Membership> {
    const id = randomUUID();
    const membership: Membership = { ...insertMembership, id };
    this.memberships.set(id, membership);
    return membership;
  }

  // Likes
  async getLike(userId: string, targetId: string): Promise<Like | undefined> {
    return Array.from(this.likes.values()).find(
      l => l.userId === userId && l.targetId === targetId
    );
  }

  async createLike(insertLike: InsertLike): Promise<Like> {
    const id = randomUUID();
    const like: Like = { ...insertLike, id };
    this.likes.set(id, like);
    return like;
  }

  async deleteLike(userId: string, targetId: string): Promise<boolean> {
    const like = Array.from(this.likes.entries()).find(
      ([_, l]) => l.userId === userId && l.targetId === targetId
    );
    if (like) {
      this.likes.delete(like[0]);
      return true;
    }
    return false;
  }

  // Enrollments
  async getEnrollment(userId: string, courseId: string): Promise<Enrollment | undefined> {
    return Array.from(this.enrollments.values()).find(
      e => e.userId === userId && e.courseId === courseId
    );
  }

  async getUserEnrollments(userId: string): Promise<Enrollment[]> {
    return Array.from(this.enrollments.values()).filter(e => e.userId === userId);
  }

  async createEnrollment(insertEnrollment: InsertEnrollment): Promise<Enrollment> {
    const id = randomUUID();
    const enrollment: Enrollment = { ...insertEnrollment, id };
    this.enrollments.set(id, enrollment);
    return enrollment;
  }

  async deleteEnrollment(userId: string, courseId: string): Promise<boolean> {
    const enrollment = Array.from(this.enrollments.entries()).find(
      ([_, e]) => e.userId === userId && e.courseId === courseId
    );
    if (enrollment) {
      this.enrollments.delete(enrollment[0]);
      return true;
    }
    return false;
  }

  async updateCourseEnrolledCount(courseId: string, increment: number): Promise<Course | undefined> {
    const course = this.courses.get(courseId);
    if (!course) return undefined;
    course.enrolledCount = (course.enrolledCount || 0) + increment;
    return course;
  }

  // Bookmarks
  async getBookmark(userId: string, postId: string): Promise<Bookmark | undefined> {
    return Array.from(this.bookmarks.values()).find(
      b => b.userId === userId && b.postId === postId
    );
  }

  async getUserBookmarks(userId: string): Promise<Bookmark[]> {
    return Array.from(this.bookmarks.values()).filter(b => b.userId === userId);
  }

  async createBookmark(insertBookmark: InsertBookmark): Promise<Bookmark> {
    const id = randomUUID();
    const bookmark: Bookmark = { ...insertBookmark, id };
    this.bookmarks.set(id, bookmark);
    return bookmark;
  }

  async deleteBookmark(userId: string, postId: string): Promise<boolean> {
    const bookmark = Array.from(this.bookmarks.entries()).find(
      ([_, b]) => b.userId === userId && b.postId === postId
    );
    if (bookmark) {
      this.bookmarks.delete(bookmark[0]);
      return true;
    }
    return false;
  }

  // Notifications
  async getNotifications(userId: string): Promise<Notification[]> {
    return Array.from(this.notifications.values())
      .filter(n => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async markAsRead(id: string): Promise<Notification | undefined> {
    const notification = this.notifications.get(id);
    if (!notification) return undefined;
    notification.isRead = true;
    return notification;
  }

  async markAllAsRead(userId: string): Promise<void> {
    for (const notification of this.notifications.values()) {
      if (notification.userId === userId) {
        notification.isRead = true;
      }
    }
  }

  // Connections (follow system)
  async getConnection(followerId: string, followingId: string): Promise<Connection | undefined> {
    return Array.from(this.connections.values()).find(
      c => c.followerId === followerId && c.followingId === followingId
    );
  }

  async createConnection(insertConnection: InsertConnection): Promise<Connection> {
    const id = randomUUID();
    const connection: Connection = { ...insertConnection, id };
    this.connections.set(id, connection);
    return connection;
  }

  async deleteConnection(followerId: string, followingId: string): Promise<boolean> {
    const connection = Array.from(this.connections.entries()).find(
      ([_, c]) => c.followerId === followerId && c.followingId === followingId
    );
    if (connection) {
      this.connections.delete(connection[0]);
      return true;
    }
    return false;
  }

  async getFollowers(userId: string): Promise<Connection[]> {
    return Array.from(this.connections.values()).filter(c => c.followingId === userId);
  }

  async getFollowing(userId: string): Promise<Connection[]> {
    return Array.from(this.connections.values()).filter(c => c.followerId === userId);
  }

  async getFollowersCount(userId: string): Promise<number> {
    return Array.from(this.connections.values()).filter(c => c.followingId === userId).length;
  }

  async getFollowingCount(userId: string): Promise<number> {
    return Array.from(this.connections.values()).filter(c => c.followerId === userId).length;
  }

  // Stats
  async getStats(): Promise<{
    totalMembers: number;
    totalCourses: number;
    totalPosts: number;
    activeToday: number;
  }> {
    return {
      totalMembers: this.users.size,
      totalCourses: this.courses.size,
      totalPosts: this.posts.size,
      activeToday: Math.floor(this.users.size * 0.6),
    };
  }

  // Industry Groups
  async getIndustryGroups(): Promise<IndustryGroup[]> {
    return Array.from(this.industryGroups.values());
  }

  async getIndustryGroupBySlug(slug: string): Promise<IndustryGroup | undefined> {
    return Array.from(this.industryGroups.values()).find(g => g.slug === slug);
  }

  async getGroupMemberships(userId: string): Promise<GroupMembership[]> {
    return Array.from(this.groupMemberships.values()).filter(gm => gm.userId === userId);
  }

  async joinGroup(userId: string, groupId: string): Promise<GroupMembership> {
    const id = randomUUID();
    const group = this.industryGroups.get(groupId);
    const status = group?.isVerified ? "pending" : "active";
    const membership: GroupMembership = {
      id,
      userId,
      groupId,
      joinedAt: new Date().toISOString(),
      status,
    };
    this.groupMemberships.set(id, membership);
    
    if (group && status === "active") {
      group.memberCount = (group.memberCount || 0) + 1;
    }
    
    return membership;
  }

  async leaveGroup(userId: string, groupId: string): Promise<void> {
    const membership = Array.from(this.groupMemberships.entries()).find(
      ([_, gm]) => gm.userId === userId && gm.groupId === groupId
    );
    if (membership) {
      this.groupMemberships.delete(membership[0]);
      const group = this.industryGroups.get(groupId);
      if (group && membership[1].status === "active") {
        group.memberCount = Math.max(0, (group.memberCount || 0) - 1);
      }
    }
  }

  async isUserInGroup(userId: string, groupId: string): Promise<boolean> {
    return Array.from(this.groupMemberships.values()).some(
      gm => gm.userId === userId && gm.groupId === groupId
    );
  }

  async getGroupPosts(groupId: string): Promise<(Post & { author: User })[]> {
    const posts = Array.from(this.posts.values())
      .filter(p => p.communityId === groupId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
    return posts.map(post => {
      const author = this.users.get(post.authorId);
      return {
        ...post,
        author: author!,
      };
    }).filter(p => p.author);
  }

  // Messaging
  async getConversationsByUser(userId: string): Promise<Conversation[]> {
    const userParticipations = Array.from(this.conversationParticipants.values())
      .filter(cp => cp.userId === userId);
    
    const conversationIds = userParticipations.map(cp => cp.conversationId);
    
    return Array.from(this.conversations.values())
      .filter(c => conversationIds.includes(c.id))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getOrCreateConversation(userId1: string, userId2: string): Promise<Conversation> {
    // Find existing conversation between these two users
    const user1Conversations = Array.from(this.conversationParticipants.values())
      .filter(cp => cp.userId === userId1)
      .map(cp => cp.conversationId);
    
    const user2Conversations = Array.from(this.conversationParticipants.values())
      .filter(cp => cp.userId === userId2)
      .map(cp => cp.conversationId);
    
    const sharedConversationId = user1Conversations.find(id => user2Conversations.includes(id));
    
    if (sharedConversationId) {
      return this.conversations.get(sharedConversationId)!;
    }
    
    // Create new conversation
    const conversationId = randomUUID();
    const conversation: Conversation = {
      id: conversationId,
      createdAt: new Date().toISOString(),
    };
    this.conversations.set(conversationId, conversation);
    
    // Add participants
    const participant1: ConversationParticipant = {
      id: randomUUID(),
      conversationId,
      userId: userId1,
    };
    const participant2: ConversationParticipant = {
      id: randomUUID(),
      conversationId,
      userId: userId2,
    };
    this.conversationParticipants.set(participant1.id, participant1);
    this.conversationParticipants.set(participant2.id, participant2);
    
    return conversation;
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(m => m.conversationId === conversationId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async sendMessage(conversationId: string, senderId: string, body: string): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      id,
      conversationId,
      senderId,
      body,
      createdAt: new Date().toISOString(),
    };
    this.messages.set(id, message);
    
    // Update conversation's createdAt to help with sorting
    const conversation = this.conversations.get(conversationId);
    if (conversation) {
      conversation.createdAt = message.createdAt;
    }
    
    return message;
  }

  async getConversationParticipants(conversationId: string): Promise<ConversationParticipant[]> {
    return Array.from(this.conversationParticipants.values())
      .filter(cp => cp.conversationId === conversationId);
  }

  async getConversation(id: string): Promise<Conversation | undefined> {
    return this.conversations.get(id);
  }
}

export const storage = new MemStorage();
