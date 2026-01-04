import { 
  type User, type UpsertUser,
  type Community, type InsertCommunity,
  type Post, type InsertPost,
  type Classroom, type InsertClassroom,
  type Class, type InsertClass,
  type ClassModule, type InsertClassModule,
  type Lesson, type InsertLesson,
  type ClassAccessRequest, type InsertClassAccessRequest,
  type Discussion, type InsertDiscussion,
  type Comment, type InsertComment,
  type Membership, type InsertMembership,
  type Like, type InsertLike,
  type Enrollment, type InsertEnrollment,
  type Bookmark, type InsertBookmark,
  type Notification, type InsertNotification,
  type Connection, type InsertConnection,
  type ConnectionRequest, type InsertConnectionRequest,
  type Conversation, type InsertConversation,
  type ConversationParticipant, type InsertConversationParticipant,
  type Message, type InsertMessage,
  type CommunityEvent, type InsertCommunityEvent,
  type PostCategory, type InsertPostCategory,
  type MemberLevel, type InsertMemberLevel,
  type MemberPoints, type InsertMemberPoints,
  type ActivityLog, type InsertActivityLog,
  type ChecklistItem, type InsertChecklistItem,
  type ChecklistProgress, type InsertChecklistProgress,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: UpsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  
  // Communities
  getCommunity(id: string): Promise<Community | undefined>;
  getAllCommunities(): Promise<Community[]>;
  createCommunity(community: InsertCommunity): Promise<Community>;
  getCommunityCategoryStats(): Promise<{ category: string; count: number }[]>;
  
  // Posts
  getPost(id: string): Promise<Post | undefined>;
  getPostsByCommunity(communityId: string): Promise<Post[]>;
  getAllPosts(): Promise<Post[]>;
  createPost(post: InsertPost): Promise<Post>;
  updatePostLikes(id: string, increment: number): Promise<Post | undefined>;
  updatePostComments(id: string, increment: number): Promise<Post | undefined>;
  
  // Classrooms
  getClassroom(id: string): Promise<Classroom | undefined>;
  getClassroomsByCommunity(communityId: string): Promise<Classroom[]>;
  createClassroom(classroom: InsertClassroom): Promise<Classroom>;
  updateClassroom(id: string, updates: Partial<InsertClassroom>): Promise<Classroom | undefined>;
  deleteClassroom(id: string): Promise<boolean>;
  
  // Courses (Classes)
  getClass(id: string): Promise<Class | undefined>;
  getClassesByClassroom(classroomId: string): Promise<Class[]>;
  getClassesByCommunity(communityId: string): Promise<Class[]>;
  getAllClasses(): Promise<Class[]>;
  createClass(classData: InsertClass): Promise<Class>;
  updateClass(id: string, updates: Partial<InsertClass>): Promise<Class | undefined>;
  deleteClass(id: string): Promise<boolean>;
  getClassCategoryStats(): Promise<{ category: string; count: number }[]>;
  
  // Course Modules
  getClassModules(classId: string): Promise<ClassModule[]>;
  getClassModule(id: string): Promise<ClassModule | undefined>;
  createClassModule(module: InsertClassModule): Promise<ClassModule>;
  updateClassModule(id: string, updates: Partial<InsertClassModule>): Promise<ClassModule | undefined>;
  deleteClassModule(id: string): Promise<boolean>;
  
  // Lessons
  getLessons(moduleId: string): Promise<Lesson[]>;
  getLesson(id: string): Promise<Lesson | undefined>;
  getLessonsByCourse(courseId: string): Promise<Lesson[]>;
  createLesson(lesson: InsertLesson): Promise<Lesson>;
  updateLesson(id: string, updates: Partial<InsertLesson>): Promise<Lesson | undefined>;
  deleteLesson(id: string): Promise<boolean>;
  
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
  getAllMemberships(): Promise<Membership[]>;
  createMembership(membership: InsertMembership): Promise<Membership>;
  deleteMembership(userId: string, communityId: string): Promise<boolean>;
  
  // Likes
  getLike(userId: string, targetId: string): Promise<Like | undefined>;
  createLike(like: InsertLike): Promise<Like>;
  deleteLike(userId: string, targetId: string): Promise<boolean>;
  
  // Enrollments
  getEnrollment(userId: string, classId: string): Promise<Enrollment | undefined>;
  getUserEnrollments(userId: string): Promise<Enrollment[]>;
  createEnrollment(enrollment: InsertEnrollment): Promise<Enrollment>;
  deleteEnrollment(userId: string, classId: string): Promise<boolean>;
  updateClassEnrolledCount(classId: string, increment: number): Promise<Class | undefined>;
  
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
  
  // Connection Requests (for private accounts)
  getConnectionRequest(fromUserId: string, toUserId: string): Promise<ConnectionRequest | undefined>;
  createConnectionRequest(request: InsertConnectionRequest): Promise<ConnectionRequest>;
  updateConnectionRequestStatus(id: string, status: string): Promise<ConnectionRequest | undefined>;
  getPendingConnectionRequests(userId: string): Promise<ConnectionRequest[]>;
  getSentConnectionRequests(userId: string): Promise<ConnectionRequest[]>;
  deleteConnectionRequest(id: string): Promise<boolean>;
  
  // Stats
  getStats(): Promise<{
    totalMembers: number;
    totalClasses: number;
    totalPosts: number;
    activeToday: number;
  }>;
  
  // Messaging
  getConversationsByUser(userId: string): Promise<Conversation[]>;
  getOrCreateConversation(userId1: string, userId2: string): Promise<Conversation>;
  getMessages(conversationId: string): Promise<Message[]>;
  sendMessage(conversationId: string, senderId: string, body: string): Promise<Message>;
  getConversationParticipants(conversationId: string): Promise<ConversationParticipant[]>;
  getConversation(id: string): Promise<Conversation | undefined>;
  
  // Community Events
  getCommunityEvents(communityId: string): Promise<CommunityEvent[]>;
  createCommunityEvent(event: InsertCommunityEvent): Promise<CommunityEvent>;
  
  // Post Categories
  getPostCategories(communityId: string): Promise<PostCategory[]>;
  
  // Member Levels
  getMemberLevels(communityId: string): Promise<MemberLevel[]>;
  createMemberLevel(level: InsertMemberLevel): Promise<MemberLevel>;
  updateMemberLevel(id: string, updates: Partial<InsertMemberLevel>): Promise<MemberLevel | undefined>;
  deleteMemberLevel(id: string): Promise<boolean>;
  replaceCommunityLevels(communityId: string, levels: InsertMemberLevel[]): Promise<MemberLevel[]>;
  
  // Member Points & Leaderboard
  getMemberPoints(userId: string, communityId: string): Promise<MemberPoints | undefined>;
  updateMemberPoints(userId: string, communityId: string, points: number): Promise<MemberPoints>;
  getLeaderboard(communityId: string, period: '7-day' | '30-day' | 'all-time'): Promise<MemberPoints[]>;
  
  // Activity Logs
  getActivityLogs(userId: string, communityId: string): Promise<ActivityLog[]>;
  logActivity(log: InsertActivityLog): Promise<ActivityLog>;
  
  // Checklist
  getChecklistItems(communityId: string): Promise<ChecklistItem[]>;
  createChecklistItem(item: InsertChecklistItem): Promise<ChecklistItem>;
  getUserChecklistProgress(userId: string, communityId: string): Promise<ChecklistProgress[]>;
  createChecklistProgress(progress: InsertChecklistProgress): Promise<ChecklistProgress>;
  
  // Class Access Requests
  getClassAccessRequest(userId: string, classId: string): Promise<ClassAccessRequest | undefined>;
  getClassAccessRequests(classId: string): Promise<ClassAccessRequest[]>;
  getPendingClassAccessRequests(classId: string): Promise<ClassAccessRequest[]>;
  getUserClassAccessRequests(userId: string): Promise<ClassAccessRequest[]>;
  createClassAccessRequest(request: InsertClassAccessRequest): Promise<ClassAccessRequest>;
  updateClassAccessRequestStatus(id: string, status: string, reviewedBy: string): Promise<ClassAccessRequest | undefined>;
  hasClassAccess(userId: string, classId: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private communities: Map<string, Community>;
  private posts: Map<string, Post>;
  private classrooms: Map<string, Classroom>;
  private classes: Map<string, Class>;
  private classModules: Map<string, ClassModule>;
  private lessonsMap: Map<string, Lesson>;
  private discussions: Map<string, Discussion>;
  private comments: Map<string, Comment>;
  private memberships: Map<string, Membership>;
  private likes: Map<string, Like>;
  private enrollments: Map<string, Enrollment>;
  private bookmarks: Map<string, Bookmark>;
  private notifications: Map<string, Notification>;
  private connections: Map<string, Connection>;
  private connectionRequests: Map<string, ConnectionRequest>;
  private conversations: Map<string, Conversation>;
  private conversationParticipants: Map<string, ConversationParticipant>;
  private messages: Map<string, Message>;
  private communityEvents: Map<string, CommunityEvent>;
  private postCategories: Map<string, PostCategory>;
  private memberLevels: Map<string, MemberLevel>;
  private memberPointsMap: Map<string, MemberPoints>;
  private activityLogs: Map<string, ActivityLog>;
  private checklistItems: Map<string, ChecklistItem>;
  private checklistProgressMap: Map<string, ChecklistProgress>;
  private classAccessRequests: Map<string, ClassAccessRequest>;

  constructor() {
    this.users = new Map();
    this.communities = new Map();
    this.posts = new Map();
    this.classrooms = new Map();
    this.classes = new Map();
    this.classModules = new Map();
    this.lessonsMap = new Map();
    this.discussions = new Map();
    this.comments = new Map();
    this.memberships = new Map();
    this.likes = new Map();
    this.enrollments = new Map();
    this.bookmarks = new Map();
    this.notifications = new Map();
    this.connections = new Map();
    this.connectionRequests = new Map();
    this.conversations = new Map();
    this.conversationParticipants = new Map();
    this.messages = new Map();
    this.communityEvents = new Map();
    this.postCategories = new Map();
    this.memberLevels = new Map();
    this.memberPointsMap = new Map();
    this.activityLogs = new Map();
    this.checklistItems = new Map();
    this.checklistProgressMap = new Map();
    this.classAccessRequests = new Map();
    
    this.seedData();
  }

  private seedData() {
    const now = new Date().toISOString();
    const yesterday = new Date(Date.now() - 86400000).toISOString();
    const twoDaysAgo = new Date(Date.now() - 172800000).toISOString();

    // Seed users (now using new User schema with auth support)
    const users: User[] = [
      {
        id: "user-1",
        email: "kasun@example.com",
        firstName: "Kasun",
        lastName: "Perera",
        profileImageUrl: null,
        username: "kasunp",
        displayName: "Kasun Perera",
        bio: "Full-stack developer & educator. Passionate about teaching web development.",
        role: "admin",
        tagPreference: "friends",
        isPrivate: false,
        location: "Colombo, Sri Lanka",
        websiteUrl: null,
        instagramUrl: null,
        accountType: "individual",
        organizationId: null,
        organizationRole: null,
        emailVerified: true,
        createdAt: new Date("2024-08-15"),
        updatedAt: new Date("2024-08-15"),
      },
      {
        id: "user-2",
        email: "nimali@example.com",
        firstName: "Nimali",
        lastName: "Silva",
        profileImageUrl: null,
        username: "nimali",
        displayName: "Nimali Silva",
        bio: "Data scientist and ML enthusiast. Love sharing knowledge!",
        role: "admin",
        tagPreference: "anyone",
        isPrivate: true,
        location: "Kandy, Sri Lanka",
        websiteUrl: "https://nimali.dev",
        instagramUrl: null,
        accountType: "individual",
        organizationId: null,
        organizationRole: null,
        emailVerified: true,
        createdAt: new Date("2024-09-03"),
        updatedAt: new Date("2024-09-03"),
      },
      {
        id: "user-3",
        email: "sameera@example.com",
        firstName: "Sameera",
        lastName: "Fernando",
        profileImageUrl: null,
        username: "sameera",
        displayName: "Sameera Fernando",
        bio: "UI/UX designer turned developer. Creating beautiful interfaces.",
        role: "member",
        tagPreference: "friends",
        isPrivate: false,
        location: "Galle, Sri Lanka",
        websiteUrl: null,
        instagramUrl: "@sameera_designs",
        accountType: "individual",
        organizationId: null,
        organizationRole: null,
        emailVerified: true,
        createdAt: new Date("2024-10-21"),
        updatedAt: new Date("2024-10-21"),
      },
      {
        id: "user-4",
        email: "dilshan@example.com",
        firstName: "Dilshan",
        lastName: "Jayawardena",
        profileImageUrl: null,
        username: "dilshan",
        displayName: "Dilshan Jayawardena",
        bio: "Mobile app developer. Building apps for Sri Lankan businesses.",
        role: "member",
        tagPreference: "admin_only",
        isPrivate: true,
        location: "Negombo, Sri Lanka",
        websiteUrl: null,
        instagramUrl: null,
        accountType: "individual",
        organizationId: null,
        organizationRole: null,
        emailVerified: true,
        createdAt: new Date("2024-11-08"),
        updatedAt: new Date("2024-11-08"),
      },
      {
        id: "user-5",
        email: "ayesha@example.com",
        firstName: "Ayesha",
        lastName: "Rahman",
        profileImageUrl: null,
        username: "ayesha",
        displayName: "Ayesha Rahman",
        bio: "English language instructor with 10+ years experience.",
        role: "member",
        tagPreference: "friends",
        isPrivate: false,
        location: "Jaffna, Sri Lanka",
        websiteUrl: null,
        instagramUrl: "@ayesha_teaches",
        accountType: "individual",
        organizationId: null,
        organizationRole: null,
        emailVerified: true,
        createdAt: new Date("2024-12-01"),
        updatedAt: new Date("2024-12-01"),
      },
      {
        id: "user-6",
        email: "chaminda@example.com",
        firstName: "Chaminda",
        lastName: "Wijesinghe",
        profileImageUrl: null,
        username: "chaminda",
        displayName: "Chaminda Wijesinghe",
        bio: "Backend engineer specializing in Node.js and Python.",
        role: "member",
        tagPreference: "anyone",
        isPrivate: false,
        location: "Colombo, Sri Lanka",
        websiteUrl: "https://chaminda.io",
        instagramUrl: null,
        accountType: "individual",
        organizationId: null,
        organizationRole: null,
        emailVerified: true,
        createdAt: new Date("2024-12-10"),
        updatedAt: new Date("2024-12-10"),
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
        category: "Tech",
        language: "English",
        memberCount: 1247,
        isPublic: true,
        creatorId: "user-1",
        aboutVideo: null,
        monthlyPrice: null,
        yearlyPrice: null,
        accessType: "free",
        websiteUrl: null,
        adminCount: 1,
        onlineCount: 0,
        rank: 1,
        guidelines: null,
        setupComplete: true,
      },
      {
        id: "community-2",
        name: "Data Science SL",
        description: "Master data science, machine learning, and AI. Share projects, learn from experts, and grow together.",
        coverImage: null,
        icon: null,
        category: "Tech",
        language: "English",
        memberCount: 856,
        isPublic: true,
        creatorId: "user-2",
        aboutVideo: null,
        monthlyPrice: null,
        yearlyPrice: null,
        accessType: "free",
        websiteUrl: null,
        adminCount: 1,
        onlineCount: 0,
        rank: 2,
        guidelines: null,
        setupComplete: true,
      },
      {
        id: "community-3",
        name: "English Learning Hub",
        description: "Improve your English speaking and writing skills. Perfect for students preparing for IELTS, TOEFL, or professional communication.",
        coverImage: null,
        icon: null,
        category: "Self-improvement",
        language: "English",
        memberCount: 2341,
        isPublic: true,
        creatorId: "user-5",
        aboutVideo: null,
        monthlyPrice: null,
        yearlyPrice: null,
        accessType: "invite_only",
        websiteUrl: null,
        adminCount: 1,
        onlineCount: 0,
        rank: 3,
        guidelines: null,
        setupComplete: true,
      },
      {
        id: "community-4",
        name: "Sinhala Photography",
        description: "Share your photography skills and learn from fellow Sri Lankan photographers. Landscapes, portraits, street photography and more.",
        coverImage: null,
        icon: null,
        category: "Hobbies",
        language: "Sinhala",
        memberCount: 523,
        isPublic: true,
        creatorId: "user-3",
        aboutVideo: null,
        monthlyPrice: 2500,
        yearlyPrice: 25000,
        accessType: "paid",
        websiteUrl: null,
        adminCount: 1,
        onlineCount: 0,
        rank: 4,
        guidelines: null,
        setupComplete: true,
      },
      {
        id: "community-5",
        name: "Music Production SL",
        description: "Learn music production, mixing, and mastering. Connect with musicians and producers across Sri Lanka.",
        coverImage: null,
        icon: null,
        category: "Music",
        language: "English",
        memberCount: 892,
        isPublic: true,
        creatorId: "user-4",
        aboutVideo: null,
        monthlyPrice: null,
        yearlyPrice: null,
        accessType: "free",
        websiteUrl: null,
        adminCount: 1,
        onlineCount: 0,
        rank: 5,
        guidelines: null,
        setupComplete: true,
      },
      {
        id: "community-6",
        name: "Finance & Investing SL",
        description: "Learn about personal finance, investing, and building wealth in the Sri Lankan context.",
        coverImage: null,
        icon: null,
        category: "Money",
        language: "English",
        memberCount: 1563,
        isPublic: true,
        creatorId: "user-6",
        aboutVideo: null,
        monthlyPrice: 5000,
        yearlyPrice: 50000,
        accessType: "paid",
        websiteUrl: null,
        adminCount: 1,
        onlineCount: 0,
        rank: 6,
        guidelines: null,
        setupComplete: true,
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
        categoryId: null,
        isPinned: true,
        likesCount: 45,
        commentsCount: 23,
        createdAt: twoDaysAgo,
        privacyLevel: "public",
        excludedUserIds: [],
        taggedUserIds: [],
        imageUrl: null,
        linkUrl: null,
      },
      {
        id: "post-2",
        communityId: "community-1",
        authorId: "user-3",
        title: "5 Essential CSS Tips Every Developer Should Know",
        content: "After years of working with CSS, I've compiled my top 5 tips that have made my life so much easier:\n\n1. Use CSS Custom Properties (Variables) for consistent theming\n2. Flexbox for one-dimensional layouts, Grid for two-dimensional\n3. The clamp() function for responsive typography\n4. Prefer rem units over px for better accessibility\n5. Use @layer for better specificity management\n\nWhat are your favorite CSS tips? Share in the comments!",
        type: "resource",
        tags: ["CSS", "tips", "frontend"],
        categoryId: null,
        isPinned: false,
        likesCount: 32,
        commentsCount: 15,
        createdAt: yesterday,
        privacyLevel: "public",
        excludedUserIds: [],
        taggedUserIds: ["user-1", "user-4"],
        imageUrl: null,
        linkUrl: null,
      },
      {
        id: "post-3",
        communityId: "community-2",
        authorId: "user-2",
        title: "Getting Started with Python for Data Science",
        content: "Just published a new resource for beginners! This guide covers:\n\n- Setting up your Python environment\n- Essential libraries: NumPy, Pandas, Matplotlib\n- Your first data analysis project\n- Common pitfalls and how to avoid them\n\nPerfect for anyone looking to transition into data science. Link in the comments!",
        type: "resource",
        tags: ["Python", "data-science", "beginner"],
        categoryId: null,
        isPinned: true,
        likesCount: 67,
        commentsCount: 28,
        createdAt: yesterday,
        privacyLevel: "friends",
        excludedUserIds: [],
        taggedUserIds: [],
        imageUrl: null,
        linkUrl: null,
      },
      {
        id: "post-4",
        communityId: "community-3",
        authorId: "user-5",
        title: "Daily English Practice Challenge",
        content: "Good morning everyone! Here's today's challenge:\n\nWrite 3 sentences using the phrasal verb 'to look forward to'. Remember, this is followed by a noun or gerund (-ing form).\n\nExample: I am looking forward to meeting you next week.\n\nShare your sentences in the comments. I'll provide feedback on each one!",
        type: "post",
        tags: ["practice", "phrasal-verbs", "daily-challenge"],
        categoryId: null,
        isPinned: true,
        likesCount: 89,
        commentsCount: 56,
        createdAt: now,
        privacyLevel: "public",
        excludedUserIds: [],
        taggedUserIds: ["user-1"],
        imageUrl: null,
        linkUrl: null,
      },
      {
        id: "post-5",
        communityId: "community-1",
        authorId: "user-4",
        title: "Need help with React useEffect cleanup",
        content: "I'm building a chat app and running into memory leak warnings. Here's my code:\n\n```javascript\nuseEffect(() => {\n  const socket = io(serverUrl);\n  socket.on('message', handleMessage);\n}, []);\n```\n\nHow should I properly clean up the socket connection? Any help would be appreciated!",
        type: "question",
        tags: ["React", "hooks", "help"],
        categoryId: null,
        isPinned: false,
        likesCount: 12,
        commentsCount: 8,
        createdAt: now,
        privacyLevel: "friends_except",
        excludedUserIds: ["user-2"],
        taggedUserIds: ["user-1", "user-3"],
        imageUrl: null,
        linkUrl: null,
      },
    ];
    posts.forEach(p => this.posts.set(p.id, p));

    // Seed classrooms
    const classroomsData: Classroom[] = [
      {
        id: "classroom-1",
        communityId: "community-1",
        creatorId: "user-1",
        title: "Web Development Bootcamp",
        description: "Learn full-stack web development from scratch with industry-standard tools and practices.",
        thumbnail: null,
        coursesCount: 3,
        order: 1,
        createdAt: now,
      },
      {
        id: "classroom-2",
        communityId: "community-1",
        creatorId: "user-1",
        title: "Industry Certifications",
        description: "Professional certification programs for Sri Lankan industries.",
        thumbnail: null,
        coursesCount: 2,
        order: 2,
        createdAt: now,
      },
      {
        id: "classroom-3",
        communityId: "community-2",
        creatorId: "user-2",
        title: "Programming Fundamentals",
        description: "Master programming languages and build a freelance career.",
        thumbnail: null,
        coursesCount: 1,
        order: 1,
        createdAt: now,
      },
      {
        id: "classroom-4",
        communityId: "community-3",
        creatorId: "user-5",
        title: "Academic Preparation",
        description: "Courses for O-Level and A-Level examination preparation.",
        thumbnail: null,
        coursesCount: 2,
        order: 1,
        createdAt: now,
      },
    ];
    classroomsData.forEach(c => this.classrooms.set(c.id, c));

    // Seed classes - Open/Private/Level-locked access types
    const classes: Class[] = [
      {
        id: "course-1",
        classroomId: "classroom-2",
        communityId: "community-1",
        creatorId: "user-1",
        title: "Ceylon Tea Certification & Quality Control",
        description: "Become a certified tea professional with comprehensive training in Ceylon tea grading, quality assessment, and export standards. Learn from industry experts and gain recognition from the Sri Lanka Tea Board.",
        thumbnail: null,
        category: "Agriculture & Export",
        modulesCount: 2,
        enrolledCount: 342,
        skillLevel: "intermediate",
        language: "english",
        accessType: "level_locked",
        requiredLevel: 3,
        createdAt: now,
      },
      {
        id: "course-2",
        classroomId: "classroom-2",
        communityId: "community-1",
        creatorId: "user-2",
        title: "Gem Identification & Valuation Certification",
        description: "Master the art of gemstone identification, grading, and valuation. This comprehensive certification program covers sapphires, rubies, and other precious stones found in Sri Lanka's rich gem industry.",
        thumbnail: null,
        category: "Gems & Jewelry",
        modulesCount: 2,
        enrolledCount: 187,
        skillLevel: "advanced",
        language: "english",
        accessType: "level_locked",
        requiredLevel: 7,
        createdAt: now,
      },
      {
        id: "course-3",
        classroomId: "classroom-1",
        communityId: "community-1",
        creatorId: "user-1",
        title: "Full-Stack Web Development Bootcamp",
        description: "Transform your career with comprehensive full-stack development training. Learn React, Node.js, PostgreSQL, and modern deployment practices to land high-paying remote jobs or freelance globally.",
        thumbnail: null,
        category: "IT & Software",
        modulesCount: 3,
        enrolledCount: 1256,
        skillLevel: "beginner",
        language: "english",
        accessType: "open",
        requiredLevel: 0,
        createdAt: now,
      },
      {
        id: "course-4",
        classroomId: "classroom-3",
        communityId: "community-2",
        creatorId: "user-2",
        title: "Python Programming for Freelancers",
        description: "Build a successful freelance career with Python. Learn web scraping, automation, data analysis, and API development - skills in high demand on international freelance platforms.",
        thumbnail: null,
        category: "IT & Software",
        modulesCount: 2,
        enrolledCount: 892,
        skillLevel: "beginner",
        language: "english",
        accessType: "open",
        requiredLevel: 0,
        createdAt: now,
      },
      {
        id: "course-5",
        classroomId: "classroom-1",
        communityId: "community-1",
        creatorId: "user-3",
        title: "Freelance Digital Marketing Mastery",
        description: "Master SEO, social media marketing, Google Ads, and content marketing. Build a portfolio and learn to acquire international clients from platforms like Upwork and Fiverr.",
        thumbnail: null,
        category: "Digital Marketing",
        modulesCount: 2,
        enrolledCount: 678,
        skillLevel: "beginner",
        language: "english",
        accessType: "level_locked",
        requiredLevel: 5,
        createdAt: now,
      },
      {
        id: "course-6",
        classroomId: "classroom-1",
        communityId: "community-1",
        creatorId: "user-4",
        title: "Hotel Management Professional Diploma",
        description: "Prepare for a rewarding career in Sri Lanka's booming tourism industry. Learn hospitality management, guest relations, and operational excellence from industry veterans.",
        thumbnail: null,
        category: "Tourism & Hospitality",
        modulesCount: 2,
        enrolledCount: 445,
        skillLevel: "intermediate",
        language: "english",
        accessType: "private",
        requiredLevel: 0,
        createdAt: now,
      },
      {
        id: "course-7",
        classroomId: "classroom-4",
        communityId: "community-3",
        creatorId: "user-5",
        title: "O-Level Mathematics Complete Course",
        description: "Comprehensive O-Level mathematics preparation covering algebra, geometry, statistics, and problem-solving. Perfect for students preparing for local and international examinations.",
        thumbnail: null,
        category: "Academic",
        modulesCount: 2,
        enrolledCount: 4521,
        skillLevel: "beginner",
        language: "english",
        accessType: "open",
        requiredLevel: 0,
        createdAt: now,
      },
      {
        id: "course-8",
        classroomId: "classroom-4",
        communityId: "community-3",
        creatorId: "user-5",
        title: "Professional English for Global Work",
        description: "Course designed to enhance your business English skills for international remote work opportunities. Master professional communication, email writing, and presentation skills.",
        thumbnail: null,
        category: "Language",
        modulesCount: 2,
        enrolledCount: 3892,
        skillLevel: "beginner",
        language: "english",
        accessType: "private",
        requiredLevel: 0,
        createdAt: now,
      },
    ];
    classes.forEach(c => this.classes.set(c.id, c));

    // Seed modules for course-3 (Full-Stack Web Development)
    const modulesData: ClassModule[] = [
      {
        id: "module-1",
        classId: "course-3",
        title: "Introduction to Web Development",
        description: "Learn the fundamentals of HTML, CSS, and how the web works.",
        order: 1,
        lessonsCount: 3,
      },
      {
        id: "module-2",
        classId: "course-3",
        title: "JavaScript Fundamentals",
        description: "Master JavaScript basics including variables, functions, and DOM manipulation.",
        order: 2,
        lessonsCount: 3,
      },
      {
        id: "module-3",
        classId: "course-3",
        title: "React Development",
        description: "Build modern UIs with React, components, and state management.",
        order: 3,
        lessonsCount: 2,
      },
    ];
    modulesData.forEach(m => this.classModules.set(m.id, m));

    // Seed lessons (with stream video fields)
    const lessonsData: Lesson[] = [
      {
        id: "lesson-1",
        moduleId: "module-1",
        courseId: "course-3",
        title: "What is Web Development?",
        content: "Web development is the process of building and maintaining websites. In this lesson, we'll explore the different types of web development and what makes a great website.",
        videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        videoType: "youtube",
        duration: "12:30",
        order: 1,
        createdAt: now,
        streamVideoId: null,
        streamVideoStatus: null,
        streamVideoThumb: null,
      },
      {
        id: "lesson-2",
        moduleId: "module-1",
        courseId: "course-3",
        title: "HTML Basics",
        content: "HTML (HyperText Markup Language) is the foundation of every webpage. Learn about tags, elements, attributes, and document structure.",
        videoUrl: "https://www.youtube.com/watch?v=UB1O30fR-EE",
        videoType: "youtube",
        duration: "18:45",
        order: 2,
        createdAt: now,
        streamVideoId: null,
        streamVideoStatus: null,
        streamVideoThumb: null,
      },
      {
        id: "lesson-3",
        moduleId: "module-1",
        courseId: "course-3",
        title: "CSS Styling",
        content: "CSS brings your HTML to life. Learn selectors, properties, the box model, and how to create beautiful layouts.",
        videoUrl: "https://www.youtube.com/watch?v=1PnVor36_40",
        videoType: "youtube",
        duration: "22:15",
        order: 3,
        createdAt: now,
        streamVideoId: null,
        streamVideoStatus: null,
        streamVideoThumb: null,
      },
      {
        id: "lesson-4",
        moduleId: "module-2",
        courseId: "course-3",
        title: "JavaScript Variables and Data Types",
        content: "Learn about let, const, var, and the different data types in JavaScript including strings, numbers, booleans, arrays, and objects.",
        videoUrl: "https://www.youtube.com/watch?v=W6NZfCO5SIk",
        videoType: "youtube",
        duration: "15:20",
        order: 1,
        createdAt: now,
        streamVideoId: null,
        streamVideoStatus: null,
        streamVideoThumb: null,
      },
      {
        id: "lesson-5",
        moduleId: "module-2",
        courseId: "course-3",
        title: "Functions and Scope",
        content: "Functions are reusable blocks of code. Learn about function declarations, expressions, arrow functions, and how scope works.",
        videoUrl: null,
        videoType: null,
        duration: "20:00",
        order: 2,
        createdAt: now,
        streamVideoId: null,
        streamVideoStatus: null,
        streamVideoThumb: null,
      },
      {
        id: "lesson-6",
        moduleId: "module-2",
        courseId: "course-3",
        title: "DOM Manipulation",
        content: "The Document Object Model lets you interact with HTML elements using JavaScript. Learn to select, modify, and create elements dynamically.",
        videoUrl: "https://vimeo.com/123456789",
        videoType: "vimeo",
        duration: "25:30",
        order: 3,
        createdAt: now,
        streamVideoId: null,
        streamVideoStatus: null,
        streamVideoThumb: null,
      },
      {
        id: "lesson-7",
        moduleId: "module-3",
        courseId: "course-3",
        title: "Introduction to React",
        content: "React is a JavaScript library for building user interfaces. Learn about components, JSX, and the React way of thinking.",
        videoUrl: "https://www.youtube.com/watch?v=Ke90Tje7VS0",
        videoType: "youtube",
        duration: "30:00",
        order: 1,
        createdAt: now,
        streamVideoId: null,
        streamVideoStatus: null,
        streamVideoThumb: null,
      },
      {
        id: "lesson-8",
        moduleId: "module-3",
        courseId: "course-3",
        title: "State and Props",
        content: "State and props are the core concepts of React data flow. Learn how to pass data between components and manage application state.",
        videoUrl: "https://www.youtube.com/watch?v=dpw9EHDh2bM",
        videoType: "youtube",
        duration: "28:15",
        order: 2,
        createdAt: now,
        streamVideoId: null,
        streamVideoStatus: null,
        streamVideoThumb: null,
      },
    ];
    lessonsData.forEach(l => this.lessonsMap.set(l.id, l));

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

    // Seed memberships - users are members of communities
    const memberships: Membership[] = [
      // User 1 (Kasun) is member/admin of community 1 and 2
      { id: "membership-1", userId: "user-1", communityId: "community-1", role: "admin", joinedAt: twoDaysAgo },
      { id: "membership-2", userId: "user-1", communityId: "community-2", role: "member", joinedAt: yesterday },
      // User 2 (Nimali) is member of all communities
      { id: "membership-3", userId: "user-2", communityId: "community-1", role: "member", joinedAt: twoDaysAgo },
      { id: "membership-4", userId: "user-2", communityId: "community-2", role: "admin", joinedAt: twoDaysAgo },
      { id: "membership-5", userId: "user-2", communityId: "community-3", role: "member", joinedAt: yesterday },
      // User 3 (Sameera) is member of community 1
      { id: "membership-6", userId: "user-3", communityId: "community-1", role: "member", joinedAt: yesterday },
      // User 4 (Dilshan) is member of community 1 and 3
      { id: "membership-7", userId: "user-4", communityId: "community-1", role: "member", joinedAt: now },
      { id: "membership-8", userId: "user-4", communityId: "community-3", role: "member", joinedAt: now },
      // User 5 (Ayesha) is admin of community 3
      { id: "membership-9", userId: "user-5", communityId: "community-3", role: "admin", joinedAt: twoDaysAgo },
      // User 6 (Chaminda) is member of community 2
      { id: "membership-10", userId: "user-6", communityId: "community-2", role: "member", joinedAt: yesterday },
    ];
    memberships.forEach(m => this.memberships.set(m.id, m));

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
        relatedClassId: null,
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
        relatedClassId: null,
        relatedUserId: "user-3",
      },
      {
        id: "notif-3",
        userId: "user-1",
        type: "enrollment",
        message: "New class enrollment in Web Dev Fundamentals",
        isRead: true,
        createdAt: yesterday,
        relatedPostId: null,
        relatedClassId: "course-1",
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
        relatedClassId: null,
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
        relatedClassId: null,
        relatedUserId: "user-5",
      },
    ];
    notifications.forEach(n => this.notifications.set(n.id, n));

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

    // Seed community events (2-3 per community)
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
    const nextTwoWeeks = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
    const communityEventsData: CommunityEvent[] = [
      { id: "event-1", communityId: "community-1", title: "Live Q&A: React Best Practices", description: "Join us for a live Q&A session about React development best practices.", eventDate: nextWeek, eventTime: "18:00", eventType: "qa", createdBy: "user-1", createdAt: now },
      { id: "event-2", communityId: "community-1", title: "Workshop: Building REST APIs with Node.js", description: "Hands-on workshop covering RESTful API design and implementation.", eventDate: nextTwoWeeks, eventTime: "14:00", eventType: "workshop", createdBy: "user-1", createdAt: now },
      { id: "event-3", communityId: "community-1", title: "Community Meetup", description: "Monthly community gathering to discuss projects and networking.", eventDate: nextMonth, eventTime: "19:00", eventType: "general", createdBy: "user-3", createdAt: now },
      { id: "event-4", communityId: "community-2", title: "Live Coding: ML Model Training", description: "Watch and learn as we train a machine learning model from scratch.", eventDate: nextWeek, eventTime: "16:00", eventType: "live", createdBy: "user-2", createdAt: now },
      { id: "event-5", communityId: "community-2", title: "Data Science Career Q&A", description: "Ask anything about building a career in data science.", eventDate: nextTwoWeeks, eventTime: "17:00", eventType: "qa", createdBy: "user-2", createdAt: now },
    ];
    communityEventsData.forEach(e => this.communityEvents.set(e.id, e));

    // Seed post categories for each community
    const postCategoriesData: PostCategory[] = [
      { id: "cat-1", communityId: "community-1", name: "Discussion", icon: "MessageSquare", color: "#3B82F6", order: 1 },
      { id: "cat-2", communityId: "community-1", name: "Accountability", icon: "Target", color: "#10B981", order: 2 },
      { id: "cat-3", communityId: "community-1", name: "RingTheBell", icon: "Bell", color: "#F59E0B", order: 3 },
      { id: "cat-4", communityId: "community-1", name: "Updates", icon: "Megaphone", color: "#8B5CF6", order: 4 },
      { id: "cat-5", communityId: "community-2", name: "Discussion", icon: "MessageSquare", color: "#3B82F6", order: 1 },
      { id: "cat-6", communityId: "community-2", name: "Accountability", icon: "Target", color: "#10B981", order: 2 },
      { id: "cat-7", communityId: "community-2", name: "RingTheBell", icon: "Bell", color: "#F59E0B", order: 3 },
      { id: "cat-8", communityId: "community-2", name: "Updates", icon: "Megaphone", color: "#8B5CF6", order: 4 },
    ];
    postCategoriesData.forEach(c => this.postCategories.set(c.id, c));

    // Seed member levels (1-9) for each community
    const levelNames = [
      { level: 1, name: "Action Taker", points: 0 },
      { level: 2, name: "Power Player", points: 100 },
      { level: 3, name: "Game Changer", points: 300 },
      { level: 4, name: "Leader", points: 600 },
      { level: 5, name: "Champion", points: 1000 },
      { level: 6, name: "Titan", points: 1500 },
      { level: 7, name: "Mogul", points: 2500 },
      { level: 8, name: "Legend", points: 4000 },
      { level: 9, name: "GOAT", points: 6000 },
    ];
    let levelId = 1;
    ["community-1", "community-2"].forEach(communityId => {
      levelNames.forEach(lvl => {
        const memberLevel: MemberLevel = {
          id: `level-${levelId}`,
          communityId,
          level: lvl.level,
          name: lvl.name,
          pointsRequired: lvl.points,
          unlockReward: lvl.level >= 5 ? `Exclusive ${lvl.name} badge` : null,
          unlockClassId: null,
        };
        this.memberLevels.set(memberLevel.id, memberLevel);
        levelId++;
      });
    });

    // Seed member points for existing users in each community
    const memberPointsData: MemberPoints[] = [
      { id: "mp-1", userId: "user-1", communityId: "community-1", points: 1250, level: 5, contributions: 45 },
      { id: "mp-2", userId: "user-2", communityId: "community-1", points: 680, level: 4, contributions: 28 },
      { id: "mp-3", userId: "user-3", communityId: "community-1", points: 420, level: 3, contributions: 18 },
      { id: "mp-4", userId: "user-4", communityId: "community-1", points: 150, level: 2, contributions: 8 },
      { id: "mp-5", userId: "user-6", communityId: "community-1", points: 75, level: 1, contributions: 4 },
      { id: "mp-6", userId: "user-2", communityId: "community-2", points: 2100, level: 7, contributions: 85 },
      { id: "mp-7", userId: "user-1", communityId: "community-2", points: 550, level: 3, contributions: 22 },
      { id: "mp-8", userId: "user-6", communityId: "community-2", points: 320, level: 3, contributions: 15 },
    ];
    memberPointsData.forEach(mp => this.memberPointsMap.set(mp.id, mp));

    // Seed activity logs for demo data (last 30 days) with detailed descriptions
    const activityData = [
      { type: "post_created", points: 5, details: "Introduction to React Hooks" },
      { type: "comment_added", points: 2, details: "Replied on 'Best practices for TypeScript'" },
      { type: "like_given", points: 1, details: "Liked 'Advanced JavaScript tips'" },
      { type: "class_completed", points: 10, details: "Full Stack Development Basics" },
      { type: "class_enrolled", points: 3, details: "Data Science with Python" },
      { type: "post_created", points: 5, details: "My journey learning programming" },
      { type: "comment_added", points: 2, details: "Helped with debugging tips" },
      { type: "like_received", points: 1, details: "Your post was liked by Nimali" },
      { type: "module_completed", points: 2, details: "Completed 'Variables and Types'" },
      { type: "post_created", points: 5, details: "Tips for landing your first dev job" },
    ];
    let activityId = 1;
    for (let daysAgo = 0; daysAgo < 30; daysAgo++) {
      const activityDate = new Date(Date.now() - daysAgo * 86400000).toISOString().split('T')[0];
      const numActivities = Math.floor(Math.random() * 4) + 1;
      for (let i = 0; i < numActivities; i++) {
        const actData = activityData[(activityId - 1) % activityData.length];
        const activity: ActivityLog = {
          id: `activity-${activityId}`,
          userId: `user-${(activityId % 6) + 1}`,
          communityId: activityId % 2 === 0 ? "community-1" : "community-2",
          activityType: actData.type,
          activityDate,
          points: actData.points,
          details: actData.details,
          referenceId: null,
        };
        this.activityLogs.set(activity.id, activity);
        activityId++;
      }
    }

    // Seed checklist items for each community
    const checklistItemsData: ChecklistItem[] = [
      { id: "checklist-1", communityId: "community-1", title: "Watch intro video", description: "Learn about our community and what we offer.", actionUrl: "/community/community-1/about", order: 1 },
      { id: "checklist-2", communityId: "community-1", title: "Find a post you like", description: "Browse the feed and like a post that interests you.", actionUrl: "/community/community-1", order: 2 },
      { id: "checklist-3", communityId: "community-1", title: "Download app", description: "Get the mobile app for the best experience.", actionUrl: "/download", order: 3 },
      { id: "checklist-4", communityId: "community-2", title: "Watch intro video", description: "Learn about our data science community.", actionUrl: "/community/community-2/about", order: 1 },
      { id: "checklist-5", communityId: "community-2", title: "Find a post you like", description: "Explore discussions and resources.", actionUrl: "/community/community-2", order: 2 },
      { id: "checklist-6", communityId: "community-2", title: "Download app", description: "Stay connected on the go.", actionUrl: "/download", order: 3 },
    ];
    checklistItemsData.forEach(ci => this.checklistItems.set(ci.id, ci));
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

  async createUser(insertUser: UpsertUser): Promise<User> {
    const id = insertUser.id ?? randomUUID();
    const user: User = {
      id,
      email: insertUser.email ?? null,
      firstName: insertUser.firstName ?? null,
      lastName: insertUser.lastName ?? null,
      profileImageUrl: insertUser.profileImageUrl ?? null,
      username: insertUser.username ?? null,
      displayName: insertUser.displayName ?? null,
      bio: insertUser.bio ?? null,
      role: insertUser.role ?? "member",
      tagPreference: insertUser.tagPreference ?? "friends",
      isPrivate: insertUser.isPrivate ?? false,
      location: insertUser.location ?? null,
      websiteUrl: insertUser.websiteUrl ?? null,
      instagramUrl: insertUser.instagramUrl ?? null,
      accountType: insertUser.accountType ?? "individual",
      organizationId: insertUser.organizationId ?? null,
      organizationRole: insertUser.organizationRole ?? null,
      emailVerified: insertUser.emailVerified ?? false,
      createdAt: insertUser.createdAt ?? new Date(),
      updatedAt: insertUser.updatedAt ?? new Date(),
    };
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
    const community: Community = {
      id,
      name: insertCommunity.name,
      description: insertCommunity.description,
      coverImage: insertCommunity.coverImage ?? null,
      icon: insertCommunity.icon ?? null,
      category: insertCommunity.category,
      language: insertCommunity.language ?? "English",
      memberCount: 1,
      isPublic: insertCommunity.isPublic ?? null,
      creatorId: insertCommunity.creatorId,
      aboutVideo: insertCommunity.aboutVideo ?? null,
      monthlyPrice: insertCommunity.monthlyPrice ?? null,
      yearlyPrice: insertCommunity.yearlyPrice ?? null,
      accessType: insertCommunity.accessType ?? "free",
      websiteUrl: insertCommunity.websiteUrl ?? null,
      adminCount: insertCommunity.adminCount ?? null,
      onlineCount: insertCommunity.onlineCount ?? null,
      rank: insertCommunity.rank ?? null,
      guidelines: insertCommunity.guidelines ?? null,
      setupComplete: insertCommunity.setupComplete ?? false,
    };
    this.communities.set(id, community);
    return community;
  }

  async getCommunityCategoryStats(): Promise<{ category: string; count: number }[]> {
    const communities = Array.from(this.communities.values());
    const categoryCount = new Map<string, number>();
    
    for (const community of communities) {
      const category = community.category;
      categoryCount.set(category, (categoryCount.get(category) || 0) + 1);
    }
    
    return Array.from(categoryCount.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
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
    const post: Post = {
      id,
      communityId: insertPost.communityId,
      authorId: insertPost.authorId,
      title: insertPost.title ?? null,
      content: insertPost.content,
      type: insertPost.type ?? null,
      tags: insertPost.tags ?? null,
      categoryId: insertPost.categoryId ?? null,
      isPinned: insertPost.isPinned ?? null,
      likesCount: 0,
      commentsCount: 0,
      createdAt: insertPost.createdAt,
      privacyLevel: insertPost.privacyLevel ?? null,
      excludedUserIds: insertPost.excludedUserIds ?? null,
      taggedUserIds: insertPost.taggedUserIds ?? null,
      imageUrl: insertPost.imageUrl ?? null,
      linkUrl: insertPost.linkUrl ?? null,
    };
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

  // Classrooms
  async getClassroom(id: string): Promise<Classroom | undefined> {
    return this.classrooms.get(id);
  }

  async getClassroomsByCommunity(communityId: string): Promise<Classroom[]> {
    return Array.from(this.classrooms.values())
      .filter(c => c.communityId === communityId)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  async createClassroom(insertClassroom: InsertClassroom): Promise<Classroom> {
    const id = randomUUID();
    const classroom: Classroom = {
      id,
      communityId: insertClassroom.communityId,
      creatorId: insertClassroom.creatorId,
      title: insertClassroom.title,
      description: insertClassroom.description ?? null,
      thumbnail: insertClassroom.thumbnail ?? null,
      coursesCount: 0,
      order: insertClassroom.order ?? 0,
      createdAt: insertClassroom.createdAt,
    };
    this.classrooms.set(id, classroom);
    return classroom;
  }

  async updateClassroom(id: string, updates: Partial<InsertClassroom>): Promise<Classroom | undefined> {
    const classroom = this.classrooms.get(id);
    if (!classroom) return undefined;
    Object.assign(classroom, updates);
    return classroom;
  }

  async deleteClassroom(id: string): Promise<boolean> {
    return this.classrooms.delete(id);
  }

  // Courses (Classes)
  async getClass(id: string): Promise<Class | undefined> {
    return this.classes.get(id);
  }

  async getClassesByClassroom(classroomId: string): Promise<Class[]> {
    return Array.from(this.classes.values()).filter(c => c.classroomId === classroomId);
  }

  async getClassesByCommunity(communityId: string): Promise<Class[]> {
    return Array.from(this.classes.values()).filter(c => c.communityId === communityId);
  }

  async getAllClasses(): Promise<Class[]> {
    return Array.from(this.classes.values());
  }

  async createClass(insertClass: InsertClass): Promise<Class> {
    const id = randomUUID();
    const classData: Class = {
      id,
      classroomId: insertClass.classroomId,
      communityId: insertClass.communityId,
      creatorId: insertClass.creatorId,
      title: insertClass.title,
      description: insertClass.description,
      thumbnail: insertClass.thumbnail ?? null,
      category: insertClass.category ?? null,
      modulesCount: 0,
      enrolledCount: 0,
      skillLevel: insertClass.skillLevel ?? null,
      language: insertClass.language ?? null,
      accessType: insertClass.accessType ?? "open",
      requiredLevel: insertClass.requiredLevel ?? 0,
      createdAt: insertClass.createdAt ?? null,
    };
    this.classes.set(id, classData);
    return classData;
  }

  async updateClass(id: string, updates: Partial<InsertClass>): Promise<Class | undefined> {
    const classData = this.classes.get(id);
    if (!classData) return undefined;
    Object.assign(classData, updates);
    return classData;
  }

  async deleteClass(id: string): Promise<boolean> {
    return this.classes.delete(id);
  }

  async getClassCategoryStats(): Promise<{ category: string; count: number }[]> {
    const classes = Array.from(this.classes.values());
    const categoryCount = new Map<string, number>();
    
    for (const classItem of classes) {
      const category = classItem.category || "Uncategorized";
      categoryCount.set(category, (categoryCount.get(category) || 0) + 1);
    }
    
    return Array.from(categoryCount.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
  }

  // Course Modules
  async getClassModules(classId: string): Promise<ClassModule[]> {
    return Array.from(this.classModules.values())
      .filter(m => m.classId === classId)
      .sort((a, b) => a.order - b.order);
  }

  async getClassModule(id: string): Promise<ClassModule | undefined> {
    return this.classModules.get(id);
  }

  async createClassModule(insertModule: InsertClassModule): Promise<ClassModule> {
    const id = randomUUID();
    const module: ClassModule = {
      id,
      classId: insertModule.classId,
      title: insertModule.title,
      description: insertModule.description ?? null,
      order: insertModule.order,
      lessonsCount: 0,
    };
    this.classModules.set(id, module);
    return module;
  }

  async updateClassModule(id: string, updates: Partial<InsertClassModule>): Promise<ClassModule | undefined> {
    const module = this.classModules.get(id);
    if (!module) return undefined;
    Object.assign(module, updates);
    return module;
  }

  async deleteClassModule(id: string): Promise<boolean> {
    return this.classModules.delete(id);
  }

  // Lessons
  async getLessons(moduleId: string): Promise<Lesson[]> {
    return Array.from(this.lessonsMap.values())
      .filter(l => l.moduleId === moduleId)
      .sort((a, b) => a.order - b.order);
  }

  async getLesson(id: string): Promise<Lesson | undefined> {
    return this.lessonsMap.get(id);
  }

  async getLessonsByCourse(courseId: string): Promise<Lesson[]> {
    return Array.from(this.lessonsMap.values())
      .filter(l => l.courseId === courseId)
      .sort((a, b) => a.order - b.order);
  }

  async createLesson(insertLesson: InsertLesson): Promise<Lesson> {
    const id = randomUUID();
    const lesson: Lesson = {
      id,
      moduleId: insertLesson.moduleId,
      courseId: insertLesson.courseId,
      title: insertLesson.title,
      content: insertLesson.content ?? null,
      videoUrl: insertLesson.videoUrl ?? null,
      videoType: insertLesson.videoType ?? null,
      duration: insertLesson.duration ?? null,
      order: insertLesson.order,
      createdAt: insertLesson.createdAt ?? null,
      streamVideoId: insertLesson.streamVideoId ?? null,
      streamVideoStatus: insertLesson.streamVideoStatus ?? null,
      streamVideoThumb: insertLesson.streamVideoThumb ?? null,
    };
    this.lessonsMap.set(id, lesson);
    return lesson;
  }

  async updateLesson(id: string, updates: Partial<InsertLesson>): Promise<Lesson | undefined> {
    const lesson = this.lessonsMap.get(id);
    if (!lesson) return undefined;
    Object.assign(lesson, updates);
    return lesson;
  }

  async deleteLesson(id: string): Promise<boolean> {
    return this.lessonsMap.delete(id);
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
    const discussion: Discussion = {
      id,
      communityId: insertDiscussion.communityId,
      authorId: insertDiscussion.authorId,
      title: insertDiscussion.title,
      content: insertDiscussion.content,
      category: insertDiscussion.category ?? null,
      repliesCount: 0,
      lastActivityAt: insertDiscussion.lastActivityAt,
      createdAt: insertDiscussion.createdAt,
      isPinned: insertDiscussion.isPinned ?? null,
    };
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
    const comment: Comment = {
      id,
      parentId: insertComment.parentId ?? null,
      parentType: insertComment.parentType,
      authorId: insertComment.authorId,
      content: insertComment.content,
      likesCount: 0,
      createdAt: insertComment.createdAt,
    };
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

  async getAllMemberships(): Promise<Membership[]> {
    return Array.from(this.memberships.values());
  }

  async createMembership(insertMembership: InsertMembership): Promise<Membership> {
    const id = randomUUID();
    const membership: Membership = {
      id,
      userId: insertMembership.userId,
      communityId: insertMembership.communityId,
      role: insertMembership.role ?? null,
      joinedAt: insertMembership.joinedAt,
    };
    this.memberships.set(id, membership);
    return membership;
  }

  async deleteMembership(userId: string, communityId: string): Promise<boolean> {
    const membership = await this.getMembership(userId, communityId);
    if (!membership) return false;
    this.memberships.delete(membership.id);
    return true;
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
  async getEnrollment(userId: string, classId: string): Promise<Enrollment | undefined> {
    return Array.from(this.enrollments.values()).find(
      e => e.userId === userId && e.classId === classId
    );
  }

  async getUserEnrollments(userId: string): Promise<Enrollment[]> {
    return Array.from(this.enrollments.values()).filter(e => e.userId === userId);
  }

  async createEnrollment(insertEnrollment: InsertEnrollment): Promise<Enrollment> {
    const id = randomUUID();
    const enrollment: Enrollment = {
      id,
      userId: insertEnrollment.userId,
      classId: insertEnrollment.classId,
      progress: insertEnrollment.progress ?? null,
      completedModules: insertEnrollment.completedModules ?? null,
      enrolledAt: insertEnrollment.enrolledAt,
    };
    this.enrollments.set(id, enrollment);
    return enrollment;
  }

  async deleteEnrollment(userId: string, classId: string): Promise<boolean> {
    const enrollment = Array.from(this.enrollments.entries()).find(
      ([_, e]) => e.userId === userId && e.classId === classId
    );
    if (enrollment) {
      this.enrollments.delete(enrollment[0]);
      return true;
    }
    return false;
  }

  async updateClassEnrolledCount(classId: string, increment: number): Promise<Class | undefined> {
    const classData = this.classes.get(classId);
    if (!classData) return undefined;
    classData.enrolledCount = (classData.enrolledCount || 0) + increment;
    return classData;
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
    for (const notification of Array.from(this.notifications.values())) {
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

  // Connection Requests (for private accounts)
  async getConnectionRequest(fromUserId: string, toUserId: string): Promise<ConnectionRequest | undefined> {
    return Array.from(this.connectionRequests.values()).find(
      r => r.fromUserId === fromUserId && r.toUserId === toUserId && r.status === "pending"
    );
  }

  async createConnectionRequest(insertRequest: InsertConnectionRequest): Promise<ConnectionRequest> {
    const id = randomUUID();
    const request: ConnectionRequest = {
      id,
      fromUserId: insertRequest.fromUserId,
      toUserId: insertRequest.toUserId,
      status: insertRequest.status ?? null,
      createdAt: insertRequest.createdAt,
    };
    this.connectionRequests.set(id, request);
    return request;
  }

  async updateConnectionRequestStatus(id: string, status: string): Promise<ConnectionRequest | undefined> {
    const request = this.connectionRequests.get(id);
    if (!request) return undefined;
    const updated = { ...request, status };
    this.connectionRequests.set(id, updated);
    return updated;
  }

  async getPendingConnectionRequests(userId: string): Promise<ConnectionRequest[]> {
    return Array.from(this.connectionRequests.values())
      .filter(r => r.toUserId === userId && r.status === "pending")
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getSentConnectionRequests(userId: string): Promise<ConnectionRequest[]> {
    return Array.from(this.connectionRequests.values())
      .filter(r => r.fromUserId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async deleteConnectionRequest(id: string): Promise<boolean> {
    return this.connectionRequests.delete(id);
  }

  // Stats
  async getStats(): Promise<{
    totalMembers: number;
    totalClasses: number;
    totalPosts: number;
    activeToday: number;
  }> {
    return {
      totalMembers: this.users.size,
      totalClasses: this.classes.size,
      totalPosts: this.posts.size,
      activeToday: Math.floor(this.users.size * 0.6),
    };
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

  // Community Events
  async getCommunityEvents(communityId: string): Promise<CommunityEvent[]> {
    return Array.from(this.communityEvents.values())
      .filter(e => e.communityId === communityId)
      .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime());
  }

  async createCommunityEvent(insertEvent: InsertCommunityEvent): Promise<CommunityEvent> {
    const id = randomUUID();
    const event: CommunityEvent = {
      id,
      communityId: insertEvent.communityId,
      title: insertEvent.title,
      description: insertEvent.description ?? null,
      eventDate: insertEvent.eventDate,
      eventTime: insertEvent.eventTime ?? null,
      eventType: insertEvent.eventType ?? null,
      createdBy: insertEvent.createdBy,
      createdAt: insertEvent.createdAt,
    };
    this.communityEvents.set(id, event);
    return event;
  }

  // Post Categories
  async getPostCategories(communityId: string): Promise<PostCategory[]> {
    return Array.from(this.postCategories.values())
      .filter(c => c.communityId === communityId)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  // Member Levels
  async getMemberLevels(communityId: string): Promise<MemberLevel[]> {
    return Array.from(this.memberLevels.values())
      .filter(l => l.communityId === communityId)
      .sort((a, b) => a.level - b.level);
  }

  async createMemberLevel(insertLevel: InsertMemberLevel): Promise<MemberLevel> {
    const id = randomUUID();
    const level: MemberLevel = {
      id,
      communityId: insertLevel.communityId,
      level: insertLevel.level,
      name: insertLevel.name,
      pointsRequired: insertLevel.pointsRequired,
      unlockReward: insertLevel.unlockReward ?? null,
      unlockClassId: insertLevel.unlockClassId ?? null,
    };
    this.memberLevels.set(id, level);
    return level;
  }

  async updateMemberLevel(id: string, updates: Partial<InsertMemberLevel>): Promise<MemberLevel | undefined> {
    const level = this.memberLevels.get(id);
    if (!level) return undefined;
    
    const updated: MemberLevel = {
      ...level,
      name: updates.name ?? level.name,
      pointsRequired: updates.pointsRequired ?? level.pointsRequired,
      unlockReward: updates.unlockReward !== undefined ? updates.unlockReward : level.unlockReward,
      unlockClassId: updates.unlockClassId !== undefined ? updates.unlockClassId : level.unlockClassId,
    };
    this.memberLevels.set(id, updated);
    return updated;
  }

  async deleteMemberLevel(id: string): Promise<boolean> {
    return this.memberLevels.delete(id);
  }

  async replaceCommunityLevels(communityId: string, levels: InsertMemberLevel[]): Promise<MemberLevel[]> {
    // Delete all existing levels for this community
    const existingLevels = await this.getMemberLevels(communityId);
    for (const level of existingLevels) {
      this.memberLevels.delete(level.id);
    }
    
    // Create new levels
    const newLevels: MemberLevel[] = [];
    for (const insertLevel of levels) {
      const id = randomUUID();
      const level: MemberLevel = {
        id,
        communityId,
        level: insertLevel.level,
        name: insertLevel.name,
        pointsRequired: insertLevel.pointsRequired,
        unlockReward: insertLevel.unlockReward ?? null,
        unlockClassId: insertLevel.unlockClassId ?? null,
      };
      this.memberLevels.set(id, level);
      newLevels.push(level);
    }
    return newLevels.sort((a, b) => a.level - b.level);
  }

  // Member Points & Leaderboard
  async getMemberPoints(userId: string, communityId: string): Promise<MemberPoints | undefined> {
    return Array.from(this.memberPointsMap.values()).find(
      mp => mp.userId === userId && mp.communityId === communityId
    );
  }

  async updateMemberPoints(userId: string, communityId: string, points: number): Promise<MemberPoints> {
    let memberPoints = await this.getMemberPoints(userId, communityId);
    
    if (memberPoints) {
      memberPoints.points = (memberPoints.points || 0) + points;
      memberPoints.contributions = (memberPoints.contributions || 0) + 1;
      const levels = await this.getMemberLevels(communityId);
      const newLevel = levels.filter(l => l.pointsRequired <= memberPoints!.points!).pop();
      if (newLevel) {
        memberPoints.level = newLevel.level;
      }
      return memberPoints;
    } else {
      const id = randomUUID();
      const newMemberPoints: MemberPoints = {
        id,
        userId,
        communityId,
        points,
        level: 1,
        contributions: 1,
      };
      this.memberPointsMap.set(id, newMemberPoints);
      return newMemberPoints;
    }
  }

  async getLeaderboard(communityId: string, period: '7-day' | '30-day' | 'all-time'): Promise<MemberPoints[]> {
    const communityPoints = Array.from(this.memberPointsMap.values())
      .filter(mp => mp.communityId === communityId);
    
    if (period === 'all-time') {
      return communityPoints.sort((a, b) => (b.points || 0) - (a.points || 0)).slice(0, 20);
    }
    
    const daysAgo = period === '7-day' ? 7 : 30;
    const cutoffDate = new Date(Date.now() - daysAgo * 86400000).toISOString().split('T')[0];
    
    const periodPoints = new Map<string, number>();
    Array.from(this.activityLogs.values())
      .filter(al => al.communityId === communityId && al.activityDate >= cutoffDate)
      .forEach(al => {
        const current = periodPoints.get(al.userId) || 0;
        periodPoints.set(al.userId, current + (al.points || 1));
      });
    
    return communityPoints
      .map(mp => ({
        ...mp,
        points: periodPoints.get(mp.userId) || 0,
      }))
      .sort((a, b) => (b.points || 0) - (a.points || 0))
      .slice(0, 20);
  }

  // Activity Logs
  async getActivityLogs(userId: string, communityId: string): Promise<ActivityLog[]> {
    return Array.from(this.activityLogs.values())
      .filter(al => al.userId === userId && al.communityId === communityId)
      .sort((a, b) => new Date(b.activityDate).getTime() - new Date(a.activityDate).getTime());
  }

  async logActivity(insertLog: InsertActivityLog): Promise<ActivityLog> {
    const id = randomUUID();
    const log: ActivityLog = {
      id,
      userId: insertLog.userId,
      communityId: insertLog.communityId,
      activityType: insertLog.activityType,
      activityDate: insertLog.activityDate,
      points: insertLog.points ?? null,
      details: insertLog.details ?? null,
      referenceId: insertLog.referenceId ?? null,
    };
    this.activityLogs.set(id, log);
    return log;
  }

  // Checklist
  async getChecklistItems(communityId: string): Promise<ChecklistItem[]> {
    return Array.from(this.checklistItems.values())
      .filter(ci => ci.communityId === communityId)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  async createChecklistItem(insertItem: InsertChecklistItem): Promise<ChecklistItem> {
    const id = randomUUID();
    const item: ChecklistItem = {
      id,
      communityId: insertItem.communityId,
      title: insertItem.title,
      description: insertItem.description ?? null,
      actionUrl: insertItem.actionUrl ?? null,
      order: insertItem.order ?? 0,
    };
    this.checklistItems.set(id, item);
    return item;
  }

  async getUserChecklistProgress(userId: string, communityId: string): Promise<ChecklistProgress[]> {
    const communityChecklistIds = Array.from(this.checklistItems.values())
      .filter(ci => ci.communityId === communityId)
      .map(ci => ci.id);
    
    return Array.from(this.checklistProgressMap.values())
      .filter(cp => cp.userId === userId && communityChecklistIds.includes(cp.checklistItemId));
  }

  async createChecklistProgress(insertProgress: InsertChecklistProgress): Promise<ChecklistProgress> {
    const id = randomUUID();
    const progress: ChecklistProgress = {
      id,
      userId: insertProgress.userId,
      checklistItemId: insertProgress.checklistItemId,
      completedAt: insertProgress.completedAt,
    };
    this.checklistProgressMap.set(id, progress);
    return progress;
  }

  // Class Access Requests
  async getClassAccessRequest(userId: string, classId: string): Promise<ClassAccessRequest | undefined> {
    return Array.from(this.classAccessRequests.values())
      .find(r => r.userId === userId && r.classId === classId);
  }

  async getClassAccessRequestById(id: string): Promise<ClassAccessRequest | undefined> {
    return this.classAccessRequests.get(id);
  }

  async getClassAccessRequests(classId: string): Promise<ClassAccessRequest[]> {
    return Array.from(this.classAccessRequests.values())
      .filter(r => r.classId === classId);
  }

  async getPendingClassAccessRequests(classId: string): Promise<ClassAccessRequest[]> {
    return Array.from(this.classAccessRequests.values())
      .filter(r => r.classId === classId && r.status === "pending");
  }

  async getUserClassAccessRequests(userId: string): Promise<ClassAccessRequest[]> {
    return Array.from(this.classAccessRequests.values())
      .filter(r => r.userId === userId);
  }

  async createClassAccessRequest(insertRequest: InsertClassAccessRequest): Promise<ClassAccessRequest> {
    const id = randomUUID();
    const request: ClassAccessRequest = {
      id,
      classId: insertRequest.classId,
      userId: insertRequest.userId,
      status: insertRequest.status ?? "pending",
      requestedAt: insertRequest.requestedAt,
      reviewedAt: insertRequest.reviewedAt ?? null,
      reviewedBy: insertRequest.reviewedBy ?? null,
    };
    this.classAccessRequests.set(id, request);
    return request;
  }

  async updateClassAccessRequestStatus(id: string, status: string, reviewedBy: string): Promise<ClassAccessRequest | undefined> {
    const request = this.classAccessRequests.get(id);
    if (!request) return undefined;
    
    const updated: ClassAccessRequest = {
      ...request,
      status,
      reviewedAt: new Date().toISOString(),
      reviewedBy,
    };
    this.classAccessRequests.set(id, updated);
    return updated;
  }

  async hasClassAccess(userId: string, classId: string): Promise<boolean> {
    const classData = this.classes.get(classId);
    if (!classData) return false;
    
    // Open classes are accessible to all community members
    if (classData.accessType === "open") return true;
    
    // Private classes require approved access request
    if (classData.accessType === "private") {
      const request = await this.getClassAccessRequest(userId, classId);
      return request?.status === "approved";
    }
    
    // Level-locked classes require sufficient user level
    if (classData.accessType === "level_locked") {
      const memberPoints = await this.getMemberPoints(userId, classData.communityId);
      return (memberPoints?.level || 1) >= (classData.requiredLevel || 0);
    }
    
    return false;
  }
}

export const storage = new MemStorage();
