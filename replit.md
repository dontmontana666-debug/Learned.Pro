# Learned - Community Learning Platform

## Overview

Learned is a community learning platform designed for Sri Lanka, enabling users to create and join educational communities, share courses, engage in discussions, and connect with other learners. The platform follows a Skool/Circle-inspired design with a focus on community engagement and learning-focused content presentation.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **Styling**: Tailwind CSS with CSS variables for theming
- **Component Library**: shadcn/ui (Radix UI primitives with custom styling)
- **Form Handling**: React Hook Form with Zod validation
- **Build Tool**: Vite

The frontend uses a responsive layout with a fixed sidebar on desktop (280px width) and bottom navigation on mobile. Theme support includes light and dark modes with system preference detection.

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **HTTP Server**: Node.js http module (supports WebSocket upgrades)
- **Build Process**: esbuild for server bundling, Vite for client

The server follows a simple REST API pattern with routes defined in `server/routes.ts`. All API endpoints are prefixed with `/api/`.

### Data Layer
- **Schema Location**: `shared/schema.ts`
- **Validation**: Zod schemas generated from Drizzle schemas via drizzle-zod

The schema defines core entities: Users, Communities, Posts, Courses, CourseModules, Discussions, Comments, Memberships, Likes, and Enrollments.

### Storage Pattern
The MVP uses an in-memory storage layer (`server/storage.ts`) implementing an `IStorage` interface with seeded demo data. This pattern allows for easy migration to database-backed storage when needed. The storage includes sample users, communities, posts, courses, and discussions for demonstration purposes.

### Project Structure
```
├── client/           # React frontend
│   └── src/
│       ├── components/  # UI components
│       ├── pages/       # Route pages
│       ├── hooks/       # Custom React hooks
│       └── lib/         # Utilities
├── server/           # Express backend
├── shared/           # Shared types and schemas
├── migrations/       # Drizzle migrations
└── script/           # Build scripts
```

### Design System
The platform follows documented design guidelines with:
- **Colors**: Primary orange (#FF6B35), Secondary blue (#004E89), Accent yellow (#F7B801)
- **Typography**: Inter (UI), Poppins (headings)
- **Spacing**: 4px base unit
- **Border Radius**: 12px for cards and buttons

## Recent Changes (December 2024)

- Initial MVP implementation with full frontend and backend
- Community feed with post cards and engagement features
- Courses listing with filtering by category
- Discussion forums with threaded conversation support
- Member directory with role filtering
- Dark/light theme toggle with system preference support
- Responsive design with sidebar (desktop) and bottom navigation (mobile)

### December 20, 2024 - Feature Completion
- **Detail Pages**: Added routes for posts (/posts/:id), courses (/courses/:id), discussions (/discussions/:id), and member profiles (/members/:id)
- **Post Interactions**: Like, bookmark, share with optimistic UI updates and toast notifications
- **Course Enrollment**: Enroll/unenroll functionality with enrollment tracking and optimistic UI
- **Notifications System**: Dropdown with bell icon, unread badge, mark as read functionality, seeded notifications
- **Sidebar Improvements**: Create Post scrolls to form, community switching filters feed, Settings page, logout toast
- **Creation Modals**: Create Course, Create Discussion, Create Community dialogs with form validation
- **Trending Topics**: Clickable topic badges filter posts by exact tag match, supports URL query params
- **Member Connect**: Follow/unfollow system with follower/following counts on profile pages

### December 20, 2024 - Sri Lankan Market Features
- **Course Schema Extended**: Added LKR pricing, income potential (USD), industry tags, skill level, language, certification body, job openings
- **Industry-Specific Courses**: 8 courses aligned with research (Tea, Gems, IT, Tourism, Digital Marketing, Academic)
- **Income Potential Badges**: Course cards show "$X-Y/mo" earning potential with green badge
- **LKR Pricing Display**: All paid courses show prices in Sri Lankan Rupees format
- **Industry Filtering**: Courses page filters by industry (Tea, Gems, IT, Tourism, etc.) and price tier (Free, Entry, Mid, Premium)
- **Success Metrics**: Course detail pages show earning potential, job market, skill level, certification info

### December 20, 2024 - UX/Navigation Improvements
- **Breadcrumb Navigation**: All detail pages now show breadcrumb trail (Home > Section > Item Title)
- **Sidebar Active States**: Navigation items properly highlight when viewing detail pages (e.g., /members/user-1 keeps Members highlighted)
- **Profile Dropdown Menu**: Bottom profile section is clickable with dropdown menu (My Profile, Messages, Settings, Logout)
- **Own Profile Distinction**: "This is your profile" banner and Edit Profile/Settings buttons when viewing own profile
- **Community Filter Active State**: Clear visual indicators (background, check icon, ring) for selected community

### December 20, 2024 - Comments and Messaging
- **Post Comments**: Full commenting system on posts with display, submission, and author info
- **Share Modal**: Copy permalink to clipboard with dialog and toast notification
- **Direct Messaging**: Complete DM system with conversations, participants, and message history
- **Messages Inbox**: /messages page with conversation list and message thread display
- **Direct Message Page**: /messages/:userId for specific user conversations
- **Navigation Integration**: Sidebar "Messages" dropdown and member "Message" button link to messaging pages

### December 20, 2024 - Messages Bar & Profile Navigation
- **Floating Messages Bar**: Desktop-only chat button in bottom-right corner that expands to show conversations
- **Inline Chat (Facebook Messenger Style)**: Clicking a conversation opens chat bubble inline without navigating away from current page
- **Chat Features**: View message history, send messages, back button to conversation list, maximize button for full-screen view
- **Clickable Profile Pictures**: Author avatars and names throughout the platform (posts, courses, discussions, comments) now navigate to member profiles
- **HTML Semantics Fix**: Used onClick with navigate() pattern instead of nested Links to avoid invalid nested anchor elements

### December 20, 2024 - Community Membership Access Control
- **Backend Access Control**: All content (posts, courses, discussions) is now gated by community membership
- **Helper Functions**: `checkCommunityAccess()`, `getUserCommunityIds()` for membership verification
- **API Protection**: All GET/POST endpoints check user membership before allowing access
- **Membership Endpoint**: New `/api/memberships` endpoint returns user's community memberships
- **Frontend Conditional UI**: Create Post/Course/Discussion buttons only show when user has community memberships
- **"Join a Community" Message**: Displays on home page when user has no memberships
- **403 Forbidden**: Returns proper error for unauthorized access attempts
- **Seeded Memberships**: Demo users have memberships across 3 communities with admin/member roles

### December 20, 2024 - AI-Powered Course Category Suggestions
- **Autocomplete Input**: Course category field now uses searchable autocomplete instead of fixed dropdown
- **AI Suggestions**: When no suitable default category matches, OpenAI generates relevant suggestions
- **Google-style UX**: Type to search, arrow keys to navigate, Enter to select, click to choose
- **Default Categories**: Web Development, Mobile Development, Data Science, Design, Business, Language, Marketing, Photography, Music, Health & Fitness
- **Custom Categories**: Users can type and use any custom category name
- **API Endpoint**: POST `/api/suggest-categories` with query and existingCategories parameters
- **Debounced Search**: 300ms debounce prevents excessive API calls while typing

### December 20, 2024 - Post Privacy Levels
- **Privacy Selector**: CreatePostForm now includes a dropdown to select post visibility
- **Privacy Options**: "Only me" (private), "Friends (Classmates)", "Public", "Friends except..." (manual exclusion)
- **Friend Exclusion Modal**: For "Friends except..." option, displays connections list with checkboxes to exclude specific users
- **Schema Fields**: Added `privacyLevel` and `excludedUserIds` to Post schema
- **Visual Indicators**: Each privacy option has an icon (Lock, Users, Globe, UserMinus) and description

### December 20, 2024 - Platform-Wide AI Text Suggestions
- **Reusable Components**: AISuggestInput (single-line) and AISuggestTextarea (multi-line) components
- **AI-Powered Suggestions**: GPT-4o-mini generates 2-3 contextual suggestions based on user input
- **Smart Debouncing**: Inputs: 500ms delay, 3+ chars; Textareas: 800ms delay, 10+ chars
- **Keyboard Navigation**: Arrow keys for inputs, Alt+Arrow for textareas (to avoid interfering with text editing)
- **Visual Indicators**: Sparkles icon shows when AI is ready, loading spinner during API calls
- **Integrated Forms**: CreatePostForm (title, content), CreateDiscussionModal (title, content), CreateCourseModal (title, description), CreateCommunityModal (name, description)
- **API Endpoint**: POST `/api/suggest-text` with query, context, and fieldType parameters
- **Context-Aware**: Different prompts for titles, content, descriptions, and names - all tailored for Sri Lankan educational context

### December 20, 2024 - Global Community Switching ("TV Channel" Mode)
- **CommunityContext**: Global context provider with localStorage persistence for selected community
- **Sidebar Community Selector**: Clicking a community in sidebar switches the "channel" globally across all pages
- **Content Filtering**: Feed, Courses, Discussions, and Members pages all filter by selected community
- **"All Communities" Option**: Shows content from all user's memberships (stores "all" in localStorage)
- **Dynamic Page Titles**: Headers update to show "{CommunityName} Feed/Courses/etc." when community selected
- **API Query Params**: All GET endpoints accept optional ?communityId= for server-side filtering
- **Verified Behavior**: Selecting a community filters all pages; clicking "All Communities" shows everything

## External Dependencies

### UI Libraries
- **Radix UI**: Headless component primitives (dialog, dropdown, tabs, etc.)
- **Embla Carousel**: Carousel functionality
- **Lucide React**: Icon library
- **date-fns**: Date formatting utilities

### Development Tools
- **Drizzle Kit**: Database migrations and schema management
- **TypeScript**: Type checking across the entire stack
- **Vite plugins**: Replit-specific plugins for development experience

### Key npm Scripts
- `npm run dev`: Start development server with hot reload
- `npm run build`: Build for production

## API Endpoints

### Posts
- `GET /api/posts` - Returns all posts with author data (supports ?tag= and ?communityId= filters)
- `POST /api/posts` - Create a new post
- `GET /api/posts/:id` - Get single post with author and comments
- `POST /api/posts/:id/comments` - Create a new comment on a post
- `GET /api/posts/interactions` - Get like/bookmark states for current user
- `POST /api/posts/:id/like` - Toggle like on a post
- `POST /api/posts/:id/bookmark` - Toggle bookmark on a post

### Courses
- `GET /api/courses` - Returns all courses with creator data (supports ?communityId= filter)
- `POST /api/courses` - Create a new course
- `GET /api/courses/:id` - Get single course with creator and modules
- `POST /api/courses/:id/enroll` - Enroll in a course
- `POST /api/courses/:id/unenroll` - Unenroll from a course
- `GET /api/enrollments` - Get current user's enrollments

### Discussions
- `GET /api/discussions` - Returns all discussions with author data (supports ?communityId= filter)
- `POST /api/discussions` - Create a new discussion
- `GET /api/discussions/:id` - Get single discussion with author and comments

### Members
- `GET /api/members` - Returns all members with activity stats (supports ?communityId= filter)
- `GET /api/members/:id` - Get single member with posts, courses, follower counts
- `POST /api/members/:id/follow` - Follow a member
- `POST /api/members/:id/unfollow` - Unfollow a member
- `GET /api/connections` - Get current user's connection states

### Communities
- `GET /api/communities` - Returns all communities
- `POST /api/communities` - Create a new community

### Notifications
- `GET /api/notifications` - Get current user's notifications
- `PATCH /api/notifications/:id/read` - Mark notification as read
- `POST /api/notifications/read-all` - Mark all notifications as read

### Stats
- `GET /api/stats` - Returns community statistics

### Messaging
- `GET /api/messages` - Get all conversations for current user with participants and last message
- `GET /api/messages/:userId` - Get or create conversation with specific user and messages
- `POST /api/messages/:conversationId` - Send a message to a conversation