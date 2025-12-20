# LearnLK - Community Learning Platform

## Overview

LearnLK is a community learning platform designed for Sri Lanka, enabling users to create and join educational communities, share courses, engage in discussions, and connect with other learners. The platform follows a Skool/Circle-inspired design with a focus on community engagement and learning-focused content presentation.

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
- `GET /api/posts` - Returns all posts with author data
- `POST /api/posts` - Create a new post
- `GET /api/courses` - Returns all courses with creator data
- `GET /api/discussions` - Returns all discussions with author data
- `GET /api/members` - Returns all members with activity stats
- `GET /api/communities` - Returns all communities
- `GET /api/stats` - Returns community statistics