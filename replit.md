# Learned - Community Learning Platform

## Overview
Learned is a community learning platform for Sri Lanka, inspired by Skool/Circle. It enables users to create and join educational communities, share courses, engage in discussions, and connect with other learners, focusing on community engagement and learning-focused content. The platform aims to connect Sri Lankan learners with relevant educational resources, emphasizing local market needs and income potential.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Core Technologies
- **Frontend**: React 18 with TypeScript, Wouter for routing, TanStack React Query for state, Tailwind CSS for styling, shadcn/ui for components, React Hook Form with Zod for forms, Vite for bundling.
- **Backend**: Express.js with TypeScript, Node.js http module (with WebSocket support), esbuild for server bundling.
- **Data Layer**: Zod schemas generated from Drizzle schemas (drizzle-zod) define core entities (Users, Communities, Posts, Courses, Discussions, etc.).
- **Storage**: In-memory storage (`server/storage.ts`) with seeded demo data, designed for easy migration to database-backed storage.

### UI/UX and Design
- **Responsive Design**: Fixed sidebar on desktop, bottom navigation on mobile.
- **Theming**: Light and dark modes with system preference detection.
- **Design System**: Documented guidelines using Inter and Poppins fonts, a 4px base spacing unit, and 12px border-radius. Color palette includes Primary orange (#FF6B35), Secondary blue (#004E89), and Accent yellow (#F7B801).
- **Navigation**: Includes breadcrumb navigation on detail pages, active states for sidebar items, and a profile dropdown menu.
- **Interactive Elements**: Features include post interactions (like, bookmark), course enrollment, notifications system, and various creation modals.

### Key Features
- **Community-Centric**: Users can create and join communities, with content access gated by community membership.
- **AI-Powered Assistance**:
    - **Course Category Suggestions**: Autocomplete input for course categories with AI-generated suggestions via OpenAI.
    - **Platform-Wide Text Suggestions**: Reusable components (`AISuggestInput`, `AISuggestTextarea`) offer contextual AI-generated text suggestions for titles, content, and descriptions using GPT-4o-mini.
- **Content Management**:
    - **Posts**: Supports creation, comments, privacy levels (private, friends, public, friends except), friend tagging, image attachments (URL), and link attachments (URL).
    - **Classes**: Listings with filtering by category, industry, and price. Extended schema includes LKR pricing, income potential (USD), industry tags, skill level, language, certification body, and job openings, tailored for the Sri Lankan market.
    - **Discussions**: Forum-like discussions with threaded conversations.
- **User Interaction**:
    - **Direct Messaging**: Comprehensive DM system with conversations, participants, message history, and a floating messages bar for desktop (inline chat similar to Facebook Messenger).
    - **Notifications**: In-app notifications with mark-as-read functionality.
    - **Member Profiles**: Detailed profiles with follow/unfollow functionality.
- **Global Community Switching**: A `CommunityContext` allows users to globally switch between communities (like "TV channels"), filtering content across the platform.

### Project Structure
- `client/`: React frontend
- `server/`: Express backend
- `shared/`: Shared types and schemas
- `migrations/`: Drizzle migrations (placeholder for future database integration)
- `script/`: Build scripts

## External Dependencies

### UI Libraries
- **Radix UI**: Headless component primitives.
- **Embla Carousel**: Carousel functionality.
- **Lucide React**: Icon library.
- **date-fns**: Date formatting utilities.

### Development Tools
- **Drizzle Kit**: (Future) Database migrations and schema management.
- **TypeScript**: For type checking across the stack.
- **Vite plugins**: Replit-specific plugins for development.

### Third-Party Integrations
- **OpenAI API**: Used for AI-powered course category and text suggestions.

## Recent Feature Updates

### Private Accounts with Connection Approval
- **Private Account Toggle**: Switch in Settings > Privacy section to enable private mode
- **Connection Requests**: When following a private account, creates a pending connection request instead of direct connection
- **Schema Updates**: Added `isPrivate` boolean to users, new `connectionRequests` table
- **API Endpoints**: 
  - GET /api/connection-requests - Get pending (received) or sent requests
  - POST /api/connection-requests/:id/accept - Accept and create connection
  - POST /api/connection-requests/:id/reject - Reject request
  - DELETE /api/connection-requests/:id - Cancel sent request
- **Seeded Private Users**: Nimali (user-2) and Dilshan (user-4) have private accounts

### Friend Tagging in Posts
- **Tag Button**: @ icon in post footer, turns primary when friends tagged
- **Tag Modal**: Friend list with checkboxes for multi-select
- **Tag Preferences**: Settings > Privacy allows controlling who can tag you (Friends only, Anyone, Admins only)
- **Schema Updates**: Added `taggedUserIds` array to posts, `tagPreference` to users

### Community-Exclusive Features (Skool-style)
- **Community Page**: Dedicated page at `/community/:id` with 6 tabs:
  - **Community Tab**: Post feed with categories, pinned posts, welcome checklist, leaderboard sidebar
  - **Classroom Tab**: Course grid with level-gating (courses locked until user reaches required level)
  - **Calendar Tab**: Monthly event view with navigation, shows community events
  - **Members Tab**: Member list with filters (All/Admins/Online), search functionality
  - **Leaderboards Tab**: 9-level gamification system (Action Taker to GOAT, 0-6000 points)
  - **About Tab**: Community video/image, description, invite button
- **Gamification System**:
  - 9 levels: Action Taker (1), Engaged (2), Contributor (3), Star (4), Influencer (5), Leader (6), Expert (7), Legend (8), GOAT (9)
  - Points awarded for posts, comments, course completions, likes
  - Level-gated content unlocks rewards
- **Activity Tracking**:
  - Activity logs track user contributions
  - 90-day contribution heatmap on member profiles
  - Recent activity feed with points earned
- **Schema Additions**: `communityEvents`, `postCategories`, `memberLevels`, `memberPoints`, `activityLogs`, `checklistItems`
- **API Endpoints**:
  - GET /api/communities/:id/events - Community events
  - GET /api/communities/:id/categories - Post categories
  - GET /api/communities/:id/levels - Gamification levels
  - GET /api/communities/:id/leaderboard - Member rankings by period
  - GET /api/communities/:id/members/:userId/points - User points in community
  - GET /api/communities/:id/checklist - Welcome checklist items
  - GET /api/users/:id/activity - User activity logs
- **Admin Level Management API**:
  - PUT /api/communities/:id/levels - Replace all levels (bulk update)
  - POST /api/communities/:id/levels - Add a new level
  - PATCH /api/communities/:id/levels/:levelId - Update specific level
  - DELETE /api/communities/:id/levels/:levelId - Delete a level
  - All endpoints require admin membership with input validation

### Discover Communities Page
- **Route**: `/discover` with sidebar navigation
- **Features**:
  - Search communities by name/description
  - Category filter pills (All, Tech, Hobbies, Music, Money, Self-improvement, etc.)
  - Language dropdown filter (English, Sinhala, Tamil, etc.)
  - Community cards with member count, pricing, and ranking badges (#1, #2, #3)
  - Sorted by rank then member count
- **Schema Updates**: Added `language` and `rank` fields to communities table
- **API Endpoints**:
  - GET /api/discover - List public communities with search, category, language filters
  - GET /api/discover/categories - Available category options
  - GET /api/discover/languages - Available language options
- **Seeded Communities**: 6 communities across Tech, Hobbies, Music, Money, Self-improvement with varied languages and pricing

### Community Subscription Flow
- **Access Types**: Communities support three access models:
  - `free`: Join instantly without payment
  - `paid`: Monthly/yearly subscription options with LKR pricing
  - `invite_only`: Request to join, requires admin approval
- **JoinCommunityModal**: Modal component for joining communities with:
  - Plan selection for paid communities (monthly/yearly with discount display)
  - Access type badges and appropriate messaging
  - Demo mode handling (paid communities join for free, invite requests show toast)
  - Supports both controlled (open/onOpenChange props) and uncontrolled (children trigger) patterns
- **Schema Updates**: Added `yearlyPrice` and `accessType` fields to communities table
- **API Endpoints**:
  - POST /api/memberships - Create a new membership (with Zod validation)
  - Validates user/community existence and prevents duplicate memberships
- **Sidebar Restructure**:
  - Removed "All Communities" button
  - "Communities" section with Create Community and Discover Communities buttons
  - "My Communities" section shows only joined communities (navigates to community page on click)
  - Empty state message when user has no communities
- **Discovery Tiles**:
  - "Joined" badge for communities user is already a member of
  - "Join" button for free communities
  - "Request to Join" button for invite-only communities
  - "Subscribe" button for paid communities
  - Buttons open join modal without navigating away

### Efficient Point System for Leveling Up
- **Point Values Configuration** (shared/schema.ts):
  - Content Creation: post_created (5 pts), comment_added (2 pts), discussion_started (5 pts), reply_added (2 pts)
  - Interactions: like_given (1 pt), like_received (1 pt), post_liked_by_others (1 pt)
  - Learning: class_enrolled (3 pts), class_completed (10 pts), module_completed (2 pts)
  - Engagement: member_referred (10 pts), profile_completed (5 pts)
  - Streaks: streak_bonus_7_days (10 pts), streak_bonus_30_days (25 pts)
  - Milestones: first_post (5 pts), first_comment (3 pts), first_class (5 pts)
- **Activity Logs Enhanced**: Include `details` field for context (e.g., post title, class name) and `referenceId` for linking to entities
- **ACTIVITY_DESCRIPTIONS**: Human-readable activity type labels for consistent UI display
- **Recent Activity Display**: Shows Badge with "+X pts", activity description, contextual details, and relative timestamp

### Mobile-First Members and Profile UI (Skool-style)
- **Members List Mobile View**: List-based layout with horizontal member cards
  - Level badge overlay on avatar (bottom-right position)
  - Online status indicator (green dot + "Online now")
  - Join date with calendar icon
  - Location with map pin icon (if available)
  - Chat/message icon button on right side
- **Filter Tabs**: Three tabs with real-time counts
  - "Members [count]" - shows all members
  - "Admins [count]" - filters to admin role only
  - "Online [count]" - filters to currently online members
- **Member Profile Mobile View**: Centered, immersive layout
  - Large centered avatar (h-24 w-24) with level badge overlay
  - "Level X - [Level Name]" in primary color with points to level up
  - Side-by-side action buttons (FOLLOW/CHAT or Edit Profile/Settings for own profile)
  - Online status and join date row
  - Stats grid: Contributions | Followers | Following
  - Social links section (website, Instagram) with icons
  - Activity section with contribution heatmap
  - Memberships section showing communities user belongs to
  - Owned Communities section showing communities created by user
- **Schema Updates**: User model extended with location, createdAt, websiteUrl, instagramUrl
- **API Endpoints**:
  - GET /api/users/:userId/memberships - Returns memberships with community details
  - GET /api/users/:userId/owned-communities - Returns communities where user is creator

### Course Discovery and Enrollment Flow
- **Navigation Structure**:
  - "My Courses" (/my-courses): Default courses view showing enrolled courses
  - "Explore Courses" (/courses): Browse all available courses for discovery
  - "Create Course" (/courses/create): Course creation with community selection
- **Enrollment Gating**:
  - Course cards show "Join Community" button for courses from non-member communities
  - Course cards show "Enroll" button for courses from user's communities
  - Course detail page shows "Join Community First" prompt with JoinCommunityModal
  - API allows viewing all courses, enrollment gated by membership check on POST /api/courses/:id/enroll
- **Course Creation Permissions**:
  - Create Course page shows admin communities with "Admin" badge
  - Member-only communities shown but disabled with explanation
  - Only admins can create courses in their communities
- **API Updates**:
  - GET /api/courses: Returns all courses for discovery (removed membership filter)
  - GET /api/courses/:id: Returns course details for discovery (removed membership filter)
  - POST /api/courses/:id/enroll: Validates community membership before enrollment